/// <reference lib="dom" />
/* global document, Element */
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

import debug from 'debug';
import fs from 'node:fs';
import path from 'node:path';
import type { Page } from 'playwright-core';
import { MemoryManager, type MemoryConfig } from './memory.js';
import { BFSPlanner, type PlannerConfig, type CrawlAction, type PlannerObservation } from './planner.js';
import { CrawlReporter, type ReporterConfig } from './reporter.js';
import { GuardrailSystem, type GuardrailConfig, type ActionContext } from './guardrails.js';
import { Context } from './context.js';

const log = debug('darbot:orchestrator');

export interface OrchestratorConfig {
  startUrl: string;
  goal?: string;
  sessionId?: string;
  maxDepth?: number;
  maxPages?: number;
  timeoutMs?: number;

  memory?: MemoryConfig;
  planner?: Partial<PlannerConfig>;
  reporter?: Partial<ReporterConfig>;
  guardrails?: Partial<GuardrailConfig>;

  generateReport?: boolean;
  takeScreenshots?: boolean;
  allowedDomains?: string[];
  verbose?: boolean;
}

export interface CrawlSession {
  sessionId: string;
  startTime: number;
  endTime?: number;
  stats: {
    pagesVisited: number;
    actionsPerformed: number;
    errorsEncountered: number;
    reportPath?: string;
  };
  status: 'starting' | 'running' | 'completed' | 'error' | 'cancelled';
  finishReason?: string;
}

/**
 * Main orchestrator for autonomous browser crawling
 */
export class CrawlOrchestrator {
  private readonly config: OrchestratorConfig;
  private readonly memory: MemoryManager;
  private readonly planner: BFSPlanner;
  private readonly reporter: CrawlReporter;
  private readonly guardrails: GuardrailSystem;
  private readonly context: Context;

  private session: CrawlSession;
  private isRunning: boolean = false;
  private shouldStop: boolean = false;
  private completionPromise?: Promise<CrawlSession>;
  private finalized = false;
  private readonly recordedStates = new Map<string, string>();

  constructor(context: Context, config: OrchestratorConfig) {
    this.context = context;
    this.config = {
      sessionId: this.generateSessionId(),
      maxDepth: 3,
      maxPages: 50,
      timeoutMs: 300000,
      generateReport: true,
      takeScreenshots: true,
      verbose: false,
      ...config
    };

    // Initialize subsystems
    this.memory = new MemoryManager(this.config.memory || { enabled: true });

    const plannerConfig: PlannerConfig = {
      maxDepth: this.config.maxDepth!,
      maxPages: this.config.maxPages!,
      timeout: this.config.timeoutMs!,
      ...(this.config.allowedDomains !== undefined && { allowedDomains: this.config.allowedDomains }),
      strategy: 'bfs',
      ...(this.config.goal !== undefined && { goalDescription: this.config.goal }),
      ...this.config.planner
    };
    this.planner = new BFSPlanner(plannerConfig, this.memory);

    this.reporter = new CrawlReporter(
      this.config.sessionId!,
      this.config.startUrl,
      this.config.goal,
      this.config.reporter
    );

    this.guardrails = new GuardrailSystem({
      ...(this.config.maxPages !== undefined && { maxPagesPerDomain: this.config.maxPages }),
      ...(this.config.maxDepth !== undefined && { maxDepth: this.config.maxDepth }),
      ...(this.config.timeoutMs !== undefined && { timeoutMs: this.config.timeoutMs }),
      ...(this.config.allowedDomains !== undefined && { allowedDomains: this.config.allowedDomains }),
      ...this.config.guardrails
    });

    // Initialize session
    this.session = {
      sessionId: this.config.sessionId!,
      startTime: Date.now(),
      stats: {
        pagesVisited: 0,
        actionsPerformed: 0,
        errorsEncountered: 0
      },
      status: 'starting'
    };

    log('Initialized orchestrator with config:', this.config);
  }

  /**
   * Start autonomous crawling session
   */
  startCrawling(): Promise<CrawlSession> {
    if (this.completionPromise)
      return this.completionPromise;
    this.completionPromise = this.runCrawling();
    return this.completionPromise;
  }

  private async runCrawling(): Promise<CrawlSession> {
    this.isRunning = true;
    this.session.status = 'running';
    this.session.startTime = Date.now();
    try {
      log('Starting autonomous crawling session:', this.session.sessionId);
      await this.planner.initialize(this.config.startUrl);
      const startAction: CrawlAction = {
        type: 'navigate',
        url: this.config.startUrl,
        reason: 'Navigate to the configured start URL',
        priority: 1,
      };
      const validation = await this.guardrails.validateAction(startAction, this.getActionContext());
      if (!validation.allowed)
        throw new Error(`Start URL blocked: ${validation.reason}`);
      if (!await this.navigateToUrl(this.config.startUrl))
        throw new Error(`Unable to navigate to ${this.config.startUrl}`);
      this.session.stats.actionsPerformed++;
      this.guardrails.recordAction(startAction, this.config.startUrl);

      while (!this.shouldStop && this.isRunning) {
        if (!await this.performCrawlStep())
          break;
        await this.sleep(500);
        if (Date.now() - this.session.startTime >= this.config.timeoutMs!) {
          this.session.status = 'error';
          this.session.finishReason = `Session timeout exceeded (${this.config.timeoutMs}ms)`;
          this.reporter.addError(this.getCurrentUrl(), this.session.finishReason);
          this.session.stats.errorsEncountered++;
          break;
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log('Fatal error in crawling session:', message);
      if (!this.shouldStop)
        this.session.status = 'error';
      this.session.finishReason = message;
      this.reporter.addError(this.getCurrentUrl() || this.config.startUrl, message);
      this.session.stats.errorsEncountered++;
    } finally {
      await this.finalizeCrawling();
    }

    return this.session;
  }

  /**
   * Stop the crawling session
   */
  async stopCrawling(): Promise<void> {
    if (!['starting', 'running'].includes(this.session.status))
      return;
    log('Stopping crawling session');
    this.shouldStop = true;
    this.session.status = 'cancelled';
    this.session.finishReason = 'Cancelled by request';
    if (this.completionPromise)
      await this.completionPromise;
    else
      await this.finalizeCrawling();
  }

  /**
   * Perform a single crawl step
   */
  private async performCrawlStep(): Promise<boolean> {
    try {
      // Get current page observation
      const observation = await this.getCurrentObservation();
      await this.recordObservation(observation);

      // Plan next action
      const action = await this.planner.planNextAction(observation);

      log('Planned action:', action.type, action.target || action.url || action.reason);

      // Validate action with guardrails
      const actionContext = this.getActionContext();
      const validation = await this.guardrails.validateAction(action, actionContext);

      if (!validation.allowed) {
        log('Action blocked by guardrails:', validation.reason);
        this.reporter.addError(observation.url, `Action blocked: ${validation.reason}`);
        this.session.stats.errorsEncountered++;
        this.session.status = 'error';
        this.session.finishReason = `Action blocked: ${validation.reason}`;
        return false;
      }

      if (action.type === 'finish') {
        log('Crawling finished:', action.reason);
        this.session.finishReason = action.reason;
        return false;
      }

      if (!await this.executeAction(action))
        throw new Error(`Failed to execute ${action.type} action${action.url ? ` for ${action.url}` : ''}`);
      this.session.stats.actionsPerformed++;
      this.guardrails.recordAction(action, observation.url);
      return true;

    } catch (error) {
      log('Error in crawl step:', error);
      throw error;
    }
  }

  /**
   * Get current page observation
   */
  private async getCurrentObservation(): Promise<PlannerObservation> {
    const tab = this.context.currentTabOrDie();
    if (!tab)
      throw new Error('No active tab available');


    const page = tab.page;
    const url = page.url();

    // Get page title
    const title = await page.title().catch(() => 'Untitled');

    // Get accessibility snapshot using aria snapshot (Playwright 1.57+)
    const snapshot = await page.locator(':root').ariaSnapshot().catch(() => '');
    const domSnapshot = snapshot || '';

    // Extract links
    const links = await this.extractLinks(page);

    // Extract clickable elements
    const clickableElements = await this.extractClickableElements(page);

    return {
      url,
      title,
      domSnapshot,
      links: links.map(link => ({
        ...link,
        href: this.normalizeUrl(link.href, url),
      })),
      clickableElements
    };
  }

  /**
   * Extract links from current page
   */
  private async extractLinks(page: Page): Promise<Array<{ text: string; href: string; selector: string }>> {
    try {
      return await page.evaluate(() => {
        const links: Array<{ text: string; href: string; selector: string }> = [];
        const anchorElements = document.querySelectorAll('a[href]');

        anchorElements.forEach((element: Element, index: number) => {
          const href = element.getAttribute('href');
          const text = element.textContent?.trim() || '';

          if (href && text) {
            links.push({
              text: text.substring(0, 100), // Limit text length
              href: href,
              selector: `a[href="${href}"]:nth-of-type(${index + 1})`
            });
          }
        });

        return links.slice(0, 50); // Limit number of links
      });
    } catch (error) {
      log('Error extracting links:', error);
      return [];
    }
  }

  /**
   * Extract clickable elements from current page
   */
  private async extractClickableElements(page: Page): Promise<Array<{ text: string; selector: string; tag: string }>> {
    try {
      return await page.evaluate(() => {
        const elements: Array<{ text: string; selector: string; tag: string }> = [];
        const clickableSelectors = 'button, input[type="button"], input[type="submit"], [role="button"], .btn, .button';
        const clickableElements = document.querySelectorAll(clickableSelectors);

        clickableElements.forEach((element: Element, index: number) => {
          const text = element.textContent?.trim() || element.getAttribute('value') || element.getAttribute('aria-label') || '';
          const tagName = element.tagName.toLowerCase();

          if (text && (element as unknown as { offsetParent: Element | null }).offsetParent !== null) { // Only visible elements
            elements.push({
              text: text.substring(0, 50), // Limit text length
              selector: `${tagName}:nth-of-type(${index + 1})`,
              tag: tagName
            });
          }
        });

        return elements.slice(0, 20); // Limit number of elements
      });
    } catch (error) {
      log('Error extracting clickable elements:', error);
      return [];
    }
  }

  /**
   * Execute a crawl action
   */
  private async executeAction(action: CrawlAction): Promise<boolean> {
    try {
      switch (action.type) {
        case 'navigate':
          if (action.url)
            return await this.navigateToUrl(action.url);

          break;

        case 'click':
          if (action.target)
            return await this.clickElement(action.target);

          break;

        case 'type':
          if (action.target && action.text)
            return await this.typeText(action.target, action.text);

          break;

        case 'wait':
          await this.sleep(2000);
          return true;

        case 'snapshot':
          return await this.takeSnapshot();

        case 'finish':
          return true;
      }

      return false;
    } catch (error) {
      log('Error executing action:', error);
      return false;
    }
  }

  /**
   * Navigate to a URL
   */
  private async navigateToUrl(url: string): Promise<boolean> {
    try {
      const tab = await this.context.ensureTab();

      log('Navigating to:', url);
      await tab.page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });

      return true;
    } catch (error) {
      log('Navigation error:', error);
      return false;
    }
  }

  /**
   * Click an element
   */
  private async clickElement(selector: string): Promise<boolean> {
    try {
      const tab = this.context.currentTabOrDie();
      if (!tab)
        throw new Error('No active tab available');


      log('Clicking element:', selector);
      await tab.page.click(selector, { timeout: 10000 });
      await tab.page.waitForTimeout(2000); // Wait for potential page changes

      return true;
    } catch (error) {
      log('Click error:', error);
      return false;
    }
  }

  /**
   * Type text into an element
   */
  private async typeText(selector: string, text: string): Promise<boolean> {
    try {
      const tab = this.context.currentTabOrDie();
      if (!tab)
        throw new Error('No active tab available');


      log('Typing text into:', selector);
      await tab.page.fill(selector, text);

      return true;
    } catch (error) {
      log('Type error:', error);
      return false;
    }
  }

  /**
   * Take accessibility snapshot
   */
  private async takeSnapshot(): Promise<boolean> {
    try {
      const observation = await this.getCurrentObservation();
      log('Took accessibility snapshot for:', observation.url);
      return true;
    } catch (error) {
      log('Snapshot error:', error);
      return false;
    }
  }

  /**
   * Get action context for guardrails
   */
  private getActionContext(): ActionContext {
    const stats = this.planner.getStats();

    return {
      currentUrl: this.getCurrentUrl(),
      visitedUrls: stats.visitedUrls || [],
      currentDepth: stats.currentDepth || 0,
      sessionStartTime: this.session.startTime,
      lastActionTime: Date.now()
    };
  }

  /**
   * Get current URL from the active tab
   */
  private getCurrentUrl(): string {
    try {
      const tab = this.context.currentTabOrDie();
      return tab.page.url();
    } catch {
      return '';
    }
  }

  /**
   * Finalize crawling session
   */
  private async finalizeCrawling(): Promise<void> {
    if (this.finalized)
      return;
    this.finalized = true;
    this.isRunning = false;
    this.session.endTime = Date.now();

    if (this.session.status === 'running')
      this.session.status = 'completed';


    // Generate report if enabled
    if (this.config.generateReport) {
      try {
        const reportPath = await this.reporter.generateReport();
        this.session.stats.reportPath = reportPath;
        log('Generated report:', reportPath);
      } catch (error) {
        log('Error generating report:', error);
        this.reporter.addError(this.config.startUrl, `Report generation failed: ${String(error)}`);
        this.session.stats.errorsEncountered++;
        this.session.status = 'error';
        this.session.finishReason = `Report generation failed: ${String(error)}`;
      }
    }

    log('Crawling session finalized:', this.session);
  }

  /**
   * Generate a unique session ID
   */
  private generateSessionId(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `crawl_${timestamp}_${random}`;
  }

  /**
   * Sleep for specified milliseconds
   */
  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get current session status
   */
  getSession(): CrawlSession {
    return { ...this.session, stats: { ...this.session.stats } };
  }

  /**
   * Get crawling statistics
   */
  getStats() {
    return {
      session: this.session,
      planner: this.planner.getStats(),
      guardrails: this.guardrails.getStats(),
      memory: {
        enabled: this.memory.enabled,
        config: this.memory.getConfig(),
      }
    };
  }

  private normalizeUrl(href: string, baseUrl: string): string {
    try {
      const url = new URL(href, baseUrl);
      url.hash = '';
      return url.href;
    } catch {
      return href;
    }
  }

  private async recordObservation(observation: PlannerObservation): Promise<void> {
    const stateHash = MemoryManager.stateHash(observation.domSnapshot);
    if (this.recordedStates.get(observation.url) === stateHash)
      return;

    let screenshot: Buffer | undefined;
    if (this.config.takeScreenshots) {
      screenshot = await this.context.currentTabOrDie().page.screenshot({
        type: 'png',
        fullPage: false,
      });
    }

    let screenshotPath: string | undefined;
    if (this.memory.enabled) {
      await this.memory.storeState(
          observation.url,
          observation.title,
          observation.domSnapshot,
          screenshot,
          observation.links.map(link => link.href)
      );
      if (screenshot)
        screenshotPath = path.join(process.cwd(), '.darbot', 'screenshots', `${stateHash}.png`);
    } else if (screenshot) {
      const screenshotDir = path.join(process.cwd(), '.darbot', 'screenshots');
      await fs.promises.mkdir(screenshotDir, { recursive: true });
      screenshotPath = path.join(screenshotDir, `${stateHash}.png`);
      await fs.promises.writeFile(screenshotPath, screenshot);
    }

    const stats = this.planner.getStats();
    this.reporter.addState({
      url: observation.url,
      title: observation.title,
      stateHash,
      timestamp: Date.now(),
      ...(screenshotPath !== undefined && { screenshot: screenshotPath }),
      links: observation.links.map(link => link.href),
      visited: true,
      depth: this.planner.getDepth(observation.url) ?? stats.currentDepth,
    });
    this.recordedStates.set(observation.url, stateHash);
    this.session.stats.pagesVisited = this.recordedStates.size;
  }
}
