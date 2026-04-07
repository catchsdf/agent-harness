// ============================================================================
// CLIStrategy - Command-line testing via shell commands
// Executes tests via CLI tools like npm test, pytest, etc.
// ============================================================================

import { BaseTestingStrategy } from './TestingStrategy';
import { Feature, TestResult } from '../core/types';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface CLIConfig {
  /**
   * Command to run tests
   * e.g., 'npm test', 'pytest', 'cargo test'
   */
  testCommand: string;

  /**
   * Working directory for test execution
   */
  workingDirectory?: string;

  /**
   * Additional environment variables
   */
  env?: Record<string, string>;

  /**
   * Timeout for test execution (ms)
   */
  timeout?: number;

  /**
   * Parse output for test results
   */
  outputParser?: (stdout: string, stderr: string) => { success: boolean; errors?: string[] };
}

export class CLIStrategy extends BaseTestingStrategy {
  readonly name = 'cli';

  private config: Required<CLIConfig>;

  constructor(config: CLIConfig) {
    super();
    this.config = {
      testCommand: config.testCommand,
      workingDirectory: config.workingDirectory || process.cwd(),
      env: config.env || {},
      timeout: config.timeout || 60000,
      outputParser: config.outputParser || this.defaultOutputParser,
    };
  }

  async isAvailable(): Promise<boolean> {
    try {
      // Check if we can run a simple command
      await execAsync('echo "test"', {
        cwd: this.config.workingDirectory,
        timeout: 5000,
      });
      return true;
    } catch {
      return false;
    }
  }

  async runTests(feature: Feature): Promise<TestResult> {
    const startTime = Date.now();

    try {
      const { stdout, stderr } = await execAsync(this.config.testCommand, {
        cwd: this.config.workingDirectory,
        env: { ...process.env, ...this.config.env },
        timeout: this.config.timeout,
      });

      const fullOutput = stdout + (stderr ? '\n' + stderr : '');
      const { success, errors } = this.config.outputParser(stdout, stderr);

      return this.createTestResult(
        feature.id,
        success,
        fullOutput,
        Date.now() - startTime,
        errors
      );
    } catch (error: any) {
      const stdout = error.stdout || '';
      const stderr = error.stderr || '';
      const { success, errors } = this.config.outputParser(stdout, stderr);

      return this.createTestResult(
        feature.id,
        success,
        stdout + '\n' + stderr + '\n' + String(error.message),
        Date.now() - startTime,
        errors || [String(error.message)]
      );
    }
  }

  private defaultOutputParser(
    stdout: string,
    stderr: string
  ): { success: boolean; errors?: string[] } {
    const output = stdout + stderr;
    const errors: string[] = [];

    // Common failure indicators
    const failurePatterns = [
      /FAIL/i,
      /ERROR/i,
      /FAILED/i,
      /✕/,
      /✗/,
      /AssertionError/i,
      /exception/i,
    ];

    for (const pattern of failurePatterns) {
      if (pattern.test(output)) {
        errors.push(`Match found for pattern: ${pattern}`);
      }
    }

    // Common success indicators
    const successPatterns = [/PASS/i, /OK/i, /✓/, /success/i, /all\s+\d+\s+passed/i];

    const hasSuccess = successPatterns.some((pattern) => pattern.test(output));

    return {
      success: hasSuccess && errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }
}
