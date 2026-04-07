"use strict";
// ============================================================================
// AgentProtocol - Interface for Agent implementations
// Pluggable agent contract for the harness framework
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseAgent = void 0;
/**
 * Base class for Agent implementations providing common functionality
 */
class BaseAgent {
    /**
     * Validate that a feature has the required fields
     */
    validateFeature(feature) {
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
    parseStep(step) {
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
exports.BaseAgent = BaseAgent;
//# sourceMappingURL=AgentProtocol.js.map