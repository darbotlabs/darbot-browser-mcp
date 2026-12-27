/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 */

import { copyEdgeWorkspace, discoverEdgeWorkspaces } from '../edge/workspaces.js';
import { defineResourceProvider, jsonResource } from './resource.js';

const INDEX_URI = 'edge://workspaces';

function workspaceUri(profile: string, id: string): string {
  return `edge://workspaces/${encodeURIComponent(profile)}/${encodeURIComponent(id)}`;
}

export const edgeWorkspaceResources = defineResourceProvider({
  async list(_context) {
    const discovery = await discoverEdgeWorkspaces(process.env.DARBOT_EDGE_USER_DATA_DIR);
    return [{
      uri: INDEX_URI,
      name: 'Edge workspaces',
      description: 'Read-only copied metadata for discoverable Microsoft Edge workspaces.',
      mimeType: 'application/json',
    }, ...discovery.workspaces.map(workspace => ({
      uri: workspaceUri(workspace.profile, workspace.id),
      name: workspace.name,
      description: `Copied metadata for Edge workspace "${workspace.name}" in profile ${workspace.profile}.`,
      mimeType: 'application/json',
    }))];
  },
  async read(_context, uri) {
    const discovery = await discoverEdgeWorkspaces(process.env.DARBOT_EDGE_USER_DATA_DIR);
    if (uri === INDEX_URI)
      return jsonResource(uri, discovery);
    const workspace = discovery.workspaces.find(candidate => workspaceUri(candidate.profile, candidate.id) === uri);
    return workspace ? jsonResource(uri, copyEdgeWorkspace(workspace)) : undefined;
  },
});
