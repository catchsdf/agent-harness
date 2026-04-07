import { BaseTestingStrategy } from './TestingStrategy';
import { Feature, TestResult } from '../core/types';
export interface CLIConfig {
    /**
     * Command to run tests
     * e.g., 'npm test', 'pytest', 'cargo test'
     */
    testCommand: string;
    /**
     * Working directory for test execution
     */
    workingDirectory?: string;
    /**
     * Additional environment variables
     */
    env?: Record<string, string>;
    /**
     * Timeout for test execution (ms)
     */
    timeout?: number;
    /**
     * Parse output for test results
     */
    outputParser?: (stdout: string, stderr: string) => {
        success: boolean;
        errors?: string[];
    };
}
export declare class CLIStrategy extends BaseTestingStrategy {
    readonly name = "cli";
    private config;
    constructor(config: CLIConfig);
    isAvailable(): Promise<boolean>;
    runTests(feature: Feature): Promise<TestResult>;
    private defaultOutputParser;
}
//# sourceMappingURL=CLIStrategy.d.ts.map