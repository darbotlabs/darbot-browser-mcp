/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';

import type { Context } from '../context.js';

const MAX_WORKSPACE_BYTES = 8 * 1024 * 1024;

const tabSchema = z.object({
  title: z.string().optional().default(''),
  url: z.string().min(1),
}).passthrough();

const workspaceSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  color: z.string().optional(),
  tabs: z.array(tabSchema).optional(),
  pages: z.array(tabSchema).optional(),
  workspace: z.object({
    id: z.string().optional(),
    name: z.string().optional(),
    title: z.string().optional(),
    description: z.string().optional(),
    color: z.string().optional(),
    tabs: z.array(tabSchema).optional(),
    pages: z.array(tabSchema).optional(),
  }).optional(),
}).passthrough();

export type EdgeWorkspaceTab = {
  title: string;
  url: string;
};

export type EdgeWorkspace = {
  id: string;
  name: string;
  description?: string;
  color?: string;
  profile: string;
  tabs: EdgeWorkspaceTab[];
};

export type EdgeWorkspaceDiscovery = {
  workspaces: EdgeWorkspace[];
  userDataDir?: string;
  warnings: string[];
};

function cloneWorkspace(workspace: EdgeWorkspace): EdgeWorkspace {
  return {
    id: workspace.id,
    name: workspace.name,
    ...(workspace.description !== undefined && { description: workspace.description }),
    ...(workspace.color !== undefined && { color: workspace.color }),
    profile: workspace.profile,
    tabs: workspace.tabs.map(tab => ({ ...tab })),
  };
}

export function copyEdgeWorkspace(workspace: EdgeWorkspace): EdgeWorkspace {
  return cloneWorkspace(workspace);
}

export function defaultEdgeUserDataDir(): string {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(localAppData, 'Microsoft', 'Edge', 'User Data');
  }
  if (process.platform === 'darwin')
    return path.join(os.homedir(), 'Library', 'Application Support', 'Microsoft Edge');
  return path.join(os.homedir(), '.config', 'microsoft-edge');
}

async function readJsonFile(filePath: string): Promise<unknown> {
  const stat = await fs.promises.lstat(filePath);
  if (stat.isSymbolicLink())
    throw new Error(`Workspace metadata must not be a symbolic link: ${filePath}`);
  if (!stat.isFile())
    throw new Error(`Workspace metadata is not a regular file: ${filePath}`);
  if (stat.size > MAX_WORKSPACE_BYTES)
    throw new Error(`Workspace metadata exceeds the ${MAX_WORKSPACE_BYTES / (1024 * 1024)} MiB limit: ${filePath}`);
  return JSON.parse(await fs.promises.readFile(filePath, 'utf8'));
}

function normalizeWorkspace(raw: unknown, profile: string, fallbackId: string): EdgeWorkspace {
  const parsed = workspaceSchema.parse(raw);
  const nested = parsed.workspace;
  const tabs = nested?.tabs ?? nested?.pages ?? parsed.tabs ?? parsed.pages ?? [];
  const id = nested?.id ?? parsed.id ?? fallbackId;
  const name = nested?.name ?? nested?.title ?? parsed.name ?? parsed.title ?? id;
  const description = nested?.description ?? parsed.description;
  const color = nested?.color ?? parsed.color;
  return {
    id,
    name,
    ...(description !== undefined && { description }),
    ...(color !== undefined && { color }),
    profile,
    tabs: tabs.map(tab => ({ title: tab.title ?? '', url: tab.url })),
  };
}

function workspaceDocuments(raw: unknown): unknown[] {
  if (!raw || typeof raw !== 'object')
    return [raw];
  const record = raw as Record<string, unknown>;
  for (const key of ['workspaces', 'items', 'data']) {
    const value = record[key];
    if (Array.isArray(value))
      return value;
  }
  return [raw];
}

async function workspaceFiles(userDataDir: string, profile?: string): Promise<{ filePath: string, profile: string }[]> {
  const profileNames = profile ? [profile] : ['Default'];
  if (!profile) {
    try {
      const entries = await fs.promises.readdir(userDataDir);
      profileNames.push(...entries.filter(entry => /^Profile \d+$/.test(entry)));
    } catch {
      return [];
    }
  }

  const files: { filePath: string, profile: string }[] = [];
  for (const profileName of new Set(profileNames)) {
    const profileRoot = path.join(userDataDir, profileName);
    const roots = [path.join(profileRoot, 'Workspaces'), path.join(profileRoot, 'Edge Workspaces')];
    for (const root of roots) {
      let entries: string[];
      try {
        entries = await fs.promises.readdir(root);
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (/\.json$/i.test(entry))
          files.push({ filePath: path.join(root, entry), profile: profileName });
      }
    }
  }
  return files.sort((a, b) => a.filePath.localeCompare(b.filePath));
}

/**
 * Discover workspace metadata from known Edge profile-local files.
 *
 * This function is deliberately read-only: it does not open, launch, lock or
 * update Edge profile databases. Its returned value is a detached metadata
 * copy suitable for browser operations.
 */
export async function discoverEdgeWorkspaces(
  userDataDir = defaultEdgeUserDataDir(),
  profile?: string,
): Promise<EdgeWorkspaceDiscovery> {
  const result: EdgeWorkspaceDiscovery = {
    workspaces: [],
    userDataDir: path.resolve(userDataDir),
    warnings: [],
  };
  for (const file of await workspaceFiles(path.resolve(userDataDir), profile)) {
    try {
      const raw = await readJsonFile(file.filePath);
      const documents = workspaceDocuments(raw);
      for (let index = 0; index < documents.length; ++index) {
        const workspace = normalizeWorkspace(
            documents[index],
            file.profile,
            `${file.profile}:${path.basename(file.filePath, path.extname(file.filePath))}:${index}`,
        );
        result.workspaces.push(copyEdgeWorkspace(workspace));
      }
    } catch (error) {
      result.warnings.push(`${path.basename(file.filePath)}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return result;
}

/**
 * Import one exported Edge workspace document into detached metadata.
 * The source is only read; no Edge profile or sync file is ever written.
 */
export async function importEdgeWorkspace(
  filePath: string,
  profile = 'Imported',
): Promise<EdgeWorkspace> {
  const raw = await readJsonFile(filePath);
  const documents = workspaceDocuments(raw);
  if (documents.length !== 1)
    throw new Error('An Edge workspace import must contain exactly one workspace.');
  return copyEdgeWorkspace(normalizeWorkspace(documents[0], profile, `imported:${path.basename(filePath)}`));
}

/**
 * Open only a previously copied workspace. URLs are revalidated here so a
 * caller cannot smuggle a local Edge sync path or another non-web resource into
 * the browser operation.
 */
export async function openEdgeWorkspace(
  context: Context,
  copiedWorkspace: EdgeWorkspace,
): Promise<{ opened: EdgeWorkspaceTab[], skipped: EdgeWorkspaceTab[] }> {
  const workspace = copyEdgeWorkspace(copiedWorkspace);
  const opened: EdgeWorkspaceTab[] = [];
  const skipped: EdgeWorkspaceTab[] = [];

  for (const tab of workspace.tabs) {
    let url: URL;
    try {
      url = new URL(tab.url);
    } catch {
      skipped.push({ ...tab });
      continue;
    }
    if (!['http:', 'https:'].includes(url.protocol)) {
      skipped.push({ ...tab });
      continue;
    }
    const browserTab = await context.ensureTab();
    if (!browserTab.page.url() || browserTab.page.url() === 'about:blank') {
      await browserTab.page.goto(url.href);
    } else {
      await context.newTab();
      await context.currentTabOrDie().page.goto(url.href);
    }
    opened.push({ ...tab, url: url.href });
  }
  return { opened, skipped };
}
