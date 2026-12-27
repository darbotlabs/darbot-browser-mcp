/**
 * Copyright (c) DarbotLabs.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 */

import fs from 'node:fs';
import path from 'node:path';

import { z } from 'zod';
import type { WorkflowParamValue } from '../ai/workflow.js';
import { LocalMemoryStorage } from '../memory.js';
import { defineTool } from './tool.js';

const workflowStepSchema = z.object({
  action: z.string().min(1),
  parameters: z.record(z.string(), z.any()),
  retryCount: z.number().int().nonnegative().optional(),
  timeout: z.number().int().positive().optional(),
  onError: z.enum(['continue', 'retry', 'abort']).optional(),
});

const browserWorkflowManage = defineTool({
  capability: 'core',
  schema: {
    name: 'browser_workflow_manage',
    title: 'Manage workflow templates and executions',
    description: 'List or register workflow templates, and list or cancel active workflow executions.',
    inputSchema: z.object({
      operation: z.enum(['list', 'active', 'cancel', 'register']),
      execution_id: z.string().min(1).optional(),
      name: z.string().min(1).optional(),
      description: z.string().optional(),
      steps: z.array(workflowStepSchema).min(1).optional(),
      requiredParameters: z.array(z.string()).optional(),
      expectedDuration: z.number().int().nonnegative().optional(),
      successCriteria: z.array(z.string()).optional(),
    }),
    type: 'destructive',
  },
  handle: async (context, params) => {
    let text: string;
    switch (params.operation) {
      case 'list': {
        const templates = context.workflowEngine().getTemplates();
        text = templates.length === 0
          ? 'No workflow templates registered.'
          : templates.map(template => [
            `**${template.name}**`,
            `Description: ${template.description}`,
            `Required parameters: ${template.requiredParameters.join(', ') || '(none)'}`,
            `Expected duration: ${template.expectedDuration}s`,
            `Success criteria: ${template.successCriteria.join('; ') || '(none)'}`,
            `Steps: ${template.steps.length}`,
          ].join('\n')).join('\n\n');
        break;
      }
      case 'active': {
        const executions = context.workflowEngine().getActiveExecutions();
        text = executions.length === 0
          ? 'No active workflow executions.'
          : executions.map(execution => [
            `**${execution.templateName}**`,
            `Execution ID: ${execution.id ?? '(unavailable)'}`,
            `Status: ${execution.status}`,
            `Current step: ${execution.currentStep}`,
            `Started: ${new Date(execution.startTime).toISOString()}`,
          ].join('\n')).join('\n\n');
        break;
      }
      case 'cancel': {
        if (!params.execution_id)
          throw new Error('execution_id is required for cancel');
        const cancelled = context.workflowEngine().cancelExecution(params.execution_id);
        text = cancelled
          ? `Workflow execution "${params.execution_id}" cancelled.`
          : `Execution "${params.execution_id}" was not found or is not running.`;
        break;
      }
      case 'register': {
        if (!params.name || params.description === undefined || !params.steps
          || !params.requiredParameters || params.expectedDuration === undefined
          || !params.successCriteria)
          throw new Error('name, description, steps, requiredParameters, expectedDuration, and successCriteria are required for register');
        context.workflowEngine().registerTemplate({
          name: params.name,
          description: params.description,
          steps: params.steps.map(step => ({
            action: step.action,
            parameters: step.parameters as Record<string, WorkflowParamValue>,
            ...(step.retryCount !== undefined && { retryCount: step.retryCount }),
            ...(step.timeout !== undefined && { timeout: step.timeout }),
            ...(step.onError !== undefined && { onError: step.onError }),
          })),
          requiredParameters: params.requiredParameters,
          expectedDuration: params.expectedDuration,
          successCriteria: params.successCriteria,
        });
        text = `Workflow template "${params.name}" registered with ${params.steps.length} step(s).`;
        break;
      }
    }
    return {
      code: [`// Manage workflows: ${params.operation}`],
      captureSnapshot: false,
      waitForNetwork: false,
      resultOverride: { content: [{ type: 'text' as const, text }] },
    };
  },
});

const memoryInputSchema = z.object({
  storage_path: z.string().optional().describe('Storage directory inside the configured DARBOT_MEMORY_DIR root; defaults to the root itself.'),
});

async function resolveMemoryStoragePath(requestedPath?: string): Promise<string> {
  const root = path.resolve(process.env.DARBOT_MEMORY_DIR || path.join(process.cwd(), '.darbot', 'memory'));
  await fs.promises.mkdir(root, { recursive: true });
  const realRoot = await fs.promises.realpath(root);
  const candidate = requestedPath ? path.resolve(root, requestedPath) : realRoot;
  const relativeCandidate = path.relative(root, candidate);
  if (relativeCandidate.startsWith('..') || path.isAbsolute(relativeCandidate))
    throw new Error(`Crawl memory storage must stay inside ${root}`);

  await fs.promises.mkdir(candidate, { recursive: true });
  const realCandidate = await fs.promises.realpath(candidate);
  const relativeRealPath = path.relative(realRoot, realCandidate);
  if (relativeRealPath.startsWith('..') || path.isAbsolute(relativeRealPath))
    throw new Error(`Crawl memory storage must stay inside ${realRoot}`);
  return realCandidate;
}

const browserMemoryManage = defineTool({
  capability: 'core',
  schema: {
    name: 'browser_memory_manage',
    title: 'Manage crawl memory',
    description: 'List states stored by autonomous crawl memory or clear validated crawl-state files.',
    inputSchema: memoryInputSchema.extend({
      operation: z.enum(['list', 'clear']),
    }),
    type: 'destructive',
  },
  handle: async (_context, params) => {
    const storage = new LocalMemoryStorage({ storagePath: await resolveMemoryStoragePath(params.storage_path) });
    let text: string;
    if (params.operation === 'clear') {
      await storage.clear();
      text = 'Crawl memory cleared.';
    } else {
      const states = await storage.getAllStates();
      text = states.length === 0
        ? 'No crawl states stored.'
        : states.map(state => [
          `**${state.url}**`,
          `Title: ${state.title || '(none)'}`,
          `State hash: ${state.stateHash}`,
          `Timestamp: ${new Date(state.timestamp).toISOString()}`,
          `Visited: ${state.visited}`,
          `Links: ${state.links.length}`,
        ].join('\n')).join('\n\n');
    }
    return {
      code: [`// Manage crawl memory: ${params.operation}`],
      captureSnapshot: false,
      waitForNetwork: false,
      resultOverride: { content: [{ type: 'text' as const, text }] },
    };
  },
});

export default [
  browserWorkflowManage,
  browserMemoryManage,
];
