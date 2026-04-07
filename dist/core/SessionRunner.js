"use strict";
// ============================================================================
// SessionRunner - Session orchestration for Agent Harness
// Handles the full session lifecycle including "getting up to speed" steps
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionRunner = void 0;
class SessionRunner {
    config;
    stateManager;
    gitManager;
    agent;
    testingStrategy;
    constructor(config, stateManager, gitManager, agent, testingStrategy) {
        this.config = config;
        this.stateManager = stateManager;
        this.gitManager = gitManager;
        this.agent = agent;
        this.testingStrategy = testingStrategy;
    }
    // --------------------------------------------------------------------------
    // Main Entry Points
    // --------------------------------------------------------------------------
    async run() {
        const isInitialized = await this.stateManager.isInitialized();
        if (!isInitialized) {
            return this.runInitialization();
        }
        else {
            return this.runCodingSession();
        }
    }
    async runInitialization() {
        const session = this.createSession('init');
        try {
            console.log('[SessionRunner] Starting initialization session...');
            // Check git status - must be clean
            if (!(await this.gitManager.isClean())) {
                return this.failSession(session, 'Git working directory is not clean. Please commit or discard changes first.');
            }
            // Run agent initialization
            const agentContext = this.createAgentContext(session);
            const result = await this.agent.initialize(agentContext);
            if (!result.success) {
                return this.failSession(session, `Initialization failed: ${result.message}`);
            }
            // Verify initialization created required files
            const featureListExists = await this.stateManager.isInitialized();
            if (!featureListExists) {
                return this.failSession(session, 'Initialization did not create feature_list.json');
            }
            // Commit initialization if autoCommit is enabled
            let commit;
            if (this.config.autoCommit) {
                commit = await this.gitManager.initialCommit('Initialize project structure');
            }
            session.status = 'completed';
            session.completedAt = new Date().toISOString();
            if (commit) {
                session.commits.push(commit);
            }
            console.log('[SessionRunner] Initialization completed successfully');
            return {
                sessionId: session.id,
                success: true,
                message: 'Initialization completed successfully',
                session,
            };
        }
        catch (error) {
            return this.failSession(session, `Initialization error: ${error}`);
        }
    }
    async runCodingSession(featureId) {
        const session = this.createSession('coding');
        try {
            console.log('[SessionRunner] Starting coding session...');
            // Get up to speed with current project state
            const context = await this.getUpToSpeed();
            // Check git status - must be clean to start
            if (!(await this.gitManager.isClean())) {
                return this.failSession(session, 'Git working directory is not clean. Please commit or discard changes first.');
            }
            // Select feature to work on
            let feature;
            if (featureId) {
                feature = await this.stateManager.getFeature(featureId);
                if (!feature) {
                    return this.failSession(session, `Feature ${featureId} not found`);
                }
                if (feature.passes) {
                    return this.failSession(session, `Feature ${featureId} is already complete`);
                }
            }
            else {
                feature = await this.stateManager.getNextFeature();
            }
            if (!feature) {
                return this.failSession(session, 'No incomplete features found. Add new features to feature_list.json');
            }
            session.featureId = feature.id;
            console.log(`[SessionRunner] Selected feature: ${feature.id} - ${feature.description}`);
            // Log feature start
            await this.stateManager.logFeatureStart(feature.id, `Started working on: ${feature.description}`);
            // Execute feature with agent
            const agentContext = this.createAgentContext(session, feature);
            const result = await this.agent.executeFeature(agentContext, feature);
            if (!result.success) {
                await this.stateManager.logFeatureFailed(feature.id, result.message);
                return this.failSession(session, `Feature execution failed: ${result.message}`);
            }
            // Update feature passes status if agent indicated success
            if (result.featureUpdate?.passes !== undefined) {
                await this.stateManager.updateFeature(feature.id, { passes: result.featureUpdate.passes });
            }
            // Run tests if strategy is available
            if (this.testingStrategy) {
                const isAvailable = await this.testingStrategy.isAvailable();
                if (isAvailable) {
                    console.log('[SessionRunner] Running tests...');
                    const testResult = await this.testingStrategy.runTests(feature);
                    if (!testResult.success) {
                        await this.stateManager.updateFeature(feature.id, { passes: false });
                        await this.stateManager.logFeatureFailed(feature.id, `Tests failed: ${testResult.output}`);
                        return this.failSession(session, `Tests failed: ${testResult.output}`);
                    }
                    // Update passes based on test result
                    await this.stateManager.updateFeature(feature.id, { passes: true });
                }
            }
            // Ensure clean state before committing
            const cleanState = await this.ensureCleanState();
            if (!cleanState) {
                return this.failSession(session, 'Failed to ensure clean state before committing');
            }
            // Commit session progress
            let commit;
            if (this.config.autoCommit) {
                const commitMessage = `Complete ${feature.id}: ${feature.description}`;
                commit = await this.gitManager.commit(commitMessage);
                session.commits.push(commit);
                console.log(`[SessionRunner] Committed: ${commitMessage}`);
            }
            // Log feature completion
            await this.stateManager.logFeatureComplete(feature.id, `Completed: ${feature.description}`, commit);
            session.status = 'completed';
            session.completedAt = new Date().toISOString();
            console.log('[SessionRunner] Coding session completed successfully');
            return {
                sessionId: session.id,
                success: true,
                message: `Feature ${feature.id} completed`,
                session,
            };
        }
        catch (error) {
            return this.failSession(session, `Coding session error: ${error}`);
        }
    }
    // --------------------------------------------------------------------------
    // Get Up to Speed
    // --------------------------------------------------------------------------
    /**
     * Implements the "getting up to speed" steps from the article:
     * 1. Run pwd to see directory
     * 2. Read git logs
     * 3. Read progress file
     * 4. Read feature list
     */
    async getUpToSpeed() {
        console.log('[SessionRunner] Getting up to speed...');
        const session = this.createSession('resume');
        // 1. Get current directory (project path)
        const projectPath = this.gitManager.getProjectPath();
        console.log(`[SessionRunner] Working directory: ${projectPath}`);
        // 2. Read recent git commits
        const recentCommits = await this.gitManager.getRecentCommits(20);
        console.log(`[SessionRunner] Recent commits: ${recentCommits.length}`);
        // 3. Read progress log
        const progressLog = await this.stateManager.getProgressLog();
        console.log(`[SessionRunner] Progress: ${progressLog.completedFeatures}/${progressLog.totalFeatures} features completed`);
        // 4. Read feature list
        const featureList = await this.stateManager.getFeatureList();
        const pendingFeatures = featureList.features.filter((f) => !f.passes);
        const completedFeatures = featureList.features.filter((f) => f.passes);
        // 5. Git status
        const gitStatus = await this.gitManager.getStatus();
        console.log(`[SessionRunner] Pending features: ${pendingFeatures.length}`);
        console.log(`[SessionRunner] Git status: ${gitStatus.files.length} changed files`);
        return {
            session,
            previousSessions: [],
            currentFeature: undefined,
            pendingFeatures,
            completedFeatures,
            recentCommits,
        };
    }
    // --------------------------------------------------------------------------
    // State Management
    // --------------------------------------------------------------------------
    async ensureCleanState() {
        try {
            const isClean = await this.gitManager.isClean();
            if (!isClean) {
                // Try to stage and show what's not clean
                const status = await this.gitManager.getStatus();
                console.warn(`[SessionRunner] Warning: ${status.files.length} uncommitted changes`);
                for (const file of status.files) {
                    console.warn(`  - ${file}`);
                }
                return false;
            }
            return true;
        }
        catch (error) {
            console.error('[SessionRunner] Error checking clean state:', error);
            return false;
        }
    }
    async commitSession(session, message) {
        const fullMessage = `[session:${session.id}] ${message}`;
        return this.gitManager.commit(fullMessage);
    }
    // --------------------------------------------------------------------------
    // Helper Methods
    // --------------------------------------------------------------------------
    createSession(type) {
        return {
            id: this.generateSessionId(),
            type,
            agentId: this.agent.id,
            startedAt: new Date().toISOString(),
            status: 'pending',
            commits: [],
        };
    }
    createAgentContext(session, feature) {
        return {
            config: this.config,
            session,
            feature,
            tools: [],
        };
    }
    generateSessionId() {
        return `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    }
    failSession(session, message) {
        session.status = 'failed';
        session.completedAt = new Date().toISOString();
        console.error(`[SessionRunner] Session failed: ${message}`);
        return {
            sessionId: session.id,
            success: false,
            message,
            session,
        };
    }
    // --------------------------------------------------------------------------
    // Feature Selection (for more advanced use cases)
    // --------------------------------------------------------------------------
    async selectNextFeature() {
        const pendingFeatures = await this.stateManager.getIncompleteFeatures();
        return pendingFeatures[0];
    }
    async selectFeatureByPriority(priority) {
        const pendingFeatures = await this.stateManager.getIncompleteFeatures();
        return pendingFeatures.find((f) => f.priority === priority);
    }
    async selectFeatureByCategory(category) {
        const pendingFeatures = await this.stateManager.getIncompleteFeatures();
        return pendingFeatures.filter((f) => f.category === category);
    }
}
exports.SessionRunner = SessionRunner;
//# sourceMappingURL=SessionRunner.js.map