/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 */

import { edgeWorkspaceResources } from './edge-workspaces.js';
import { sessionWorkspaceResource } from './session-workspace.js';

import type { ResourceProvider } from './resource.js';

export const resourceProviders: ResourceProvider[] = [
  edgeWorkspaceResources,
  sessionWorkspaceResource,
];
