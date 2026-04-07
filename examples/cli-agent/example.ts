// ============================================================================
// CLI Agent Example
// A simple agent that executes commands via shell
// ============================================================================

import { CliAgent } from './CliAgent';
import { SessionRunner } from '../../src/core/SessionRunner';
import { StateManager } from '../../src/core/StateManager';
import { GitManager } from '../../src/core/GitManager';
import { HarnessConfig } from '../../src/core/types';
import { InitializerAgent } from '../../src/agents/InitializerAgent';
import * as path from 'path';
import * as fs from 'fs/promises';

async function main() {
  // Define the project we're working on
  const projectPath = path.join(__dirname, '../todo-app');
  const config: HarnessConfig = {
    projectPath,
    projectName: 'todo-app',
    featureListPath: 'feature_list.json',
    progressLogPath: 'claude-progress.txt',
    initScriptPath: 'init.sh',
    autoCommit: true,
    commitPrefix: 'agent:',
    agentType: 'cli',
    agentConfig: {},
    testingStrategy: 'none',
    testingConfig: {},
    maxRetries: 3,
    sessionTimeout: 300000,
  };

  // Ensure project directory exists
  await fs.mkdir(projectPath, { recursive: true });

  // Initialize managers
  const stateManager = new StateManager(config);
  const gitManager = new GitManager(projectPath, config.commitPrefix);

  // Check if project is already initialized
  const isInitialized = await stateManager.isInitialized();

  if (!isInitialized) {
    console.log('Project not initialized. Running initialization...');

    // Create the CLI agent with a command handler
    const agent = new CliAgent(async (cmd) => {
      console.log(`[CliAgent] Executing: ${cmd}`);
      return `[OK] Executed: ${cmd}`;
    });

    // Run initialization
    const runner = new SessionRunner(config, stateManager, gitManager, agent);
    const initResult = await runner.runInitialization();

    if (initResult.success) {
      console.log('Initialization successful!');
      console.log('Project is ready for development.');
    } else {
      console.error('Initialization failed:', initResult.message);
      process.exit(1);
    }
  } else {
    console.log('Project already initialized. Running coding session...');

    // Create the CLI agent
    const agent = new CliAgent(async (cmd) => {
      console.log(`[CliAgent] Executing: ${cmd}`);
      return `[OK] Executed: ${cmd}`;
    });

    // Get up to speed
    const runner = new SessionRunner(config, stateManager, gitManager, agent);
    const context = await runner.getUpToSpeed();

    console.log(`\nProject Status:`);
    console.log(`  Pending features: ${context.pendingFeatures.length}`);
    console.log(`  Completed features: ${context.completedFeatures.length}`);
    console.log(`  Recent commits: ${context.recentCommits.length}`);

    if (context.pendingFeatures.length > 0) {
      console.log(`\nNext feature: ${context.pendingFeatures[0].id} - ${context.pendingFeatures[0].description}`);

      const sessionResult = await runner.runCodingSession();

      if (sessionResult.success) {
        console.log(`\nSession completed: ${sessionResult.message}`);
      } else {
        console.error(`\nSession failed: ${sessionResult.message}`);
      }
    } else {
      console.log('\nAll features completed!');
    }
  }
}

main().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});
