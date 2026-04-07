// ============================================================================
// AgentProtocol - Interface for Agent implementations
// Pluggable agent contract for the harness framework
// ============================================================================

import {
  AgentProtocol as IAgentProtocol,
  AgentContext,
  AgentExecutionResult,
  AgentStatus,
  Feature,
} from '../core/types';

// Re-export the interface
export { AgentContext, AgentExecutionResult, AgentStatus, Feature };

/**
 * Base class for Agent implementations providing common functionality
 */
export abstract class BaseAgent implements IAgentProtocol {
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
  protected validateFeature(feature: Feature): void {
    if (!feature.id) {
      throw new Error('Feature must have an id');
    }
    if (!feature.steps || feature.steps.length === 0) {
      throw new Error('Feature must have at least one step');
    }
    if (!feature.description) {
      throw new Error('Feature must have a description');
    }
  }

  /**
   * Parse a step description into an executable command
   * This is a simple implementation - subclasses can override
   */
  protected parseStep(step: string): { action: string; target: string; value?: string } | null {
    // Simple patterns like "Click the 'New Chat' button" or "Type message in input"
    const clickMatch = step.match(/click\s+(?:the\s+)?['"]?([^'"]+)['"]?\s+button/i);
    if (clickMatch) {
      return { action: 'click', target: clickMatch[1] };
    }

    const typeMatch = step.match(/type\s+(?:['"]?([^'"]+)['"]?\s+)?(?:in|into)\s+(?:the\s+)?['"]?([^'"]+)['"]?/i);
    if (typeMatch) {
      return { action: 'type', target: typeMatch[2], value: typeMatch[1] };
    }

    const navigateMatch = step.match(/navigate\s+to\s+(?:the\s+)?['"]?([^'"]+)['"]?/i);
    if (navigateMatch) {
      return { action: 'navigate', target: navigateMatch[1] };
    }

    const verifyMatch = step.match(/verify\s+(?:that\s+)?(.+)/i);
    if (verifyMatch) {
      return { action: 'verify', target: verifyMatch[1] };
    }

    return null;
  }
}
