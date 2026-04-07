// Main exports for agent-harness

// Core
export * from './core/types';
export { StateManager } from './core/StateManager';
export { GitManager } from './core/GitManager';
export { SessionRunner } from './core/SessionRunner';

// Agents
export { BaseAgent } from './agents/AgentProtocol';
export type { AgentContext, AgentExecutionResult, AgentStatus } from './agents/AgentProtocol';
export { InitializerAgent } from './agents/InitializerAgent';
export { CodingAgent } from './agents/CodingAgent';

// Testing
export { BaseTestingStrategy } from './testing/TestingStrategy';
export type { TestResult, Feature } from './testing/TestingStrategy';
export { PuppeteerStrategy } from './testing/PuppeteerStrategy';
export type { PuppeteerConfig } from './testing/PuppeteerStrategy';
export { CLIStrategy } from './testing/CLIStrategy';
export type { CLIConfig } from './testing/CLIStrategy';
