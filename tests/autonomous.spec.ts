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
import { test, expect } from './fixtures.js';
import fs from 'node:fs';
import path from 'node:path';
import { MemoryManager } from '../src/memory.js';

test.describe('Memory System', () => {
  test('should generate consistent state hashes', async () => {
    const domSnapshot1 = '<html><body><h1>Test Page</h1></body></html>';
    const domSnapshot2 = '<html><body><h1>Test Page</h1></body></html>';
    const domSnapshot3 = '<html><body><h1>Different Page</h1></body></html>';

    const hash1 = MemoryManager.stateHash(domSnapshot1);
    const hash2 = MemoryManager.stateHash(domSnapshot2);
    const hash3 = MemoryManager.stateHash(domSnapshot3);

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
    expect(hash1).toMatch(/^[a-f0-9]{16}$/);
  });

  test('should store and retrieve states', async ({}, testInfo) => {
    const url = 'https://example.com';
    const title = 'Example Page';
    const domSnapshot = '<html><body><h1>Test</h1></body></html>';
    const links = ['https://example.com/page1', 'https://example.com/page2'];

    const memory = new MemoryManager({
      enabled: true,
      connector: 'local',
      storagePath: testInfo.outputPath('memory'),
    });
    const stateHash = await memory.storeState(url, title, domSnapshot, undefined, links);

    expect(stateHash).toMatch(/^[a-f0-9]{16}$/);

    const hasState = await memory.hasState(domSnapshot);
    expect(hasState).toBe(true);

    const retrievedState = await memory.getState(stateHash);
    expect(retrievedState).toBeTruthy();
    expect(retrievedState!.url).toBe(url);
    expect(retrievedState!.title).toBe(title);
    expect(retrievedState!.links).toEqual(links);
  });

  test('should handle disabled memory gracefully', async () => {
    const memory = new MemoryManager({ enabled: false });

    const stateHash = await memory.storeState('http://test.com', 'Test', '<html></html>');
    expect(stateHash).toBe('');

    const hasState = await memory.hasState('<html></html>');
    expect(hasState).toBe(false);

    const states = await memory.getAllStates();
    expect(states).toHaveLength(0);
  });
});

test.describe('Autonomous Tools', () => {
  test('should configure autonomous crawling', async () => {
    // This would test the tool configuration
    // For now, just verify the tool exports exist
    const { default: autonomousTools } = await import('../src/tools/autonomous.js');

    expect(autonomousTools).toBeDefined();
    expect(autonomousTools).toHaveLength(2);

    const toolNames = autonomousTools.map(tool => tool.schema.name);
    expect(toolNames).toContain('browser_start_autonomous_crawl');
    expect(toolNames).toContain('browser_configure_memory');
  });

  test('should validate autonomous crawl parameters', async () => {
    const { browserStartAutonomousCrawl } = await import('../src/tools/autonomous.js');

    const schema = browserStartAutonomousCrawl.schema.inputSchema;

    // Valid parameters
    const validParams = {
      startUrl: 'https://example.com',
      maxDepth: 3,
      maxPages: 50,
      memoryEnabled: true
    };

    const result = schema.safeParse(validParams);
    expect(result.success).toBe(true);

    // Invalid URL
    const invalidParams = {
      startUrl: 'not-a-url',
      maxDepth: 3
    };

    const invalidResult = schema.safeParse(invalidParams);
    expect(invalidResult.success).toBe(false);
  });

  test('should crawl linked pages through the live orchestrator', async ({ client, server }) => {
    server.setContent('/', '<a href="/page-a">Page A</a>', 'text/html');
    server.setContent('/page-a', '<h1>Reached page A</h1>', 'text/html');

    const result = await client.callTool({
      name: 'browser_start_autonomous_crawl',
      arguments: {
        startUrl: server.PREFIX,
        maxDepth: 2,
        maxPages: 2,
        timeoutMs: 30000,
        strategy: 'bfs',
        generateReport: true,
        takeScreenshots: false,
        memoryEnabled: false,
        waitForCompletion: true,
      },
    });

    expect(result).toContainTextContent('Autonomous crawling completed');
    expect(result).toContainTextContent('- Pages visited: 2');
    expect(result).toContainTextContent('- Strategy: bfs');
    const text = result.content.find(item => item.type === 'text');
    const reportPath = text?.type === 'text' ? /- Report: (.+)/.exec(text.text)?.[1] : undefined;
    expect(reportPath).toBeTruthy();
    const report = JSON.parse(await fs.promises.readFile(path.join(path.dirname(reportPath!), 'report.json'), 'utf8'));
    expect(report.stats.pagesVisited).toBe(2);
    expect(report.states).toHaveLength(2);
    await fs.promises.rm(path.dirname(reportPath!), { recursive: true, force: true });
  });

  test('should expose terminal status through the start tool lifecycle', async ({ client, server }) => {
    server.route('/', (_request, response) => {
      setTimeout(() => {
        response.writeHead(200, { 'Content-Type': 'text/html' });
        response.end('<a href="/a">A</a><a href="/b">B</a>');
      }, 3000);
    });
    server.setContent('/a', '<h1>A</h1>', 'text/html');
    server.setContent('/b', '<h1>B</h1>', 'text/html');

    const start = await client.callTool({
      name: 'browser_start_autonomous_crawl',
      arguments: {
        startUrl: server.PREFIX,
        maxPages: 3,
        generateReport: false,
        takeScreenshots: false,
        memoryEnabled: false,
        waitForCompletion: false,
      },
    });
    expect(start).toContainTextContent('Autonomous crawl started:');
    const text = start.content.find(item => item.type === 'text');
    const sessionId = text?.type === 'text' ? /started: (crawl_[^\s]+)/.exec(text.text)?.[1] : undefined;
    expect(sessionId).toBeTruthy();

    const concurrent = await client.callTool({
      name: 'browser_start_autonomous_crawl',
      arguments: {
        startUrl: `${server.PREFIX}second`,
        generateReport: false,
        waitForCompletion: false,
      },
    });
    expect(concurrent).toContainTextContent('is still active');

    const status = await client.callTool({
      name: 'browser_start_autonomous_crawl',
      arguments: { operation: 'finalize', sessionId },
    });
    expect(status).toContainTextContent(`Autonomous crawl finalize: ${sessionId}`);
    expect(status).toContainTextContent('- Status: completed');
    expect(status).toContainTextContent('- Pages visited: 3');

    const cancelCompleted = await client.callTool({
      name: 'browser_start_autonomous_crawl',
      arguments: { operation: 'cancel', sessionId },
    });
    expect(cancelCompleted).toContainTextContent('- Status: completed');
  });

  test('should fail explicitly when remote memory is selected', async ({ client }) => {
    await client.callTool({
      name: 'browser_configure_memory',
      arguments: {
        enabled: true,
        connector: 'darbot-memory-mcp',
        endpoint: 'https://memory.example.test/mcp',
      },
    });

    const result = await client.callTool({
      name: 'browser_start_autonomous_crawl',
      arguments: {
        startUrl: 'https://example.test',
        memoryEnabled: true,
      },
    });
    expect(result).toContainTextContent('Darbot Memory MCP connector is not implemented');
  });
});
