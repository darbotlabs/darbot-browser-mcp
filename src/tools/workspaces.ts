/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 */

import path from 'node:path';
import { z } from 'zod';

import {
  copyEdgeWorkspace,
  discoverEdgeWorkspaces,
  importEdgeWorkspace,
  openEdgeWorkspace,
  type EdgeWorkspace,
} from '../edge/workspaces.js';
import { defineTool } from './tool.js';

const copiedWorkspaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  color: z.string().optional(),
  profile: z.string().min(1),
  tabs: z.array(z.object({
    title: z.string(),
    url: z.string().min(1),
  })),
});

const discoverSchema = z.object({
  userDataDir: z.string().optional().describe('Optional Edge User Data directory. It is inspected read-only.'),
  profile: z.string().optional().describe('Optional Edge profile folder, for example "Default".'),
});

const importSchema = z.object({
  filename: z.string()
      .min(1)
      .regex(/^[A-Za-z0-9._-]+$/, 'Use a filename only; paths and directory traversal are not accepted.')
      .refine(name => name !== '.' && name !== '..', 'Filename must not be "." or "..".')
      .describe('Workspace export filename in the configured output directory.'),
});

export const browserDiscoverEdgeWorkspaces = defineTool({
  capability: 'core',
  schema: {
    name: 'browser_discover_edge_workspaces',
    title: 'Discover Edge workspaces',
    description: 'Copy and list Edge workspace metadata without opening Edge or mutating browser sync storage.',
    inputSchema: discoverSchema,
    type: 'readOnly',
  },
  handle: async (_context, params) => {
    const discovery = await discoverEdgeWorkspaces(params.userDataDir, params.profile);
    return {
      code: ['// Discover copied Edge workspace metadata'],
      captureSnapshot: false,
      waitForNetwork: false,
      resultOverride: {
        content: [{ type: 'text', text: JSON.stringify(discovery, null, 2) }],
      },
    };
  },
});

export const browserImportEdgeWorkspace = defineTool({
  capability: 'core',
  schema: {
    name: 'browser_import_edge_workspace',
    title: 'Import Edge workspace copy',
    description: 'Read one exported Edge workspace into detached metadata. The source and Edge sync storage are never modified.',
    inputSchema: importSchema,
    type: 'readOnly',
  },
  handle: async (context, { filename }) => {
    const workspace = await importEdgeWorkspace(path.join(context.config.outputDir, filename));
    return {
      code: [`await browser_import_edge_workspace(${JSON.stringify({ filename })})`],
      captureSnapshot: false,
      waitForNetwork: false,
      resultOverride: {
        content: [{ type: 'text', text: JSON.stringify(workspace, null, 2) }],
      },
    };
  },
});

export const browserOpenEdgeWorkspace = defineTool({
  capability: 'core',
  schema: {
    name: 'browser_open_edge_workspace',
    title: 'Open Edge workspace copy',
    description: 'Open HTTP(S) tabs from copied Edge workspace metadata. This operation does not read or mutate Edge sync storage.',
    inputSchema: z.object({
      workspace: copiedWorkspaceSchema,
    }),
    type: 'destructive',
  },
  handle: async (context, { workspace }) => {
    const source = copyEdgeWorkspace(workspace as EdgeWorkspace);
    const result = await openEdgeWorkspace(context, source);
    return {
      code: [`// Open ${result.opened.length} copied workspace tabs`],
      captureSnapshot: true,
      waitForNetwork: false,
      resultOverride: {
        content: [{
          type: 'text',
          text: JSON.stringify({
            workspace: source.name,
            opened: result.opened,
            skipped: result.skipped,
          }, null, 2),
        }],
      },
    };
  },
});

export default [
  browserDiscoverEdgeWorkspaces,
  browserImportEdgeWorkspace,
  browserOpenEdgeWorkspace,
];
