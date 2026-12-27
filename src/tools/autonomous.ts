/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import { z } from 'zod';
import { defineTool } from './tool.js';
import { CrawlOrchestrator, type OrchestratorConfig, type CrawlSession } from '../orchestrator.js';
import type { MemoryConfig } from '../memory.js';
import type { Context } from '../context.js';

type CrawlEntry = {
  orchestrator: CrawlOrchestrator;
  completion: Promise<CrawlSession>;
  startUrl: string;
  goal?: string;
  strategy: 'bfs' | 'dfs' | 'focused';
};

const defaultMemoryConfig: MemoryConfig = { enabled: true, connector: 'local' };
const memoryConfigs = new WeakMap<Context, MemoryConfig>();
const crawlSessions = new WeakMap<Context, Map<string, CrawlEntry>>();

function sessionsFor(context: Context): Map<string, CrawlEntry> {
  let sessions = crawlSessions.get(context);
  if (!sessions) {
    sessions = new Map();
    crawlSessions.set(context, sessions);
  }
  return sessions;
}

function latestSession(sessions: Map<string, CrawlEntry>, sessionId?: string): [string, CrawlEntry] | undefined {
  if (sessionId) {
    const entry = sessions.get(sessionId);
    return entry ? [sessionId, entry] : undefined;
  }
  return Array.from(sessions.entries()).at(-1);
}

function sessionText(entry: CrawlEntry, session: CrawlSession, action: string): string {
  const heading = action === 'finished' && session.status === 'completed'
    ? 'Autonomous crawling completed'
    : `Autonomous crawl ${action}`;
  return [
    `${heading}: ${session.sessionId}`,
    '',
    '**Session:**',
    `- Start URL: ${entry.startUrl}`,
    `- Goal: ${entry.goal || 'Autonomous exploration'}`,
    `- Strategy: ${entry.strategy}`,
    `- Status: ${session.status}`,
    `- Pages visited: ${session.stats.pagesVisited}`,
    `- Actions performed: ${session.stats.actionsPerformed}`,
    `- Errors: ${session.stats.errorsEncountered}`,
    session.stats.reportPath ? `- Report: ${session.stats.reportPath}` : '- Report: (not generated)',
    session.endTime ? `- Duration: ${((session.endTime - session.startTime) / 1000).toFixed(1)}s` : '- Duration: (running)',
    session.finishReason ? `- Finish reason: ${session.finishReason}` : '',
  ].filter(Boolean).join('\n');
}

export const browserStartAutonomousCrawl = defineTool({
  capability: 'core',
  schema: {
    name: 'browser_start_autonomous_crawl',
    title: 'Manage Autonomous Crawling',
    description: 'Start a real autonomous crawl or query, cancel, or finalize it by session ID. Sessions are scoped to the current MCP connection.',
    inputSchema: z.object({
      operation: z.enum(['start', 'status', 'cancel', 'finalize']).default('start'),
      sessionId: z.string().min(1).optional().describe('Session to manage; defaults to the latest session'),
      startUrl: z.string().url().optional().describe('Starting URL (required for start)'),
      goal: z.string().optional(),
      maxDepth: z.number().int().min(1).max(10).default(3),
      maxPages: z.number().int().min(1).max(100).default(50),
      timeoutMs: z.number().int().min(30000).max(600000).default(300000),
      allowedDomains: z.array(z.string()).optional(),
      strategy: z.enum(['bfs', 'dfs', 'focused']).default('bfs'),
      generateReport: z.boolean().default(true),
      takeScreenshots: z.boolean().default(true),
      memoryEnabled: z.boolean().default(true),
      verbose: z.boolean().default(false),
      waitForCompletion: z.boolean().default(true).describe('Wait for terminal completion after starting; set false to manage the session asynchronously'),
    }),
    type: 'destructive',
  },
  handle: async (context, params) => {
    const sessions = sessionsFor(context);

    if (params.operation === 'start') {
      if (!params.startUrl)
        throw new Error('startUrl is required when operation is "start"');
      const active = Array.from(sessions.values()).find(entry =>
        ['starting', 'running'].includes(entry.orchestrator.getSession().status));
      if (active)
        throw new Error(`Autonomous crawl ${active.orchestrator.getSession().sessionId} is still active; cancel or finalize it first`);
      const memoryConfig = memoryConfigs.get(context) ?? { ...defaultMemoryConfig };
      const config: OrchestratorConfig = {
        startUrl: params.startUrl,
        ...(params.goal !== undefined && { goal: params.goal }),
        maxDepth: params.maxDepth,
        maxPages: params.maxPages,
        timeoutMs: params.timeoutMs,
        ...(params.allowedDomains !== undefined && { allowedDomains: params.allowedDomains }),
        generateReport: params.generateReport,
        takeScreenshots: params.takeScreenshots,
        verbose: params.verbose,
        memory: { ...memoryConfig, enabled: params.memoryEnabled && memoryConfig.enabled },
        planner: {
          strategy: params.strategy,
          maxDepth: params.maxDepth,
          maxPages: params.maxPages,
          timeout: params.timeoutMs,
          ...(params.allowedDomains !== undefined && { allowedDomains: params.allowedDomains }),
          ...(params.goal !== undefined && { goalDescription: params.goal }),
        },
      };
      const orchestrator = new CrawlOrchestrator(context, config);
      await context.ensureTab();
      const session = orchestrator.getSession();
      const completion = orchestrator.startCrawling();
      const entry: CrawlEntry = {
        orchestrator,
        completion,
        startUrl: params.startUrl,
        strategy: params.strategy,
        ...(params.goal !== undefined && { goal: params.goal }),
      };
      sessions.set(session.sessionId, entry);
      const terminal = params.waitForCompletion ? await completion : undefined;
      const text = sessionText(entry, terminal ?? orchestrator.getSession(), params.waitForCompletion ? 'finished' : 'started');
      return {
        code: [`// Autonomous crawl ${session.sessionId}`],
        captureSnapshot: false,
        waitForNetwork: false,
        resultOverride: { content: [{ type: 'text' as const, text }] },
      };
    }

    const found = latestSession(sessions, params.sessionId);
    if (!found)
      throw new Error(params.sessionId ? `Unknown autonomous crawl session: ${params.sessionId}` : 'No autonomous crawl session exists in this connection');
    const [sessionId, entry] = found;

    if (params.operation === 'cancel')
      await entry.orchestrator.stopCrawling();
    else if (params.operation === 'finalize')
      await entry.completion;

    const session = entry.orchestrator.getSession();
    return {
      code: [`// Autonomous crawl ${params.operation} ${sessionId}`],
      captureSnapshot: false,
      waitForNetwork: false,
      resultOverride: {
        content: [{ type: 'text' as const, text: sessionText(entry, session, params.operation) }],
      },
    };
  },
});

export const browserConfigureMemory = defineTool({
  capability: 'core',
  schema: {
    name: 'browser_configure_memory',
    title: 'Configure Crawl Memory',
    description: 'Persist autonomous crawl memory configuration for this MCP connection.',
    inputSchema: z.object({
      enabled: z.boolean().default(true),
      connector: z.enum(['local', 'darbot-memory-mcp']).default('local'),
      storagePath: z.string().optional(),
      maxStates: z.number().int().min(10).max(10000).default(1000),
      endpoint: z.string().url().optional(),
    }),
    type: 'destructive',
  },
  handle: async (context, params) => {
    const config: MemoryConfig = {
      enabled: params.enabled,
      connector: params.connector,
      ...(params.storagePath !== undefined && { storagePath: params.storagePath }),
      maxStates: params.maxStates,
      ...(params.endpoint !== undefined && { endpoint: params.endpoint }),
    };
    memoryConfigs.set(context, config);
    return {
      code: [`// Configured memory system: ${params.connector}`],
      captureSnapshot: false,
      waitForNetwork: false,
      resultOverride: {
        content: [{
          type: 'text' as const,
          text: [
            'Memory system configured for this connection:',
            `- Enabled: ${params.enabled}`,
            `- Connector: ${params.connector}`,
            `- Storage Path: ${params.storagePath || 'Default (.darbot/memory)'}`,
            `- Max States: ${params.maxStates}`,
            params.endpoint ? `- Endpoint: ${params.endpoint}` : '',
          ].filter(Boolean).join('\n'),
        }],
      },
    };
  },
});

export default [browserStartAutonomousCrawl, browserConfigureMemory];
