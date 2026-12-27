/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { Server as McpServer } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListResourcesRequestSchema, ListToolsRequestSchema, ReadResourceRequestSchema, Tool as McpTool } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import { Context } from './context.js';
import { allTools } from './tools.js';
import { packageJSON } from './package.js';
import { resourceProviders } from './resources/index.js';
import { resolveToolInvocation } from './toolAliases.js';

import { FullConfig, validateConfig } from './config.js';

import type { BrowserContextFactory } from './browserContextFactory.js';

export function createConnection(
  config: FullConfig,
  browserContextFactory: BrowserContextFactory,
  options: { storageNamespace?: string } = {},
): Connection {
  const tools = allTools.filter(tool => !config.capabilities || tool.capability === 'core' || config.capabilities.includes(tool.capability));
  validateConfig(config);
  const context = new Context(tools, config, browserContextFactory, options.storageNamespace);
  const server = new McpServer({ name: 'Browser', version: packageJSON.version }, {
    capabilities: {
      tools: {},
      resources: {},
    }
  });

  server.setRequestHandler(ListResourcesRequestSchema, async () => {
    const resources = (await Promise.all(resourceProviders.map(provider => provider.list(context)))).flat();
    return { resources };
  });

  server.setRequestHandler(ReadResourceRequestSchema, async request => {
    for (const provider of resourceProviders) {
      const contents = await provider.read(context, request.params.uri);
      if (contents)
        return { contents: [contents] };
    }
    throw new Error(`Resource "${request.params.uri}" not found`);
  });

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: tools.map(tool => ({
        name: tool.schema.name,
        description: tool.schema.description,
        inputSchema: z.toJSONSchema(tool.schema.inputSchema, {
          target: 'draft-7',
        }),
        annotations: {
          title: tool.schema.title,
          readOnlyHint: tool.schema.type === 'readOnly',
          destructiveHint: tool.schema.type === 'destructive',
          openWorldHint: true,
        },
      })) as McpTool[],
    };
  });

  server.setRequestHandler(CallToolRequestSchema, async request => {
    const errorResult = (...messages: string[]) => ({
      content: [{ type: 'text', text: messages.join('\n') }],
      isError: true,
    });
    const invocation = resolveToolInvocation(request.params.name, request.params.arguments);
    const tool = tools.find(tool => tool.schema.name === invocation.name);
    if (!tool)
      return errorResult(`Tool "${request.params.name}" not found`);


    const modalStates = context.modalStates().map(state => state.type);
    if (tool.clearsModalState && !modalStates.includes(tool.clearsModalState))
      return errorResult(`The tool "${request.params.name}" can only be used when there is related modal state present.`, ...context.modalStatesMarkdown());
    if (!tool.clearsModalState && modalStates.length)
      return errorResult(`Tool "${request.params.name}" does not handle the modal state.`, ...context.modalStatesMarkdown());

    try {
      return await context.run(tool, invocation.args);
    } catch (error) {
      return errorResult(String(error));
    }
  });

  return new Connection(server, context);
}

export class Connection {
  readonly server: McpServer;
  readonly context: Context;
  private _closing = false;

  constructor(server: McpServer, context: Context) {
    this.server = server;
    this.context = context;
    this.server.oninitialized = () => {
      this.context.clientVersion = this.server.getClientVersion();
    };
  }

  async close() {
    if (this._closing)
      return;
    this._closing = true;
    await this.context.close();
    await this.server.close();
  }
}
