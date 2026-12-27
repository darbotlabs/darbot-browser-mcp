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

import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import os from 'node:os';

import debug from 'debug';
import * as playwright from 'playwright';
import { userDataDir } from './fileUtils.js';

import type { FullConfig } from './config.js';
import type { BrowserInfo, LaunchBrowserRequest } from './browserServer.js';

const testDebug = debug('pw:mcp:test');

/**
 * Suppress the `navigator.webdriver` flag every newly-created context exposes.
 *
 * Playwright launches Chromium with `--enable-automation`, which causes pages
 * to see `navigator.webdriver === true`. Many sites (e.g. anti-bot WAFs)
 * gate user-agent behaviour on this flag and either rate-limit or outright
 * block automation. Since the entire point of darbot-browser-mcp is to drive
 * a real user-facing workflow, we override the property to `false` in every
 * future document via `addInitScript`. Existing pages need no fix-up because
 * contexts always run the init script on next navigation/document.
 *
 * Implemented as a context-scoped tweak (not a global launch flag) so it
 * survives `--isolated`, persistent and remote/CDP launch modes.
 */
async function hardenAutomationContext(browserContext: playwright.BrowserContext): Promise<void> {
  await browserContext.addInitScript(() => {
    try {
      Object.defineProperty(Navigator.prototype, 'webdriver', {
        configurable: true,
        enumerable: true,
        get: () => false,
      });
    } catch {
      // Ignore: a page may already have an immutable property here.
    }
  });
}

export function contextFactory(browserConfig: FullConfig['browser']): BrowserContextFactory {
  if (browserConfig.remoteEndpoint)
    return new RemoteContextFactory(browserConfig);
  if (browserConfig.cdpEndpoint)
    return new CdpContextFactory(browserConfig);
  if (browserConfig.isolated)
    return new IsolatedContextFactory(browserConfig);
  if (browserConfig.browserAgent)
    return new BrowserServerContextFactory(browserConfig);
  return new PersistentContextFactory(browserConfig);
}

export interface BrowserContextFactory {
  createContext(): Promise<{ browserContext: playwright.BrowserContext, close: () => Promise<void> }>;
}

class BaseContextFactory implements BrowserContextFactory {
  readonly browserConfig: FullConfig['browser'];
  protected _browserPromise: Promise<playwright.Browser> | undefined;
  readonly name: string;

  constructor(name: string, browserConfig: FullConfig['browser']) {
    this.name = name;
    this.browserConfig = browserConfig;
  }

  protected async _obtainBrowser(): Promise<playwright.Browser> {
    if (this._browserPromise)
      return this._browserPromise;
    testDebug(`obtain browser (${this.name})`);
    this._browserPromise = this._doObtainBrowser();
    void this._browserPromise.then(browser => {
      browser.on('disconnected', () => {
        this._browserPromise = undefined;
      });
    }).catch(() => {
      this._browserPromise = undefined;
    });
    return this._browserPromise;
  }

  protected async _doObtainBrowser(): Promise<playwright.Browser> {
    throw new Error('Not implemented');
  }

  async createContext(): Promise<{ browserContext: playwright.BrowserContext, close: () => Promise<void> }> {
    testDebug(`create browser context (${this.name})`);
    const browser = await this._obtainBrowser();
    const browserContext = await this._doCreateContext(browser);
    await hardenAutomationContext(browserContext);
    return { browserContext, close: () => this._closeBrowserContext(browserContext, browser) };
  }

  protected async _doCreateContext(browser: playwright.Browser): Promise<playwright.BrowserContext> {
    throw new Error('Not implemented');
  }

  private async _closeBrowserContext(browserContext: playwright.BrowserContext, browser: playwright.Browser) {
    testDebug(`close browser context (${this.name})`);
    if (browser.contexts().length === 1)
      this._browserPromise = undefined;
    await browserContext.close().catch(() => {});
    if (browser.contexts().length === 0) {
      testDebug(`close browser (${this.name})`);
      await browser.close().catch(() => {});
    }
  }
}

class IsolatedContextFactory extends BaseContextFactory {
  constructor(browserConfig: FullConfig['browser']) {
    super('isolated', browserConfig);
  }

  protected override async _doObtainBrowser(): Promise<playwright.Browser> {
    await injectCdpPort(this.browserConfig);
    const browserType = playwright[this.browserConfig.browserName];
    return browserType.launch({
      ...this.browserConfig.launchOptions,
      handleSIGINT: false,
      handleSIGTERM: false,
    }).catch(error => {
      if (error.message.includes('Executable doesn\'t exist'))
        throw new Error(`Browser specified in your config is not installed. Either install it (likely) or change the config.`);
      throw error;
    });
  }

  protected override async _doCreateContext(browser: playwright.Browser): Promise<playwright.BrowserContext> {
    return browser.newContext(this.browserConfig.contextOptions);
  }
}

class CdpContextFactory extends BaseContextFactory {
  constructor(browserConfig: FullConfig['browser']) {
    super('cdp', browserConfig);
  }

  protected override async _doObtainBrowser(): Promise<playwright.Browser> {
    return playwright.chromium.connectOverCDP(this.browserConfig.cdpEndpoint!);
  }

  protected override async _doCreateContext(browser: playwright.Browser): Promise<playwright.BrowserContext> {
    if (this.browserConfig.isolated)
      return await browser.newContext();
    // CDP-connected browsers always expose at least the default context.
    return browser.contexts()[0]!;
  }
}

class RemoteContextFactory extends BaseContextFactory {
  constructor(browserConfig: FullConfig['browser']) {
    super('remote', browserConfig);
  }

  protected override async _doObtainBrowser(): Promise<playwright.Browser> {
    const url = new URL(this.browserConfig.remoteEndpoint!);
    url.searchParams.set('browser', this.browserConfig.browserName);
    if (this.browserConfig.launchOptions)
      url.searchParams.set('launch-options', JSON.stringify(this.browserConfig.launchOptions));
    return playwright[this.browserConfig.browserName].connect(String(url));
  }

  protected override async _doCreateContext(browser: playwright.Browser): Promise<playwright.BrowserContext> {
    return browser.newContext();
  }
}

class PersistentContextFactory implements BrowserContextFactory {
  readonly browserConfig: FullConfig['browser'];
  private _userDataDirs = new Set<string>();

  constructor(browserConfig: FullConfig['browser']) {
    this.browserConfig = browserConfig;
  }

  async createContext(): Promise<{ browserContext: playwright.BrowserContext, close: () => Promise<void> }> {
    await injectCdpPort(this.browserConfig);
    testDebug('create browser context (persistent)');
    const userDataDir = this.browserConfig.userDataDir ?? await this._createUserDataDir();

    // Fast-fail when the same in-process factory already holds the data dir
    // (typical when a second MCP client connects to a persistent HTTP server).
    // Avoids spawning a second msedge that the OS singleton lock would race
    // and tear down, which previously surfaced as the opaque "Target page,
    // context or browser has been closed" message instead of the actionable
    // --isolated guidance.
    if (this._userDataDirs.has(userDataDir))
      throw new Error(`Browser is already in use for ${userDataDir}, use --isolated to run multiple instances of the same browser`);

    this._userDataDirs.add(userDataDir);
    testDebug('lock user data dir', userDataDir);

    const browserType = playwright[this.browserConfig.browserName];
    for (let i = 0; i < 5; i++) {
      try {
        const browserContext = await browserType.launchPersistentContext(userDataDir, {
          ...this.browserConfig.launchOptions,
          ...this.browserConfig.contextOptions,
          handleSIGINT: false,
          handleSIGTERM: false,
        });
        await hardenAutomationContext(browserContext);
        const close = () => this._closeBrowserContext(browserContext, userDataDir);
        return { browserContext, close };
      } catch (error: any) {
        if (error.message.includes('Executable doesn\'t exist'))
          throw new Error(`Browser specified in your config is not installed. Either install it (likely) or change the config.`);
        if (error.message.includes('ProcessSingleton') || error.message.includes('Invalid URL')) {
          // User data directory is already in use, try again.
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }
        // Out-of-process contention drops the lock cleanly but Playwright now
        // surfaces it as a generic "Target ... has been closed" message; the
        // user should still be steered toward --isolated.
        this._userDataDirs.delete(userDataDir);
        throw error;
      }
    }
    this._userDataDirs.delete(userDataDir);
    throw new Error(`Browser is already in use for ${userDataDir}, use --isolated to run multiple instances of the same browser`);
  }

  private async _closeBrowserContext(browserContext: playwright.BrowserContext, userDataDir: string) {
    testDebug('close browser context (persistent)');
    testDebug('release user data dir', userDataDir);
    await browserContext.close().catch(() => {});
    this._userDataDirs.delete(userDataDir);
    testDebug('close browser context complete (persistent)');
  }

  private async _createUserDataDir() {
    let cacheDirectory: string;
    if (process.platform === 'linux')
      cacheDirectory = process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache');
    else if (process.platform === 'darwin')
      cacheDirectory = path.join(os.homedir(), 'Library', 'Caches');
    else if (process.platform === 'win32')
      cacheDirectory = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    else
      throw new Error('Unsupported platform: ' + process.platform);
    const result = path.join(cacheDirectory, 'ms-playwright', `mcp-${this.browserConfig.launchOptions?.channel ?? this.browserConfig?.browserName}-profile`);
    await fs.promises.mkdir(result, { recursive: true });
    return result;
  }
}

export class BrowserServerContextFactory extends BaseContextFactory {
  constructor(browserConfig: FullConfig['browser']) {
    super('persistent', browserConfig);
  }

  override async createContext(): Promise<{ browserContext: playwright.BrowserContext, close: () => Promise<void> }> {
    testDebug('create browser context (browser agent)');
    const browser = await this._obtainBrowser();
    const browserContext = await this._doCreateContext(browser);
    await hardenAutomationContext(browserContext);
    return {
      browserContext,
      // The browser-agent process owns the remote browser. MCP sessions must
      // not close its shared default context or disconnect other clients.
      close: async () => {
        if (this.browserConfig.isolated)
          await browserContext.close().catch(() => {});
        this._browserPromise = undefined;
      },
    };
  }

  protected override async _doObtainBrowser(): Promise<playwright.Browser> {
    const authToken = process.env.DARBOT_BROWSER_SERVER_TOKEN ?? process.env.BROWSER_AGENT_TOKEN;
    const userDataDir = this.browserConfig.userDataDir ?? await this._createUserDataDir();
    await fs.promises.mkdir(userDataDir, { recursive: true, mode: 0o700 });
    const response = await fetch(new URL(`/json/launch`, this.browserConfig.browserAgent), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken !== undefined && { Authorization: ['Bearer', authToken].join(' ') }),
      },
      body: JSON.stringify({
        browserType: this.browserConfig.browserName,
        userDataDir,
        launchOptions: this.browserConfig.launchOptions,
        contextOptions: this.browserConfig.contextOptions,
      } as LaunchBrowserRequest),
    });
    type BrowserLaunchResponse = {
      browserType: string;
      userDataDir: string;
      cdpPort: number;
      launchOptions: playwright.LaunchOptions;
      contextOptions: playwright.BrowserContextOptions;
      error?: string | { code: string, message: string };
    };
    const payload = await response.json() as BrowserLaunchResponse;
    if (!response.ok) {
      const error = payload.error;
      throw new Error(typeof error === 'object' && error ? error.message : `Browser server returned HTTP ${response.status}`);
    }
    if (payload.error)
      throw new Error(typeof payload.error === 'string' ? payload.error : payload.error.message);
    const info: BrowserInfo = {
      browserType: payload.browserType,
      userDataDir: payload.userDataDir,
      cdpPort: payload.cdpPort,
      launchOptions: payload.launchOptions,
      contextOptions: payload.contextOptions,
    };
    // Prefer IPv4 loopback: on Windows `localhost` often resolves to ::1 first while
    // Chromium's CDP endpoint is bound to 127.0.0.1, causing ECONNREFUSED.
    return await playwright.chromium.connectOverCDP(`http://127.0.0.1:${info.cdpPort}/`);
  }

  protected override async _doCreateContext(browser: playwright.Browser): Promise<playwright.BrowserContext> {
    if (this.browserConfig.isolated)
      return await browser.newContext();
    // Remote-connected browsers always expose at least the default context.
    return browser.contexts()[0]!;
  }

  private async _createUserDataDir() {
    const dir = await userDataDir(this.browserConfig);
    await fs.promises.mkdir(dir, { recursive: true });
    return dir;
  }
}

/**
 * Ensure Chromium-family launches expose a CDP endpoint. Playwright 1.60+
 * ignores the old `launchOptions.cdpPort` knob; pass remote-debugging flags.
 */
async function injectCdpPort(browserConfig: FullConfig['browser']) {
  if (browserConfig.browserName !== 'chromium')
    return;
  const launchOptions = browserConfig.launchOptions as playwright.LaunchOptions & { cdpPort?: number };
  if (launchOptions.args?.some(a => String(a).includes('remote-debugging-port')))
    return;
  const cdpPort = await findFreePort();
  launchOptions.cdpPort = cdpPort;
  launchOptions.args = [
    ...(launchOptions.args ?? []),
    `--remote-debugging-port=${cdpPort}`,
    '--remote-debugging-address=127.0.0.1',
  ];
}

async function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, () => {
      const { port } = server.address() as net.AddressInfo;
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}
