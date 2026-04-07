"use strict";
// ============================================================================
// StateManager - File-based state management for Agent Harness
// Handles feature_list.json and claude-progress.txt operations
// ============================================================================
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.StateManager = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
class StateManager {
    config;
    featureListCache;
    progressLogCache;
    constructor(config) {
        this.config = config;
    }
    // --------------------------------------------------------------------------
    // Feature List Operations
    // --------------------------------------------------------------------------
    async getFeatureList() {
        if (this.featureListCache) {
            return this.featureListCache;
        }
        const filePath = this.resolvePath(this.config.featureListPath);
        try {
            const content = await fs.readFile(filePath, 'utf-8');
            const data = JSON.parse(content);
            this.featureListCache = data;
            return data;
        }
        catch (error) {
            if (error.code === 'ENOENT') {
                throw new Error(`Feature list not found at ${filePath}. Run initialization first.`);
            }
            throw error;
        }
    }
    async getFeature(id) {
        const list = await this.getFeatureList();
        return list.features.find((f) => f.id === id);
    }
    async getIncompleteFeatures() {
        const list = await this.getFeatureList();
        return list.features
            .filter((f) => !f.passes)
            .sort((a, b) => a.priority - b.priority);
    }
    async getCompletedFeatures() {
        const list = await this.getFeatureList();
        return list.features.filter((f) => f.passes);
    }
    async getNextFeature() {
        const incomplete = await this.getIncompleteFeatures();
        return incomplete[0];
    }
    async updateFeature(id, updates) {
        const list = await this.getFeatureList();
        const index = list.features.findIndex((f) => f.id === id);
        if (index === -1) {
            throw new Error(`Feature ${id} not found`);
        }
        // CRITICAL: Only allow updating 'passes' field - this is intentional
        // Agents should never modify tests, only mark them as passing/failing
        const allowedUpdates = {};
        if ('passes' in updates) {
            allowedUpdates.passes = updates.passes;
        }
        list.features[index] = {
            ...list.features[index],
            ...allowedUpdates,
            updatedAt: new Date().toISOString(),
        };
        list.updatedAt = new Date().toISOString();
        await this.writeFeatureList(list);
        return list.features[index];
    }
    async markFeatureComplete(id) {
        await this.updateFeature(id, { passes: true });
    }
    async markFeatureFailed(id) {
        await this.updateFeature(id, { passes: false });
    }
    async addFeature(feature) {
        const list = await this.getFeatureList();
        const newFeature = {
            ...feature,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        list.features.push(newFeature);
        list.updatedAt = new Date().toISOString();
        await this.writeFeatureList(list);
        return newFeature;
    }
    async writeFeatureList(list) {
        const filePath = this.resolvePath(this.config.featureListPath);
        await fs.writeFile(filePath, JSON.stringify(list, null, 2), 'utf-8');
        this.featureListCache = list;
    }
    async createInitialFeatureList(projectName, features) {
        const now = new Date().toISOString();
        const featureList = {
            version: '1.0.0',
            projectName,
            features: features.map((f, index) => ({
                ...f,
                id: `feat-${String(index + 1).padStart(3, '0')}`,
                passes: false,
                createdAt: now,
                updatedAt: now,
            })),
            createdAt: now,
            updatedAt: now,
        };
        await this.writeFeatureList(featureList);
        return featureList;
    }
    // --------------------------------------------------------------------------
    // Progress Log Operations
    // --------------------------------------------------------------------------
    async getProgressLog() {
        if (this.progressLogCache) {
            return this.progressLogCache;
        }
        const filePath = this.resolvePath(this.config.progressLogPath);
        try {
            const content = await fs.readFile(filePath, 'utf-8');
            const entries = this.parseProgressLog(content);
            const completedCount = entries.filter((e) => e.action === 'completed').length;
            this.progressLogCache = {
                entries,
                totalFeatures: (await this.getFeatureList()).features.length,
                completedFeatures: completedCount,
                lastUpdated: entries[entries.length - 1]?.timestamp || new Date().toISOString(),
            };
            return this.progressLogCache;
        }
        catch (error) {
            if (error.code === 'ENOENT') {
                return {
                    entries: [],
                    totalFeatures: 0,
                    completedFeatures: 0,
                    lastUpdated: new Date().toISOString(),
                };
            }
            throw error;
        }
    }
    async addProgressEntry(entry) {
        const filePath = this.resolvePath(this.config.progressLogPath);
        const fullEntry = {
            ...entry,
            timestamp: new Date().toISOString(),
        };
        const line = JSON.stringify(fullEntry) + '\n';
        try {
            await fs.appendFile(filePath, line, 'utf-8');
        }
        catch (error) {
            if (error.code === 'ENOENT') {
                await fs.writeFile(filePath, line, 'utf-8');
            }
            else {
                throw error;
            }
        }
        // Invalidate cache
        this.progressLogCache = undefined;
    }
    async logFeatureStart(featureId, message) {
        await this.addProgressEntry({
            featureId,
            action: 'started',
            message,
        });
    }
    async logFeatureComplete(featureId, message, commitSha) {
        await this.addProgressEntry({
            featureId,
            action: 'completed',
            message,
            commitSha,
        });
    }
    async logFeatureFailed(featureId, message) {
        await this.addProgressEntry({
            featureId,
            action: 'failed',
            message,
        });
    }
    parseProgressLog(content) {
        const lines = content.trim().split('\n');
        const entries = [];
        for (const line of lines) {
            if (line.trim()) {
                try {
                    entries.push(JSON.parse(line));
                }
                catch {
                    // Skip malformed lines
                }
            }
        }
        return entries;
    }
    // --------------------------------------------------------------------------
    // File Operations
    // --------------------------------------------------------------------------
    async readFile(relativePath) {
        const filePath = this.resolvePath(relativePath);
        return fs.readFile(filePath, 'utf-8');
    }
    async writeFile(relativePath, content) {
        const filePath = this.resolvePath(relativePath);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, content, 'utf-8');
    }
    async fileExists(relativePath) {
        try {
            const filePath = this.resolvePath(relativePath);
            await fs.access(filePath);
            return true;
        }
        catch {
            return false;
        }
    }
    // --------------------------------------------------------------------------
    // Initialization Check
    // --------------------------------------------------------------------------
    async isInitialized() {
        return this.fileExists(this.config.featureListPath);
    }
    // --------------------------------------------------------------------------
    // Cache Management
    // --------------------------------------------------------------------------
    invalidateCache() {
        this.featureListCache = undefined;
        this.progressLogCache = undefined;
    }
    // --------------------------------------------------------------------------
    // Helper Methods
    // --------------------------------------------------------------------------
    resolvePath(relativePath) {
        return path.resolve(this.config.projectPath, relativePath);
    }
}
exports.StateManager = StateManager;
//# sourceMappingURL=StateManager.js.map