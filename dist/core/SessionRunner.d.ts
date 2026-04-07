import { HarnessConfig, Session, SessionContext, SessionResult, AgentProtocol, TestingStrategy, Feature } from './types';
import { StateManager } from './StateManager';
import { GitManager } from './GitManager';
export declare class SessionRunner {
    private config;
    private stateManager;
    private gitManager;
    private agent;
    private testingStrategy?;
    constructor(config: HarnessConfig, stateManager: StateManager, gitManager: GitManager, agent: AgentProtocol, testingStrategy?: TestingStrategy);
    run(): Promise<SessionResult>;
    runInitialization(): Promise<SessionResult>;
    runCodingSession(featureId?: string): Promise<SessionResult>;
    /**
     * Implements the "getting up to speed" steps from the article:
     * 1. Run pwd to see directory
     * 2. Read git logs
     * 3. Read progress file
     * 4. Read feature list
     */
    getUpToSpeed(): Promise<SessionContext>;
    ensureCleanState(): Promise<boolean>;
    commitSession(session: Session, message: string): Promise<string>;
    private createSession;
    private createAgentContext;
    private generateSessionId;
    private failSession;
    selectNextFeature(): Promise<Feature | undefined>;
    selectFeatureByPriority(priority: number): Promise<Feature | undefined>;
    selectFeatureByCategory(category: import('./types').FeatureCategory): Promise<Feature[]>;
}
//# sourceMappingURL=SessionRunner.d.ts.map