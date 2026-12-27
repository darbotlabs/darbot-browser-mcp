/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 */

import type { Resource, TextResourceContents } from '@modelcontextprotocol/sdk/types.js';
import type { Context } from '../context.js';

export type ResourceProvider = {
  list(context: Context): Promise<Resource[]>;
  read(context: Context, uri: string): Promise<TextResourceContents | undefined>;
};

export function defineResourceProvider(provider: ResourceProvider): ResourceProvider {
  return provider;
}

export function jsonResource(uri: string, value: unknown): TextResourceContents {
  return {
    uri,
    mimeType: 'application/json',
    text: JSON.stringify(value, null, 2),
  };
}
