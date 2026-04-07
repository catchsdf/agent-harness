import { StatusResult } from 'simple-git';
import { CommitInfo } from './types';
export declare class GitManager {
    private git;
    private projectPath;
    private commitPrefix;
    constructor(projectPath: string, commitPrefix?: string);
    isRepository(): Promise<boolean>;
    init(): Promise<void>;
    isClean(): Promise<boolean>;
    getStatus(): Promise<StatusResult>;
    /**
     * Create a commit with the given message
     * @returns The commit SHA
     */
    commit(message: string, files?: string[]): Promise<string>;
    /**
     * Create an initial commit with all files
     */
    initialCommit(message?: string): Promise<string>;
    getRecentCommits(count?: number): Promise<CommitInfo[]>;
    getSessionCommits(sessionMarker: string): Promise<CommitInfo[]>;
    getCurrentBranch(): Promise<string>;
    createBranch(name: string): Promise<void>;
    checkout(branch: string): Promise<void>;
    getBranches(): Promise<string[]>;
    getDiff(files?: string[]): Promise<string>;
    getFileDiff(filePath: string): Promise<string>;
    getStagedDiff(): Promise<string>;
    revertToCommit(sha: string): Promise<void>;
    revertFile(filePath: string, sha?: string): Promise<void>;
    discardChanges(): Promise<void>;
    stash(message?: string): Promise<string>;
    stashPop(): Promise<void>;
    push(remote?: string, branch?: string): Promise<void>;
    pull(remote?: string, branch?: string): Promise<void>;
    getProjectPath(): string;
    log(message: string): Promise<void>;
}
//# sourceMappingURL=GitManager.d.ts.map