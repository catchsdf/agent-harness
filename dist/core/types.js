"use strict";
// ============================================================================
// Core Types for Agent Harness Framework
// Based on Anthropic's "Effective Harnesses for Long-Running Agents"
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_CONFIG = void 0;
exports.DEFAULT_CONFIG = {
    featureListPath: 'feature_list.json',
    progressLogPath: 'claude-progress.txt',
    initScriptPath: 'init.sh',
    autoCommit: true,
    commitPrefix: 'agent:',
    maxRetries: 3,
    sessionTimeout: 300000,
};
//# sourceMappingURL=types.js.map