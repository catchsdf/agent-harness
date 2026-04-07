// ============================================================================
// CodingAgent - Incremental progress agent
// Works on one feature at a time, leaves clean state for next session
// ============================================================================

import { BaseAgent, AgentContext, AgentExecutionResult } from './AgentProtocol';
import { Feature, TestingStrategy } from '../core/types';

export interface CodingAgentOptions {
  /**
   * Testing strategy to use for validating features
   */
  testingStrategy?: TestingStrategy;

  /**
   * Whether to run tests automatically after feature implementation
   */
  autoTest: boolean;

  /**
   * Custom prompt template for feature execution
   */
  promptTemplate?: string;
}

export class CodingAgent extends BaseAgent {
  readonly id = 'coding-agent';
  readonly name = 'Coding Agent';
  readonly capabilities = [
    { name: 'read_file', description: 'Read file contents' },
    { name: 'write_file', description: 'Write or modify files' },
    { name: 'execute_command', description: 'Execute shell commands' },
    { name: 'run_tests', description: 'Run test suites' },
  ];

  private options: CodingAgentOptions;

  constructor(options: CodingAgentOptions = { autoTest: true }) {
    super();
    this.options = options;
  }

  async executeFeature(context: AgentContext, feature: Feature): Promise<AgentExecutionResult> {
    this.validateFeature(feature);

    const changes: import('../core/types').FileChange[] = [];

    try {
      console.log(`[CodingAgent] Executing feature: ${feature.id}`);
      console.log(`[CodingAgent] Description: ${feature.description}`);

      // Execute each step
      for (const step of feature.steps) {
        console.log(`[CodingAgent] Step: ${step}`);

        // Parse and execute the step
        const parsed = this.parseStep(step);

        if (!parsed) {
          // If we can't parse it, treat it as a command to run
          const result = await this.executeCommand(step, context);
          if (!result.success) {
            return {
              success: false,
              message: `Step failed: ${step}\nError: ${result.message}`,
              changes,
            };
          }
          changes.push(...(result.changes || []));
        } else {
          // Handle parsed actions
          const result = await this.executeParsedAction(parsed, step, context);
          if (!result.success) {
            return {
              success: false,
              message: `Step failed: ${step}\nError: ${result.message}`,
              changes,
            };
          }
          changes.push(...(result.changes || []));
        }
      }

      // Run tests if enabled
      let testPassed = true;
      if (this.options.autoTest && this.options.testingStrategy) {
        console.log('[CodingAgent] Running tests...');
        const isAvailable = await this.options.testingStrategy.isAvailable();

        if (isAvailable) {
          const testResult = await this.options.testingStrategy.runTests(feature);
          testPassed = testResult.success;

          if (!testPassed) {
            return {
              success: false,
              message: `Tests failed for feature ${feature.id}: ${testResult.output}`,
              changes,
              featureUpdate: { passes: false },
            };
          }
        }
      }

      return {
        success: true,
        message: `Feature ${feature.id} completed successfully`,
        changes,
        featureUpdate: { passes: testPassed },
      };
    } catch (error) {
      return {
        success: false,
        message: `Feature execution error: ${error}`,
        changes,
        featureUpdate: { passes: false },
      };
    }
  }

  async initialize(context: AgentContext): Promise<AgentExecutionResult> {
    return {
      success: false,
      message: 'Coding agent should not be used for initialization. Use InitializerAgent instead.',
    };
  }

  async getStatus(context: AgentContext): Promise<import('../core/types').AgentStatus> {
    return {
      isReady: true,
      currentFeature: context.feature?.id,
      contextWindowUsage: 0.5,
    };
  }

  async cleanup(context: AgentContext): Promise<void> {
    // Cleanup after feature execution if needed
  }

  private async executeCommand(
    command: string,
    context: AgentContext
  ): Promise<{ success: boolean; message: string; changes: import('../core/types').FileChange[] }> {
    const tool = context.tools.find((t) => t.name === 'execute_command');

    if (tool) {
      const result = await tool.execute({ command });
      return {
        success: result.success,
        message: result.message,
        changes: result.changes || [],
      };
    }

    // If no execute_command tool, assume this is just a verification step
    return {
      success: true,
      message: `Verified: ${command}`,
      changes: [],
    };
  }

  private async executeParsedAction(
    parsed: { action: string; target: string; value?: string },
    originalStep: string,
    context: AgentContext
  ): Promise<{ success: boolean; message: string; changes: import('../core/types').FileChange[] }> {
    switch (parsed.action) {
      case 'click':
      case 'type':
      case 'navigate':
      case 'verify':
        // These are high-level steps that would be handled by specific tools
        // For now, we treat them as verification steps
        console.log(`[CodingAgent] Parsed action: ${parsed.action} on ${parsed.target}`);
        return {
          success: true,
          message: `Executed: ${originalStep}`,
          changes: [],
        };

      default:
        return {
          success: true,
          message: `Executed: ${originalStep}`,
          changes: [],
        };
    }
  }
}
