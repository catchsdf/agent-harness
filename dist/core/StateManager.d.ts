import { Feature, FeatureList, ProgressEntry, ProgressLog, HarnessConfig } from './types';
export declare class StateManager {
    private config;
    private featureListCache?;
    private progressLogCache?;
    constructor(config: HarnessConfig);
    getFeatureList(): Promise<FeatureList>;
    getFeature(id: string): Promise<Feature | undefined>;
    getIncompleteFeatures(): Promise<Feature[]>;
    getCompletedFeatures(): Promise<Feature[]>;
    getNextFeature(): Promise<Feature | undefined>;
    updateFeature(id: string, updates: Partial<Feature>): Promise<Feature>;
    markFeatureComplete(id: string): Promise<void>;
    markFeatureFailed(id: string): Promise<void>;
    addFeature(feature: Omit<Feature, 'createdAt' | 'updatedAt'>): Promise<Feature>;
    writeFeatureList(list: FeatureList): Promise<void>;
    createInitialFeatureList(projectName: string, features: Omit<Feature, 'id' | 'passes' | 'createdAt' | 'updatedAt'>[]): Promise<FeatureList>;
    getProgressLog(): Promise<ProgressLog>;
    addProgressEntry(entry: Omit<ProgressEntry, 'timestamp'>): Promise<void>;
    logFeatureStart(featureId: string, message: string): Promise<void>;
    logFeatureComplete(featureId: string, message: string, commitSha?: string): Promise<void>;
    logFeatureFailed(featureId: string, message: string): Promise<void>;
    private parseProgressLog;
    readFile(relativePath: string): Promise<string>;
    writeFile(relativePath: string, content: string): Promise<void>;
    fileExists(relativePath: string): Promise<boolean>;
    isInitialized(): Promise<boolean>;
    invalidateCache(): void;
    private resolvePath;
}
//# sourceMappingURL=StateManager.d.ts.map