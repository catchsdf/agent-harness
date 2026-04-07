import { TestingStrategy, TestResult, Feature } from '../core/types';
export type { TestingStrategy };
export { TestResult, Feature };
/**
 * Base class for TestingStrategy implementations
 */
export declare abstract class BaseTestingStrategy implements TestingStrategy {
    abstract readonly name: string;
    abstract runTests(feature: Feature): Promise<TestResult>;
    abstract isAvailable(): Promise<boolean>;
    protected createTestResult(featureId: string, success: boolean, output: string, duration: number, errors?: string[]): TestResult;
    protected parseStepToTestCommand(step: string): string | null;
}
//# sourceMappingURL=TestingStrategy.d.ts.map