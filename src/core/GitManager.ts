// ============================================================================
// GitManager - Git operations wrapper for Agent Harness
// Provides commit, revert, and history operations for session management
// ============================================================================

import simpleGit, { SimpleGit, StatusResult } from 'simple-git';
import * as fs from 'fs/promises';
import * as path from 'path';
import { CommitInfo } from './types';

export class GitManager {
  private git: SimpleGit;
  private projectPath: string;
  private commitPrefix: string;

  constructor(projectPath: string, commitPrefix: string = 'agent:') {
    this.projectPath = projectPath;
    this.commitPrefix = commitPrefix;
    this.git = simpleGit(projectPath);
  }

  // --------------------------------------------------------------------------
  // Repository Initialization
  // --------------------------------------------------------------------------

  async isRepository(): Promise<boolean> {
    try {
      await this.git.status();
      return true;
    } catch {
      return false;
    }
  }

  async init(): Promise<void> {
    await this.git.init();
  }

  // --------------------------------------------------------------------------
  // Status Operations
  // --------------------------------------------------------------------------

  async isClean(): Promise<boolean> {
    const status = await this.git.status();
    return status.files.length === 0;
  }

  async getStatus(): Promise<StatusResult> {
    return this.git.status();
  }

  // --------------------------------------------------------------------------
  // Commit Operations
  // --------------------------------------------------------------------------

  /**
   * Create a commit with the given message
   * @returns The commit SHA
   */
  async commit(message: string, files?: string[]): Promise<string> {
    const commitMessage = `${this.commitPrefix}${message}`;

    if (files && files.length > 0) {
      await this.git.add(files);
    } else {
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
  async initialCommit(message: string = 'Initial commit'): Promise<string> {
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

  async getRecentCommits(count: number = 20): Promise<CommitInfo[]> {
    const log = await this.git.log({ maxCount: count });

    return (log.all || []).map((entry) => ({
      sha: entry.hash,
      message: entry.message,
      author: entry.author_name,
      date: entry.date,
    }));
  }

  async getSessionCommits(sessionMarker: string): Promise<CommitInfo[]> {
    const allCommits = await this.git.log({ maxCount: 100 });
    const sessionCommits: CommitInfo[] = [];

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

  async getCurrentBranch(): Promise<string> {
    const status = await this.git.status();
    return status.current || 'main';
  }

  async createBranch(name: string): Promise<void> {
    await this.git.branchLocal();
    await this.git.checkoutLocalBranch(name);
  }

  async checkout(branch: string): Promise<void> {
    await this.git.checkout(branch);
  }

  async getBranches(): Promise<string[]> {
    const branches = await this.git.branchLocal();
    return branches.all;
  }

  // --------------------------------------------------------------------------
  // Diff Operations
  // --------------------------------------------------------------------------

  async getDiff(files?: string[]): Promise<string> {
    if (files && files.length > 0) {
      return this.git.diff(files);
    }
    return this.git.diff();
  }

  async getFileDiff(filePath: string): Promise<string> {
    return this.git.diff([filePath]);
  }

  async getStagedDiff(): Promise<string> {
    return this.git.diff(['--cached']);
  }

  // --------------------------------------------------------------------------
  // Recovery Operations
  // --------------------------------------------------------------------------

  async revertToCommit(sha: string): Promise<void> {
    await this.git.checkout([sha, '--', '.']);
    await this.git.commit({
      message: `${this.commitPrefix}Reverted to ${sha.slice(0, 7)}`,
      '--no-verify': null,
    } as any);
  }

  async revertFile(filePath: string, sha?: string): Promise<void> {
    if (sha) {
      await this.git.checkout([sha, '--', filePath]);
    } else {
      // Revert to HEAD
      await this.git.checkout(['HEAD', '--', filePath]);
    }
  }

  async discardChanges(): Promise<void> {
    await this.git.checkout(['--', '.']);
  }

  // --------------------------------------------------------------------------
  // Stash Operations
  // --------------------------------------------------------------------------

  async stash(message?: string): Promise<string> {
    const result = await this.git.stash(['push', message ? `-m ${message}` : '']);
    return result;
  }

  async stashPop(): Promise<void> {
    await this.git.stash(['pop']);
  }

  // --------------------------------------------------------------------------
  // Remote Operations
  // --------------------------------------------------------------------------

  async push(remote?: string, branch?: string): Promise<void> {
    const args = remote ? [remote] : [];
    if (branch) {
      args.push(branch);
    }
    await this.git.push(args);
  }

  async pull(remote?: string, branch?: string): Promise<void> {
    const args = remote ? [remote] : [];
    if (branch) {
      args.push(branch);
    }
    await this.git.pull(args);
  }

  // --------------------------------------------------------------------------
  // Utility Methods
  // --------------------------------------------------------------------------

  getProjectPath(): string {
    return this.projectPath;
  }

  async log(message: string): Promise<void> {
    const logPath = path.join(this.projectPath, '.agent-harness.log');
    const timestamp = new Date().toISOString();
    await fs.appendFile(logPath, `[${timestamp}] ${message}\n`);
  }
}
