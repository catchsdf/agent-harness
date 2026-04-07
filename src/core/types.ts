// ============================================================================
// Core Types for Agent Harness Framework
// Based on Anthropic's "Effective Harnesses for Long-Running Agents"
// ============================================================================

// ----------------------------------------------------------------------------
// Feature Types
// ----------------------------------------------------------------------------

export type FeatureCategory = 'functional' | 'performance' | 'security' | 'ux';

export interface Feature {
  id: string;
  category: FeatureCategory;
  description: string;
  steps: string[];
  passes: boolean;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface FeatureList {
  version: string;
  projectName: string;
  features: Feature[];
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// Session Types
// ----------------------------------------------------------------------------

export type SessionType = 'init' | 'coding' | 'resume';
export type SessionStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface Session {
  id: string;
  type: SessionType;
  agentId: string;
  startedAt: string;
  completedAt?: string;
  featureId?: string;
  status: SessionStatus;
  commits: string[];
}

export interface CommitInfo {
  sha: string;
  message: string;
  author: string;
  date: string;
}

export interface SessionContext {
  session: Session;
  previousSessions: Session[];
  currentFeature?: Feature;
  pendingFeatures: Feature[];
  completedFeatures: Feature[];
  recentCommits: CommitInfo[];
}

// ----------------------------------------------------------------------------
// Progress Types
// ----------------------------------------------------------------------------

export type ProgressAction = 'started' | 'completed' | 'failed';

export interface ProgressEntry {
  timestamp: string;
  featureId: string;
  action: ProgressAction;
  message: string;
  commitSha?: string;
}

export interface ProgressLog {
  entries: ProgressEntry[];
  totalFeatures: number;
  completedFeatures: number;
  lastUpdated: string;
}

// ----------------------------------------------------------------------------
// Configuration Types
// ----------------------------------------------------------------------------

export interface HarnessConfig {
  projectPath: string;
  projectName: string;
  featureListPath: string;
  progressLogPath: string;
  initScriptPath: string;
  autoCommit: boolean;
  commitPrefix: string;
  agentType: string;
  agentConfig: Record<string, unknown>;
  testingStrategy: string;
  testingConfig: Record<string, unknown>;
  maxRetries: number;
  sessionTimeout: number;
}

export const DEFAULT_CONFIG: Partial<HarnessConfig> = {
  featureListPath: 'feature_list.json',
  progressLogPath: 'claude-progress.txt',
  initScriptPath: 'init.sh',
  autoCommit: true,
  commitPrefix: 'agent:',
  maxRetries: 3,
  sessionTimeout: 300000,
};

// ----------------------------------------------------------------------------
// Agent Protocol Types
// ----------------------------------------------------------------------------

export interface AgentCapability {
  name: string;
  description: string;
  params?: Record<string, unknown>;
}

export interface FileChange {
  path: string;
  operation: 'create' | 'modify' | 'delete';
  diff?: string;
}

export interface AgentExecutionResult {
  success: boolean;
  message: string;
  changes?: FileChange[];
  commits?: string[];
  featureUpdate?: Partial<Feature>;
}

export interface AgentTool {
  name: string;
  description: string;
  execute: (params: unknown) => Promise<AgentExecutionResult>;
}

export interface AgentContext {
  config: HarnessConfig;
  session: Session;
  feature?: Feature;
  tools: AgentTool[];
}

export interface AgentStatus {
  isReady: boolean;
  currentFeature?: string;
  contextWindowUsage: number;
  lastError?: string;
}

export interface AgentProtocol {
  readonly id: string;
  readonly name: string;
  readonly capabilities: AgentCapability[];

  initialize(context: AgentContext): Promise<AgentExecutionResult>;
  executeFeature(context: AgentContext, feature: Feature): Promise<AgentExecutionResult>;
  getStatus(context: AgentContext): Promise<AgentStatus>;
  cleanup(context: AgentContext): Promise<void>;
}

// ----------------------------------------------------------------------------
// Testing Strategy Types
// ----------------------------------------------------------------------------

export interface TestResult {
  success: boolean;
  featureId: string;
  output: string;
  duration: number;
  errors?: string[];
}

export interface TestingStrategy {
  readonly name: string;

  runTests(feature: Feature): Promise<TestResult>;
  isAvailable(): Promise<boolean>;
  setup?(): Promise<void>;
  teardown?(): Promise<void>;
}

// ----------------------------------------------------------------------------
// Session Result Types
// ----------------------------------------------------------------------------

export interface InitializationResult {
  success: boolean;
  message: string;
  featureList?: FeatureList;
  initScript?: string;
  initialCommit?: string;
}

export interface CodingSessionResult {
  success: boolean;
  message: string;
  featureId?: string;
  passes?: boolean;
  commit?: string;
}

export interface SessionResult {
  sessionId: string;
  success: boolean;
  message: string;
  session: Session;
}
