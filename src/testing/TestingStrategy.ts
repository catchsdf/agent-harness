// ============================================================================
// TestingStrategy - Interface for testing implementations
// Pluggable testing backend for feature validation
// ============================================================================

import { TestingStrategy, TestResult, Feature } from '../core/types';

export type { TestingStrategy };
export { TestResult, Feature };

/**
 * Base class for TestingStrategy implementations
 */
export abstract class BaseTestingStrategy implements TestingStrategy {
  abstract readonly name: string;

  abstract runTests(feature: Feature): Promise<TestResult>;
  abstract isAvailable(): Promise<boolean>;

  protected createTestResult(
    featureId: string,
    success: boolean,
    output: string,
    duration: number,
    errors?: string[]
  ): TestResult {
    return {
      success,
      featureId,
      output,
      duration,
      errors,
    };
  }

  protected parseStepToTestCommand(step: string): string | null {
    // Simple parser for common test patterns
    // Subclasses can override with more specific logic

    const verifyMatch = step.match(/verify\s+(?:that\s+)?(.+)/i);
    if (verifyMatch) {
      return `test:verify:${verifyMatch[1]}`;
    }

    const checkMatch = step.match(/check\s+(?:that\s+)?(.+)/i);
    if (checkMatch) {
      return `test:check:${checkMatch[1]}`;
    }

    return null;
  }
}
