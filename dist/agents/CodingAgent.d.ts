import { BaseAgent, AgentContext, AgentExecutionResult } from './AgentProtocol';
import { Feature, TestingStrategy } from '../core/types';
export interface CodingAgentOptions {
    /**
     * Testing strategy to use for validating features
     */
    testingStrategy?: TestingStrategy;
    /**
     * Whether to run tests automatically after feature implementation
     */
    autoTest: boolean;
    /**
     * Custom prompt template for feature execution
     */
    promptTemplate?: string;
}
export declare class CodingAgent extends BaseAgent {
    readonly id = "coding-agent";
    readonly name = "Coding Agent";
    readonly capabilities: {
        name: string;
        description: string;
    }[];
    private options;
    constructor(options?: CodingAgentOptions);
    executeFeature(context: AgentContext, feature: Feature): Promise<AgentExecutionResult>;
    initialize(context: AgentContext): Promise<AgentExecutionResult>;
    getStatus(context: AgentContext): Promise<import('../core/types').AgentStatus>;
    cleanup(context: AgentContext): Promise<void>;
    private executeCommand;
    private executeParsedAction;
}
//# sourceMappingURL=CodingAgent.d.ts.map