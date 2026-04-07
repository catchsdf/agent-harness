// ============================================================================
// StateManager - File-based state management for Agent Harness
// Handles feature_list.json and claude-progress.txt operations
// ============================================================================

import * as fs from 'fs/promises';
import * as path from 'path';
import {
  Feature,
  FeatureList,
  ProgressEntry,
  ProgressLog,
  HarnessConfig,
  ProgressAction,
} from './types';

export class StateManager {
  private config: HarnessConfig;
  private featureListCache?: FeatureList;
  private progressLogCache?: ProgressLog;

  constructor(config: HarnessConfig) {
    this.config = config;
  }

  // --------------------------------------------------------------------------
  // Feature List Operations
  // --------------------------------------------------------------------------

  async getFeatureList(): Promise<FeatureList> {
    if (this.featureListCache) {
      return this.featureListCache;
    }

    const filePath = this.resolvePath(this.config.featureListPath);

    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const data = JSON.parse(content) as FeatureList;
      this.featureListCache = data;
      return data;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`Feature list not found at ${filePath}. Run initialization first.`);
      }
      throw error;
    }
  }

  async getFeature(id: string): Promise<Feature | undefined> {
    const list = await this.getFeatureList();
    return list.features.find((f) => f.id === id);
  }

  async getIncompleteFeatures(): Promise<Feature[]> {
    const list = await this.getFeatureList();
    return list.features
      .filter((f) => !f.passes)
      .sort((a, b) => a.priority - b.priority);
  }

  async getCompletedFeatures(): Promise<Feature[]> {
    const list = await this.getFeatureList();
    return list.features.filter((f) => f.passes);
  }

  async getNextFeature(): Promise<Feature | undefined> {
    const incomplete = await this.getIncompleteFeatures();
    return incomplete[0];
  }

  async updateFeature(id: string, updates: Partial<Feature>): Promise<Feature> {
    const list = await this.getFeatureList();
    const index = list.features.findIndex((f) => f.id === id);

    if (index === -1) {
      throw new Error(`Feature ${id} not found`);
    }

    // CRITICAL: Only allow updating 'passes' field - this is intentional
    // Agents should never modify tests, only mark them as passing/failing
    const allowedUpdates: Partial<Feature> = {};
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

  async markFeatureComplete(id: string): Promise<void> {
    await this.updateFeature(id, { passes: true });
  }

  async markFeatureFailed(id: string): Promise<void> {
    await this.updateFeature(id, { passes: false });
  }

  async addFeature(feature: Omit<Feature, 'createdAt' | 'updatedAt'>): Promise<Feature> {
    const list = await this.getFeatureList();

    const newFeature: Feature = {
      ...feature,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    list.features.push(newFeature);
    list.updatedAt = new Date().toISOString();

    await this.writeFeatureList(list);

    return newFeature;
  }

  async writeFeatureList(list: FeatureList): Promise<void> {
    const filePath = this.resolvePath(this.config.featureListPath);
    await fs.writeFile(filePath, JSON.stringify(list, null, 2), 'utf-8');
    this.featureListCache = list;
  }

  async createInitialFeatureList(projectName: string, features: Omit<Feature, 'id' | 'passes' | 'createdAt' | 'updatedAt'>[]): Promise<FeatureList> {
    const now = new Date().toISOString();
    const featureList: FeatureList = {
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

  async getProgressLog(): Promise<ProgressLog> {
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
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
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

  async addProgressEntry(entry: Omit<ProgressEntry, 'timestamp'>): Promise<void> {
    const filePath = this.resolvePath(this.config.progressLogPath);
    const fullEntry: ProgressEntry = {
      ...entry,
      timestamp: new Date().toISOString(),
    };

    const line = JSON.stringify(fullEntry) + '\n';

    try {
      await fs.appendFile(filePath, line, 'utf-8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        await fs.writeFile(filePath, line, 'utf-8');
      } else {
        throw error;
      }
    }

    // Invalidate cache
    this.progressLogCache = undefined;
  }

  async logFeatureStart(featureId: string, message: string): Promise<void> {
    await this.addProgressEntry({
      featureId,
      action: 'started',
      message,
    });
  }

  async logFeatureComplete(featureId: string, message: string, commitSha?: string): Promise<void> {
    await this.addProgressEntry({
      featureId,
      action: 'completed',
      message,
      commitSha,
    });
  }

  async logFeatureFailed(featureId: string, message: string): Promise<void> {
    await this.addProgressEntry({
      featureId,
      action: 'failed',
      message,
    });
  }

  private parseProgressLog(content: string): ProgressEntry[] {
    const lines = content.trim().split('\n');
    const entries: ProgressEntry[] = [];

    for (const line of lines) {
      if (line.trim()) {
        try {
          entries.push(JSON.parse(line));
        } catch {
          // Skip malformed lines
        }
      }
    }

    return entries;
  }

  // --------------------------------------------------------------------------
  // File Operations
  // --------------------------------------------------------------------------

  async readFile(relativePath: string): Promise<string> {
    const filePath = this.resolvePath(relativePath);
    return fs.readFile(filePath, 'utf-8');
  }

  async writeFile(relativePath: string, content: string): Promise<void> {
    const filePath = this.resolvePath(relativePath);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, content, 'utf-8');
  }

  async fileExists(relativePath: string): Promise<boolean> {
    try {
      const filePath = this.resolvePath(relativePath);
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // Initialization Check
  // --------------------------------------------------------------------------

  async isInitialized(): Promise<boolean> {
    return this.fileExists(this.config.featureListPath);
  }

  // --------------------------------------------------------------------------
  // Cache Management
  // --------------------------------------------------------------------------

  invalidateCache(): void {
    this.featureListCache = undefined;
    this.progressLogCache = undefined;
  }

  // --------------------------------------------------------------------------
  // Helper Methods
  // --------------------------------------------------------------------------

  private resolvePath(relativePath: string): string {
    return path.resolve(this.config.projectPath, relativePath);
  }
}
