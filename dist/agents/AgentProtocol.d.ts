import { AgentProtocol as IAgentProtocol, AgentContext, AgentExecutionResult, AgentStatus, Feature } from '../core/types';
export { AgentContext, AgentExecutionResult, AgentStatus, Feature };
/**
 * Base class for Agent implementations providing common functionality
 */
export declare abstract class BaseAgent implements IAgentProtocol {
    abstract readonly id: string;
    abstract readonly name: string;
    abstract readonly capabilities: IAgentProtocol['capabilities'];
    abstract initialize(context: AgentContext): Promise<AgentExecutionResult>;
    abstract executeFeature(context: AgentContext, feature: Feature): Promise<AgentExecutionResult>;
    abstract getStatus(context: AgentContext): Promise<AgentStatus>;
    abstract cleanup(context: AgentContext): Promise<void>;
    /**
     * Validate that a feature has the required fields
     */
    protected validateFeature(feature: Feature): void;
    /**
     * Parse a step description into an executable command
     * This is a simple implementation - subclasses can override
     */
    protected parseStep(step: string): {
        action: string;
        target: string;
        value?: string;
    } | null;
}
//# sourceMappingURL=AgentProtocol.d.ts.map