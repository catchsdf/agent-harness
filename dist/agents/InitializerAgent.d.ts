import { BaseAgent, AgentContext, AgentExecutionResult } from './AgentProtocol';
import { Feature } from '../core/types';
export interface InitializerOptions {
    /**
     * Custom features to initialize with
     * If not provided, will use a generic setup
     */
    features?: Omit<Feature, 'id' | 'passes' | 'createdAt' | 'updatedAt'>[];
    /**
     * Custom init script content
     * If not provided, will create a basic npm install/dev script
     */
    initScript?: string;
    /**
     * Additional files to create during initialization
     */
    additionalFiles?: {
        path: string;
        content: string;
    }[];
}
export declare class InitializerAgent extends BaseAgent {
    readonly id = "initializer-agent";
    readonly name = "Initializer Agent";
    readonly capabilities: {
        name: string;
        description: string;
    }[];
    private options;
    constructor(options?: InitializerOptions);
    initialize(context: AgentContext): Promise<AgentExecutionResult>;
    executeFeature(context: AgentContext, feature: Feature): Promise<AgentExecutionResult>;
    getStatus(context: AgentContext): Promise<import('../core/types').AgentStatus>;
    cleanup(context: AgentContext): Promise<void>;
    private generateInitScript;
    private generateDefaultFeatures;
}
//# sourceMappingURL=InitializerAgent.d.ts.map