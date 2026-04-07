// ============================================================================
// CliAgent - Simple CLI-based Agent implementation
// Executes commands via shell and returns results
// ============================================================================

import { BaseAgent, AgentContext } from '../../src/agents/AgentProtocol';
import { AgentExecutionResult, AgentStatus, Feature, AgentTool } from '../../src/core/types';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export type CommandHandler = (cmd: string) => Promise<string>;

export class CliAgent extends BaseAgent {
  readonly id = 'cli-agent';
  readonly name: string;
  readonly capabilities = [
    { name: 'execute_command', description: 'Execute a shell command' },
    { name: 'read_file', description: 'Read file contents' },
    { name: 'write_file', description: 'Write file contents' },
  ];

  private commandHandler: CommandHandler;
  private tools: AgentTool[];

  constructor(commandHandler: CommandHandler, name: string = 'CLI Agent') {
    super();
    this.commandHandler = commandHandler;
    this.name = name;

    // Create standard tools
    this.tools = [
      {
        name: 'execute_command',
        description: 'Execute a shell command',
        execute: async (params: unknown) => {
          const { command } = params as { command: string };
          return this.executeCommand(command);
        },
      },
      {
        name: 'read_file',
        description: 'Read file contents',
        execute: async (params: unknown) => {
          const { path: filePath } = params as { path: string };
          return this.readFile(filePath);
        },
      },
      {
        name: 'write_file',
        description: 'Write file contents',
        execute: async (params: unknown) => {
          const { path: filePath, content } = params as { path: string; content: string };
          return this.writeFile(filePath, content);
        },
      },
    ];
  }

  async initialize(context: AgentContext): Promise<AgentExecutionResult> {
    // Run pwd to verify working directory
    const pwdResult = await this.commandHandler('pwd');

    return {
      success: true,
      message: `Initialized in: ${pwdResult}`,
    };
  }

  async executeFeature(context: AgentContext, feature: Feature): Promise<AgentExecutionResult> {
    this.validateFeature(feature);

    const changes: import('../../src/core/types').FileChange[] = [];

    for (const step of feature.steps) {
      console.log(`[CliAgent] Executing step: ${step}`);

      try {
        const output = await this.commandHandler(step);

        if (output.includes('ERROR') || output.includes('FAILED')) {
          return {
            success: false,
            message: `Step failed: ${step}\nOutput: ${output}`,
            changes,
          };
        }

        // Track changes if any files were modified
        // This is simplified - real implementation would track actual changes
      } catch (error) {
        return {
          success: false,
          message: `Step error: ${step}\nError: ${error}`,
          changes,
        };
      }
    }

    return {
      success: true,
      message: `Feature ${feature.id} completed`,
      changes,
      featureUpdate: { passes: true },
    };
  }

  async getStatus(context: AgentContext): Promise<AgentStatus> {
    return {
      isReady: true,
      currentFeature: context.feature?.id,
      contextWindowUsage: 0.3,
    };
  }

  async cleanup(context: AgentContext): Promise<void> {
    // Nothing to cleanup for CLI agent
  }

  private async executeCommand(command: string): Promise<AgentExecutionResult> {
    try {
      const output = await this.commandHandler(command);
      return {
        success: true,
        message: output,
      };
    } catch (error) {
      return {
        success: false,
        message: String(error),
      };
    }
  }

  private async readFile(filePath: string): Promise<AgentExecutionResult> {
    try {
      const fs = await import('fs/promises');
      const content = await fs.readFile(filePath, 'utf-8');
      return {
        success: true,
        message: content,
      };
    } catch (error) {
      return {
        success: false,
        message: String(error),
      };
    }
  }

  private async writeFile(filePath: string, content: string): Promise<AgentExecutionResult> {
    try {
      const fs = await import('fs/promises');
      await fs.writeFile(filePath, content, 'utf-8');
      return {
        success: true,
        message: `Written to ${filePath}`,
      };
    } catch (error) {
      return {
        success: false,
        message: String(error),
      };
    }
  }
}
