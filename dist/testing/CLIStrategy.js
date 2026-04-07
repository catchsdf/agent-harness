"use strict";
// ============================================================================
// CLIStrategy - Command-line testing via shell commands
// Executes tests via CLI tools like npm test, pytest, etc.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLIStrategy = void 0;
const TestingStrategy_1 = require("./TestingStrategy");
const child_process_1 = require("child_process");
const util_1 = require("util");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class CLIStrategy extends TestingStrategy_1.BaseTestingStrategy {
    name = 'cli';
    config;
    constructor(config) {
        super();
        this.config = {
            testCommand: config.testCommand,
            workingDirectory: config.workingDirectory || process.cwd(),
            env: config.env || {},
            timeout: config.timeout || 60000,
            outputParser: config.outputParser || this.defaultOutputParser,
        };
    }
    async isAvailable() {
        try {
            // Check if we can run a simple command
            await execAsync('echo "test"', {
                cwd: this.config.workingDirectory,
                timeout: 5000,
            });
            return true;
        }
        catch {
            return false;
        }
    }
    async runTests(feature) {
        const startTime = Date.now();
        try {
            const { stdout, stderr } = await execAsync(this.config.testCommand, {
                cwd: this.config.workingDirectory,
                env: { ...process.env, ...this.config.env },
                timeout: this.config.timeout,
            });
            const fullOutput = stdout + (stderr ? '\n' + stderr : '');
            const { success, errors } = this.config.outputParser(stdout, stderr);
            return this.createTestResult(feature.id, success, fullOutput, Date.now() - startTime, errors);
        }
        catch (error) {
            const stdout = error.stdout || '';
            const stderr = error.stderr || '';
            const { success, errors } = this.config.outputParser(stdout, stderr);
            return this.createTestResult(feature.id, success, stdout + '\n' + stderr + '\n' + String(error.message), Date.now() - startTime, errors || [String(error.message)]);
        }
    }
    defaultOutputParser(stdout, stderr) {
        const output = stdout + stderr;
        const errors = [];
        // Common failure indicators
        const failurePatterns = [
            /FAIL/i,
            /ERROR/i,
            /FAILED/i,
            /✕/,
            /✗/,
            /AssertionError/i,
            /exception/i,
        ];
        for (const pattern of failurePatterns) {
            if (pattern.test(output)) {
                errors.push(`Match found for pattern: ${pattern}`);
            }
        }
        // Common success indicators
        const successPatterns = [/PASS/i, /OK/i, /✓/, /success/i, /all\s+\d+\s+passed/i];
        const hasSuccess = successPatterns.some((pattern) => pattern.test(output));
        return {
            success: hasSuccess && errors.length === 0,
            errors: errors.length > 0 ? errors : undefined,
        };
    }
}
exports.CLIStrategy = CLIStrategy;
//# sourceMappingURL=CLIStrategy.js.map