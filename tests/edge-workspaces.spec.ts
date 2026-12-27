/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { test, expect } from '@playwright/test';
import {
  discoverEdgeWorkspaces,
  importEdgeWorkspace,
  openEdgeWorkspace,
} from '../src/edge/workspaces.js';
import { edgeWorkspaceResources } from '../src/resources/edge-workspaces.js';
import { sessionWorkspaceResource } from '../src/resources/session-workspace.js';

test('discovers detached Edge workspace copies without changing source files', async ({}, testInfo) => {
  const userDataDir = testInfo.outputPath('edge-user-data');
  const workspaceDir = path.join(userDataDir, 'Default', 'Workspaces');
  const source = path.join(workspaceDir, 'Research.json');
  await fs.mkdir(workspaceDir, { recursive: true });
  const original = JSON.stringify({
    id: 'research',
    name: 'Research',
    description: 'Saved tabs',
    tabs: [{ title: 'Example', url: 'https://example.com/' }],
  }, null, 2);
  await fs.writeFile(source, original);

  const discovery = await discoverEdgeWorkspaces(userDataDir);
  expect(discovery.workspaces).toEqual([{
    id: 'research',
    name: 'Research',
    description: 'Saved tabs',
    profile: 'Default',
    tabs: [{ title: 'Example', url: 'https://example.com/' }],
  }]);
  expect(discovery.warnings).toEqual([]);
  expect(await fs.readFile(source, 'utf8')).toBe(original);

  const copy = discovery.workspaces[0]!;
  copy.tabs[0]!.url = 'https://changed.invalid/';
  const rediscovered = await discoverEdgeWorkspaces(userDataDir);
  expect(rediscovered.workspaces[0]!.tabs[0]!.url).toBe('https://example.com/');
});

test('imports one exported workspace and exposes it through read-only resources', async ({}, testInfo) => {
  const exportFile = testInfo.outputPath('workspace.json');
  await fs.writeFile(exportFile, JSON.stringify({
    workspace: {
      id: 'launch',
      title: 'Launch',
      pages: [{ title: 'Docs', url: 'https://example.test/docs' }],
    },
  }));

  const workspace = await importEdgeWorkspace(exportFile);
  expect(workspace.name).toBe('Launch');
  expect(workspace.tabs).toEqual([{ title: 'Docs', url: 'https://example.test/docs' }]);

  const context = {
    workspaceMetadata: () => workspace,
  } as any;
  const resources = await sessionWorkspaceResource.list(context);
  expect(resources.map(resource => resource.uri)).toEqual(['darbot://session/workspace']);
  const content = await sessionWorkspaceResource.read(context, resources[0]!.uri);
  expect(content && JSON.parse(content.text)).toEqual(workspace);
});

test('workspace open uses copied HTTP metadata and skips non-web URLs', async () => {
  const navigated: string[] = [];
  const page = {
    url: () => 'about:blank',
    goto: async (url: string) => { navigated.push(url); },
  };
  const context = {
    ensureTab: async () => ({ page }),
    newTab: async () => ({ page }),
    currentTabOrDie: () => ({ page }),
  } as any;
  const workspace = {
    id: 'safe',
    name: 'Safe copy',
    profile: 'Imported',
    tabs: [
      { title: 'Web', url: 'https://example.com/path' },
      { title: 'Edge', url: 'edge://settings' },
      { title: 'File', url: 'file:///secret' },
      { title: 'Invalid', url: 'not a URL' },
    ],
  };

  const result = await openEdgeWorkspace(context, workspace);
  expect(navigated).toEqual(['https://example.com/path']);
  expect(result.opened).toHaveLength(1);
  expect(result.skipped).toHaveLength(3);
  expect(workspace.tabs[0]!.url).toBe('https://example.com/path');
});

test('Edge workspace index is listable without mutating Edge storage', async ({}, testInfo) => {
  const userDataDir = testInfo.outputPath('resource-edge-user-data');
  const prior = process.env.DARBOT_EDGE_USER_DATA_DIR;
  process.env.DARBOT_EDGE_USER_DATA_DIR = userDataDir;
  try {
    const resources = await edgeWorkspaceResources.list({} as any);
    expect(resources.map(resource => resource.uri)).toEqual(['edge://workspaces']);
    const index = await edgeWorkspaceResources.read({} as any, 'edge://workspaces');
    expect(index && JSON.parse(index.text).workspaces).toEqual([]);
  } finally {
    if (prior === undefined)
      delete process.env.DARBOT_EDGE_USER_DATA_DIR;
    else
      process.env.DARBOT_EDGE_USER_DATA_DIR = prior;
  }
});
