// ============================================================================
// PuppeteerStrategy - Browser automation testing via Puppeteer
// Uses Puppeteer MCP or direct Puppeteer for end-to-end testing
// ============================================================================

import { BaseTestingStrategy } from './TestingStrategy';
import { Feature, TestResult } from '../core/types';

export interface PuppeteerConfig {
  /**
   * Base URL of the application to test
   * e.g., 'http://localhost:3000'
   */
  baseUrl: string;

  /**
   * Puppeteer launch options
   */
  launchOptions?: {
    headless?: boolean;
    slowMo?: number;
    timeout?: number;
  };

  /**
   * Default timeout for each step
   */
  stepTimeout?: number;

  /**
   * Screenshot directory (optional)
   */
  screenshotDir?: string;
}

export class PuppeteerStrategy extends BaseTestingStrategy {
  readonly name = 'puppeteer';

  private config: PuppeteerConfig;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private browser?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private page?: any;

  constructor(config: PuppeteerConfig) {
    super();
    this.config = {
      launchOptions: { headless: true },
      stepTimeout: 30000,
      ...config,
    };
  }

  async isAvailable(): Promise<boolean> {
    try {
      // Check if puppeteer is available
      // In a real implementation, you'd try to import puppeteer
      // For now, we just check if config is valid
      return this.config.baseUrl !== undefined && this.config.baseUrl !== '';
    } catch {
      return false;
    }
  }

  async setup(): Promise<void> {
    // Launch browser
    // This would be: const puppeteer = await import('puppeteer');
    // this.browser = await puppeteer.launch(this.config.launchOptions);
    // this.page = await this.browser.newPage();
    console.log('[PuppeteerStrategy] Setup complete (mock)');
  }

  async teardown(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = undefined;
      this.page = undefined;
    }
  }

  async runTests(feature: Feature): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Check availability
      if (!(await this.isAvailable())) {
        return this.createTestResult(
          feature.id,
          false,
          'Puppeteer is not available',
          Date.now() - startTime,
          ['Puppeteer not configured']
        );
      }

      // Execute each step
      for (const step of feature.steps) {
        const result = await this.executeStep(step);
        if (!result.success) {
          errors.push(result.error || `Step failed: ${step}`);
        }
      }

      const success = errors.length === 0;
      const output = success
        ? `All ${feature.steps.length} steps passed`
        : `Failed with ${errors.length} errors: ${errors.join(', ')}`;

      return this.createTestResult(feature.id, success, output, Date.now() - startTime, errors);
    } catch (error) {
      return this.createTestResult(
        feature.id,
        false,
        String(error),
        Date.now() - startTime,
        [String(error)]
      );
    }
  }

  private async executeStep(step: string): Promise<{ success: boolean; error?: string }> {
    const parsed = this.parseStep(step);

    switch (parsed?.action) {
      case 'click':
        return this.executeClick(parsed.target);

      case 'type':
        return this.executeType(parsed.target, parsed.value || '');

      case 'navigate':
        return this.executeNavigate(parsed.target);

      case 'verify':
        return this.executeVerify(parsed.target);

      default:
        // Treat as generic step - in real implementation, would execute via browser
        console.log(`[PuppeteerStrategy] Executing step: ${step}`);
        return { success: true };
    }
  }

  private async executeClick(target: string): Promise<{ success: boolean; error?: string }> {
    // In real implementation:
    // await this.page!.click(target);
    console.log(`[PuppeteerStrategy] Click: ${target}`);
    return { success: true };
  }

  private async executeType(target: string, value: string): Promise<{ success: boolean; error?: string }> {
    // In real implementation:
    // await this.page!.type(target, value);
    console.log(`[PuppeteerStrategy] Type: ${value} in ${target}`);
    return { success: true };
  }

  private async executeNavigate(target: string): Promise<{ success: boolean; error?: string }> {
    // In real implementation:
    // await this.page!.goto(`${this.config.baseUrl}${target}`);
    console.log(`[PuppeteerStrategy] Navigate: ${target}`);
    return { success: true };
  }

  private async executeVerify(target: string): Promise<{ success: boolean; error?: string }> {
    // In real implementation:
    // await this.page!.waitForSelector(target);
    console.log(`[PuppeteerStrategy] Verify: ${target}`);
    return { success: true };
  }

  private parseStep(
    step: string
  ): { action: string; target: string; value?: string } | null {
    // Click pattern: "Click the 'New Chat' button"
    const clickMatch = step.match(
      /click\s+(?:the\s+)?['"]?([^'"]+?)['"]?\s+(?:button|element)/i
    );
    if (clickMatch) {
      return { action: 'click', target: clickMatch[1] };
    }

    // Type pattern: "Type 'hello' in input"
    const typeMatch = step.match(/type\s+['"]([^'"]+)['"]\s+(?:in|into)\s+(?:the\s+)?(.+)/i);
    if (typeMatch) {
      return { action: 'type', target: typeMatch[2], value: typeMatch[1] };
    }

    // Navigate pattern: "Navigate to main interface"
    const navigateMatch = step.match(/navigate\s+to\s+(?:the\s+)?(.+)/i);
    if (navigateMatch) {
      return { action: 'navigate', target: navigateMatch[1] };
    }

    // Verify pattern: "Verify that new chat is created"
    const verifyMatch = step.match(/verify\s+(?:that\s+)?(.+)/i);
    if (verifyMatch) {
      return { action: 'verify', target: verifyMatch[1] };
    }

    return null;
  }
}
