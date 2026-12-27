#!/usr/bin/env node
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

/* eslint-disable no-console */

import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Command } from 'commander';
import playwright from 'playwright';
import { z } from 'zod';

import { HttpServer } from './httpServer.js';
import { packageJSON } from './package.js';
import { cacheDir } from './fileUtils.js';

import type http from 'http';

const MAX_BODY_BYTES = 256 * 1024;
const launchSchema = z.object({
  browserType: z.literal('chromium'),
  userDataDir: z.string().min(1).max(4096),
  launchOptions: z.record(z.string(), z.unknown()),
  contextOptions: z.record(z.string(), z.unknown()),
}).strict();

export type LaunchBrowserRequest = {
  browserType: string;
  userDataDir: string;
  launchOptions: playwright.LaunchOptions;
  contextOptions: playwright.BrowserContextOptions;
};

export type BrowserInfo = {
  browserType: string;
  userDataDir: string;
  cdpPort: number;
  launchOptions: playwright.LaunchOptions;
  contextOptions: playwright.BrowserContextOptions;
  error?: string;
};

export type BrowserServerOptions = {
  port?: number;
  preferredPort?: number;
  host?: string;
  authToken?: string;
  profileRoots?: string[];
};

type BrowserEntry = {
  browser: playwright.Browser | undefined;
  info: BrowserInfo;
};

type ApiErrorDetails = {
  status: number;
  code: string;
  message: string;
};

class ApiError extends Error {
  constructor(readonly details: ApiErrorDetails) {
    super(details.message);
  }
}

export class BrowserServer {
  private _server = new HttpServer();
  private _entries: BrowserEntry[] = [];
  private _closing: Promise<void> | undefined;
  private _token: string | undefined;
  private _profileRoots: string[] = [];
  private _started = false;
  private _launches = new Map<string, Promise<BrowserInfo>>();

  async start(options: number | BrowserServerOptions = {}): Promise<void> {
    if (this._started)
      throw new Error('Browser server is already started');
    const config = typeof options === 'number' ? { port: options } : options;
    const host = config.host ?? 'localhost';
    this._token = config.authToken ?? process.env.DARBOT_BROWSER_SERVER_TOKEN ?? process.env.BROWSER_AGENT_TOKEN;
    if (this._token !== undefined && this._token.length === 0)
      throw new Error('Browser server authentication token must not be empty');
    if (!isLoopbackHost(host) && !this._token)
      throw new Error('Browser server requires an authentication token when listening on a non-loopback host');

    this._profileRoots = (config.profileRoots ?? configuredProfileRoots()).map(root => path.resolve(root));
    this._server.routePath('/json/list', async (req, res) => {
      try {
        requireMethod(req, 'GET');
        this._authorize(req);
        this._sendJson(res, 200, this._entries.map(entry => entry.info));
      } catch (error) {
        this._sendError(res, error);
      }
    });
    this._server.routePath('/json/launch', async (req, res) => {
      try {
        this._assertNotClosing();
        requireMethod(req, 'POST');
        this._authorize(req);
        requireJsonContentType(req);
        const raw = await readBody(req);
        const parsed = launchSchema.safeParse(raw);
        if (!parsed.success)
          throw new ApiError({ status: 400, code: 'INVALID_REQUEST', message: 'Invalid launch request' });
        const request = parsed.data as LaunchBrowserRequest;
        await this._validateProfilePath(request.userDataDir);
        let info = this._entries.map(entry => entry.info).find(info => info.userDataDir === request.userDataDir);
        if (!info || info.error) {
          let launch = this._launches.get(request.userDataDir);
          if (!launch) {
            launch = this._newBrowser(request);
            this._launches.set(request.userDataDir, launch);
          }
          try {
            info = await launch;
          } finally {
            if (this._launches.get(request.userDataDir) === launch)
              this._launches.delete(request.userDataDir);
          }
        }
        this._sendJson(res, 200, info);
      } catch (error) {
        this._sendError(res, error);
      }
    });

    await this._server.start({
      host,
      ...(config.port !== undefined && { port: config.port }),
      ...(config.preferredPort !== undefined && { preferredPort: config.preferredPort }),
    });
    this._started = true;
    this._setEntries([]);
  }

  async close(): Promise<void> {
    if (this._closing)
      return this._closing;
    this._closing = (async () => {
      const entries = this._entries;
      this._entries = [];
      await Promise.allSettled([...this._launches.values()]);
      entries.push(...this._entries);
      this._entries = [];
      await Promise.allSettled(entries.map(entry => entry.browser?.close()));
      await this._server.stop();
    })();
    return this._closing;
  }

  urlPrefix(purpose: 'human-readable' | 'precise' = 'human-readable'): string {
    return this._server.urlPrefix(purpose);
  }

  private _authorize(req: http.IncomingMessage): void {
    if (!this._token)
      return;
    const header = req.headers.authorization;
    const prefix = 'Bearer ';
    if (typeof header !== 'string' || !header.startsWith(prefix) ||
        !safeTokenEqual(header.slice(prefix.length), this._token))
      throw new ApiError({ status: 401, code: 'UNAUTHORIZED', message: 'A valid authorization credential is required' });
  }

  private _assertNotClosing(): void {
    if (this._closing)
      throw new ApiError({ status: 503, code: 'SERVER_CLOSING', message: 'Browser server is closing' });
  }

  private async _validateProfilePath(userDataDir: string): Promise<void> {
    if (!path.isAbsolute(userDataDir))
      throw new ApiError({ status: 400, code: 'INVALID_PROFILE_PATH', message: 'Profile path must be absolute' });
    let realProfile: string;
    try {
      const stats = await fs.promises.lstat(userDataDir);
      if (stats.isSymbolicLink() || !stats.isDirectory())
        throw new Error('not a directory');
      realProfile = await fs.promises.realpath(userDataDir);
      const insideAllowedRoot = await this._isInsideAllowedRoot(realProfile);
      if (!insideAllowedRoot)
        throw new ApiError({ status: 403, code: 'PROFILE_PATH_NOT_ALLOWED', message: 'Profile directory is outside the allowed roots' });
      if (process.getuid && stats.uid !== process.getuid())
        throw new Error('profile is not owned by the server user');
      return;
    } catch (error) {
      if (error instanceof ApiError)
        throw error;
      throw new ApiError({ status: 403, code: 'INVALID_PROFILE_PATH', message: 'Profile directory is not a server-owned directory' });
    }
  }

  private async _isInsideAllowedRoot(realProfile: string): Promise<boolean> {
    for (const root of this._profileRoots) {
      try {
        const realRoot = await fs.promises.realpath(root);
        if (realProfile === realRoot || realProfile.startsWith(realRoot + path.sep))
          return true;
      } catch {
        // Continue checking other configured roots.
      }
    }
    return false;
  }

  private async _newBrowser(request: LaunchBrowserRequest): Promise<BrowserInfo> {
    const cdpPort = await findFreePort();
    const requestArgs = Array.isArray(request.launchOptions.args) ? request.launchOptions.args.map(String) : [];
    if (requestArgs.some(arg => /--remote-debugging-(?:port|address)(?:=|$)/i.test(arg)))
      throw new ApiError({ status: 400, code: 'INVALID_LAUNCH_OPTIONS', message: 'Remote debugging flags are managed by the browser server' });
    const launchOptions: playwright.LaunchOptions = {
      ...request.launchOptions,
      args: [
        ...requestArgs,
        `--remote-debugging-port=${cdpPort}`,
        '--remote-debugging-address=127.0.0.1',
      ],
    };
    const info: BrowserInfo = {
      browserType: request.browserType,
      userDataDir: request.userDataDir,
      cdpPort,
      launchOptions,
      contextOptions: request.contextOptions,
    };
    let browser: playwright.Browser | undefined;
    let context: playwright.BrowserContext | undefined;
    try {
      context = await playwright.chromium.launchPersistentContext(request.userDataDir, {
        ...launchOptions,
        ...request.contextOptions,
        handleSIGINT: false,
        handleSIGTERM: false,
      });
      browser = context.browser() ?? undefined;
      if (!browser)
        throw new Error('Chromium did not expose a browser process');
      await verifyCdpEndpoint(cdpPort);
    } catch (error) {
      await context?.close().catch(() => {});
      throw new ApiError({
        status: 500,
        code: 'BROWSER_LAUNCH_FAILED',
        message: error instanceof Error ? error.message : 'Browser launch failed',
      });
    }

    this._setEntries([...this._entries, { browser, info }]);
    browser?.on('disconnected', () => {
      this._setEntries(this._entries.filter(entry => entry.browser !== browser));
    });
    return info;
  }

  private _sendError(res: http.ServerResponse, error: unknown): void {
    if (error instanceof ApiError) {
      this._sendJson(res, error.details.status, { error: { code: error.details.code, message: error.details.message } });
      return;
    }
    if (error instanceof SyntaxError) {
      this._sendJson(res, 400, { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } });
      return;
    }
    console.error(error);
    this._sendJson(res, 500, { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }

  private _sendJson(res: http.ServerResponse, status: number, body: unknown): void {
    if (res.writableEnded)
      return;
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(JSON.stringify(body));
  }

  private _updateReport() {
    process.stdout.write('\x1b[2J\x1b[H');
    process.stdout.write(`Browser Server v${packageJSON.version}\n`);
    process.stdout.write(`Listening on ${this._server.urlPrefix('human-readable')}\n\n`);
    if (this._entries.length === 0) {
      process.stdout.write('No browsers currently running\n');
      return;
    }
    process.stdout.write('Running browsers:\n');
    for (const entry of this._entries)
      process.stdout.write(`\x1b[32m${entry.info.browserType}\x1b[0m (${entry.info.userDataDir}) - \x1b[32mrunning\x1b[0m\n`);
  }

  private _setEntries(entries: BrowserEntry[]) {
    this._entries = entries;
    this._updateReport();
  }
}

function configuredProfileRoots(): string[] {
  const configured = process.env.DARBOT_BROWSER_PROFILE_ROOTS ?? process.env.BROWSER_AGENT_PROFILE_ROOTS;
  return configured ? configured.split(path.delimiter).filter(Boolean) : [path.dirname(cacheDir()), process.cwd()];
}

function isLoopbackHost(host: string): boolean {
  const normalized = host.toLowerCase().replace(/^\[|\]$/g, '');
  return normalized === 'localhost' || normalized === '::1' || /^127(?:\.\d{1,3}){3}$/.test(normalized);
}

function safeTokenEqual(actual: string, expected: string): boolean {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

function requireMethod(req: http.IncomingMessage, method: string): void {
  if (req.method !== method)
    throw new ApiError({ status: 405, code: 'METHOD_NOT_ALLOWED', message: `Method must be ${method}` });
}

function requireJsonContentType(req: http.IncomingMessage): void {
  const contentType = req.headers['content-type'];
  if (typeof contentType !== 'string' || !/^application\/json(?:\s*;|$)/i.test(contentType))
    throw new ApiError({ status: 415, code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json' });
}

async function readBody(req: http.IncomingMessage): Promise<unknown> {
  const declaredLength = Number(req.headers['content-length'] ?? 0);
  if (declaredLength > MAX_BODY_BYTES)
    throw new ApiError({ status: 413, code: 'BODY_TOO_LARGE', message: 'Request body is too large' });
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) {
      req.resume();
      throw new ApiError({ status: 413, code: 'BODY_TOO_LARGE', message: 'Request body is too large' });
    }
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function verifyCdpEndpoint(port: number): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 30; ++attempt) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(1000) });
      if (!response.ok)
        throw new Error(`CDP endpoint returned HTTP ${response.status}`);
      const version = await response.json() as { Browser?: unknown, 'Protocol-Version'?: unknown };
      if (typeof version.Browser !== 'string' || typeof version['Protocol-Version'] !== 'string')
        throw new Error('CDP endpoint returned an invalid version response');
      return;
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  throw new Error(`CDP endpoint did not become available: ${errorMessage(lastError)}`);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as net.AddressInfo;
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function runCli(): Promise<void> {
  const command = new Command('darbot-browser-server')
      .description('Run the authenticated Darbot browser launch server')
      .option('-p, --port <port>', 'Port to listen on', '9224')
      .option('-H, --host <host>', 'Host to bind to', 'localhost')
      .option('--token <token>', 'Authentication credential (prefer DARBOT_BROWSER_SERVER_TOKEN)')
      .option('--profile-root <path...>', 'Allowed profile roots (repeatable)')
      .action(async (options: { port: string, host: string, token?: string, profileRoot?: string[] }) => {
        const port = Number(options.port);
        if (!Number.isInteger(port) || port < 0 || port > 65535)
          throw new Error('Port must be an integer between 0 and 65535');
        const server = new BrowserServer();
        let closing = false;
        const close = async () => {
          if (closing)
            return;
          closing = true;
          await server.close();
        };
        process.once('SIGINT', () => void close());
        process.once('SIGTERM', () => void close());
        process.stdin.once('close', () => void close());
        await server.start({
          port,
          host: options.host,
          ...(options.token !== undefined && { authToken: options.token }),
          ...(options.profileRoot !== undefined && { profileRoots: options.profileRoot }),
        });
      });
  await command.parseAsync(process.argv);
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  await runCli().catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
