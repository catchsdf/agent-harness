"use strict";
// ============================================================================
// GitManager - Git operations wrapper for Agent Harness
// Provides commit, revert, and history operations for session management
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GitManager = void 0;
const simple_git_1 = __importDefault(require("simple-git"));
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
class GitManager {
    git;
    projectPath;
    commitPrefix;
    constructor(projectPath, commitPrefix = 'agent:') {
        this.projectPath = projectPath;
        this.commitPrefix = commitPrefix;
        this.git = (0, simple_git_1.default)(projectPath);
    }
    // --------------------------------------------------------------------------
    // Repository Initialization
    // --------------------------------------------------------------------------
    async isRepository() {
        try {
            await this.git.status();
            return true;
        }
        catch {
            return false;
        }
    }
    async init() {
        await this.git.init();
    }
    // --------------------------------------------------------------------------
    // Status Operations
    // --------------------------------------------------------------------------
    async isClean() {
        const status = await this.git.status();
        return status.files.length === 0;
    }
    async getStatus() {
        return this.git.status();
    }
    // --------------------------------------------------------------------------
    // Commit Operations
    // --------------------------------------------------------------------------
    /**
     * Create a commit with the given message
     * @returns The commit SHA
     */
    async commit(message, files) {
        const commitMessage = `${this.commitPrefix}${message}`;
        if (files && files.length > 0) {
            await this.git.add(files);
        }
        else {
            await this.git.add('.');
        }
        const result = await this.git.commit(commitMessage);
        // Return the latest commit SHA
        const log = await this.git.log({ maxCount: 1 });
        return log.latest?.hash || '';
    }
    /**
     * Create an initial commit with all files
     */
    async initialCommit(message = 'Initial commit') {
        const isRepo = await this.isRepository();
        if (!isRepo) {
            await this.init();
        }
        // Add all files
        await this.git.add('.');
        // Check if there's anything to commit
        const status = await this.git.status();
        if (status.files.length === 0) {
            // Create a dummy file to make initial commit possible
            const placeholderPath = path.join(this.projectPath, '.gitkeep');
            await fs.writeFile(placeholderPath, '');
            await this.git.add('.');
        }
        const result = await this.git.commit(`${this.commitPrefix}${message}`);
        const log = await this.git.log({ maxCount: 1 });
        return log.latest?.hash || '';
    }
    async getRecentCommits(count = 20) {
        const log = await this.git.log({ maxCount: count });
        return (log.all || []).map((entry) => ({
            sha: entry.hash,
            message: entry.message,
            author: entry.author_name,
            date: entry.date,
        }));
    }
    async getSessionCommits(sessionMarker) {
        const allCommits = await this.git.log({ maxCount: 100 });
        const sessionCommits = [];
        for (const entry of allCommits.all || []) {
            if (entry.message.includes(sessionMarker)) {
                sessionCommits.push({
                    sha: entry.hash,
                    message: entry.message,
                    author: entry.author_name,
                    date: entry.date,
                });
            }
        }
        return sessionCommits;
    }
    // --------------------------------------------------------------------------
    // Branch Operations
    // --------------------------------------------------------------------------
    async getCurrentBranch() {
        const status = await this.git.status();
        return status.current || 'main';
    }
    async createBranch(name) {
        await this.git.branchLocal();
        await this.git.checkoutLocalBranch(name);
    }
    async checkout(branch) {
        await this.git.checkout(branch);
    }
    async getBranches() {
        const branches = await this.git.branchLocal();
        return branches.all;
    }
    // --------------------------------------------------------------------------
    // Diff Operations
    // --------------------------------------------------------------------------
    async getDiff(files) {
        if (files && files.length > 0) {
            return this.git.diff(files);
        }
        return this.git.diff();
    }
    async getFileDiff(filePath) {
        return this.git.diff([filePath]);
    }
    async getStagedDiff() {
        return this.git.diff(['--cached']);
    }
    // --------------------------------------------------------------------------
    // Recovery Operations
    // --------------------------------------------------------------------------
    async revertToCommit(sha) {
        await this.git.checkout([sha, '--', '.']);
        await this.git.commit({
            message: `${this.commitPrefix}Reverted to ${sha.slice(0, 7)}`,
            '--no-verify': null,
        });
    }
    async revertFile(filePath, sha) {
        if (sha) {
            await this.git.checkout([sha, '--', filePath]);
        }
        else {
            // Revert to HEAD
            await this.git.checkout(['HEAD', '--', filePath]);
        }
    }
    async discardChanges() {
        await this.git.checkout(['--', '.']);
    }
    // --------------------------------------------------------------------------
    // Stash Operations
    // --------------------------------------------------------------------------
    async stash(message) {
        const result = await this.git.stash(['push', message ? `-m ${message}` : '']);
        return result;
    }
    async stashPop() {
        await this.git.stash(['pop']);
    }
    // --------------------------------------------------------------------------
    // Remote Operations
    // --------------------------------------------------------------------------
    async push(remote, branch) {
        const args = remote ? [remote] : [];
        if (branch) {
            args.push(branch);
        }
        await this.git.push(args);
    }
    async pull(remote, branch) {
        const args = remote ? [remote] : [];
        if (branch) {
            args.push(branch);
        }
        await this.git.pull(args);
    }
    // --------------------------------------------------------------------------
    // Utility Methods
    // --------------------------------------------------------------------------
    getProjectPath() {
        return this.projectPath;
    }
    async log(message) {
        const logPath = path.join(this.projectPath, '.agent-harness.log');
        const timestamp = new Date().toISOString();
        await fs.appendFile(logPath, `[${timestamp}] ${message}\n`);
    }
}
exports.GitManager = GitManager;
//# sourceMappingURL=GitManager.js.map