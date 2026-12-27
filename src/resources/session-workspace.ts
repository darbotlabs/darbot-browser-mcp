/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 */

import { defineResourceProvider, jsonResource } from './resource.js';

const URI = 'darbot://session/workspace';

export const sessionWorkspaceResource = defineResourceProvider({
  async list(context) {
    if (!context.workspaceMetadata())
      return [];
    return [{
      uri: URI,
      name: 'Imported session workspace metadata',
      description: 'Detached copy of workspace metadata imported for the current MCP session.',
      mimeType: 'application/json',
    }];
  },
  async read(context, uri) {
    const workspace = context.workspaceMetadata();
    if (uri !== URI || !workspace)
      return undefined;
    return jsonResource(uri, structuredClone(workspace));
  },
});
