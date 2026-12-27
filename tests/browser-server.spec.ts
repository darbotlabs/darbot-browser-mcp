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
import path from 'path';
import url from 'node:url';

import { spawn } from 'child_process';
import { test as baseTest, expect } from './fixtures.js';
import { BrowserServer } from '../src/browserServer.js';

import type { ChildProcess } from 'child_process';

const __filename = url.fileURLToPath(import.meta.url);

type ServerEnvironment = Record<string, string | undefined>;

const test = baseTest.extend<{ agentEndpoint: (options?: { args?: string[], env?: ServerEnvironment }) => Promise<{ url: URL, stdout: () => string }> }>({
  agentEndpoint: async ({}, use) => {
    let cp: ChildProcess | undefined;
    await use(async (options?: { args?: string[], env?: ServerEnvironment }) => {
      if (cp)
        throw new Error('Process already running');

      cp = spawn('node', [
        path.join(path.dirname(__filename), '../lib/browserServer.js'),
        ...(options?.args || []),
      ], {
        stdio: 'pipe',
        env: {
          ...process.env,
          DEBUG: 'pw:mcp:test',
          DEBUG_COLORS: '0',
          DEBUG_HIDE_DATE: '1',
          DARBOT_BROWSER_SERVER_TOKEN: options?.env?.DARBOT_BROWSER_SERVER_TOKEN,
          BROWSER_AGENT_TOKEN: options?.env?.BROWSER_AGENT_TOKEN,
          ...options?.env,
        },
      });
      let stdout = '';
      const url = await new Promise<string>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error(`Browser server did not start: ${stdout}`)), 10_000);
        cp!.once('error', reject);
        cp!.once('exit', code => {
          clearTimeout(timeout);
          reject(new Error(`Browser server exited with code ${code}: ${stdout}`));
        });
        cp!.stdout?.on('data', data => {
          stdout += data.toString();
          const match = stdout.match(/Listening on (http:\/\/[^\r\n]+)/);
          if (match) {
            clearTimeout(timeout);
            resolve(match[1]!);
          }
        });
      });

      return { url: new URL(url), stdout: () => stdout };
    });
    cp?.kill('SIGTERM');
  },
});

test('browser lifecycle', async ({ agentEndpoint, startClient, server, mcpBrowser }) => {
  test.skip(mcpBrowser !== 'msedge', 'Agent is CDP-only for now');
  const { url: agentUrl } = await agentEndpoint({ args: ['--port', '0'] });
  const { client: client1 } = await startClient({ args: ['--browser-agent', agentUrl.toString()] });
  expect(await client1.callTool({
    name: 'browser_navigate',
    arguments: { url: server.HELLO_WORLD },
  })).toContainTextContent('Hello, world!');

  const { client: client2 } = await startClient({ args: ['--browser-agent', agentUrl.toString()] });
  expect(await client2.callTool({
    name: 'browser_navigate',
    arguments: { url: server.HELLO_WORLD },
  })).toContainTextContent('Hello, world!');

  await client1.close();
  await client2.close();
});

test('validates launch requests', async ({ agentEndpoint }) => {
  const { url } = await agentEndpoint({ args: ['--port', '0'] });
  expect((await fetch(new URL('/json/launch', url))).status).toBe(405);
  expect((await fetch(new URL('/json/launch', url), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: '{}',
  })).status).toBe(415);
  expect((await fetch(new URL('/json/launch', url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ browserType: 'firefox' }),
  })).status).toBe(400);
  const oversized = await fetch(new URL('/json/launch', url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ browserType: 'chromium', userDataDir: '/nope', launchOptions: {}, contextOptions: {}, extra: 'x'.repeat(300_000) }),
  });
  expect(oversized.status).toBe(413);
});

test('requires authentication when configured', async ({ agentEndpoint }) => {
  const token = 'browser-server-test-secret';
  const { url } = await agentEndpoint({
    args: ['--port', '0'],
    env: { DARBOT_BROWSER_SERVER_TOKEN: token },
  });
  const launch = new URL('/json/launch', url);
  expect((await fetch(launch, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status).toBe(401);
  const response = await fetch(new URL('/json/list', url), {
    headers: { Authorization: ['Bearer', token].join(' ') },
  });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([]);
});

test('rejects profile paths outside allowed roots', async ({ agentEndpoint }) => {
  const { url } = await agentEndpoint({ args: ['--port', '0'] });
  const response = await fetch(new URL('/json/launch', url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      browserType: 'chromium',
      userDataDir: '/etc',
      launchOptions: {},
      contextOptions: {},
    }),
  });
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({
    error: {
      code: 'PROFILE_PATH_NOT_ALLOWED',
      message: 'Profile directory is outside the allowed roots',
    },
  });
});

test('fails closed when a non-loopback host has no authentication credential', async () => {
  const previousToken = process.env.DARBOT_BROWSER_SERVER_TOKEN;
  const previousAlias = process.env.BROWSER_AGENT_TOKEN;
  delete process.env.DARBOT_BROWSER_SERVER_TOKEN;
  delete process.env.BROWSER_AGENT_TOKEN;
  try {
    const server = new BrowserServer();
    await expect(server.start({ host: '0.0.0.0', port: 0 })).rejects.toThrow('requires an authentication token');
  } finally {
    if (previousToken !== undefined)
      process.env.DARBOT_BROWSER_SERVER_TOKEN = previousToken;
    if (previousAlias !== undefined)
      process.env.BROWSER_AGENT_TOKEN = previousAlias;
  }
});
