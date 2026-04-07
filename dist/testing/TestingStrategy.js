"use strict";
// ============================================================================
// TestingStrategy - Interface for testing implementations
// Pluggable testing backend for feature validation
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseTestingStrategy = void 0;
/**
 * Base class for TestingStrategy implementations
 */
class BaseTestingStrategy {
    createTestResult(featureId, success, output, duration, errors) {
        return {
            success,
            featureId,
            output,
            duration,
            errors,
        };
    }
    parseStepToTestCommand(step) {
        // Simple parser for common test patterns
        // Subclasses can override with more specific logic
        const verifyMatch = step.match(/verify\s+(?:that\s+)?(.+)/i);
        if (verifyMatch) {
            return `test:verify:${verifyMatch[1]}`;
        }
        const checkMatch = step.match(/check\s+(?:that\s+)?(.+)/i);
        if (checkMatch) {
            return `test:check:${checkMatch[1]}`;
        }
        return null;
    }
}
exports.BaseTestingStrategy = BaseTestingStrategy;
//# sourceMappingURL=TestingStrategy.js.map