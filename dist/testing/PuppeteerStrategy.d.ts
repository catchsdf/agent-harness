import { BaseTestingStrategy } from './TestingStrategy';
import { Feature, TestResult } from '../core/types';
export interface PuppeteerConfig {
    /**
     * Base URL of the application to test
     * e.g., 'http://localhost:3000'
     */
    baseUrl: string;
    /**
     * Puppeteer launch options
     */
    launchOptions?: {
        headless?: boolean;
        slowMo?: number;
        timeout?: number;
    };
    /**
     * Default timeout for each step
     */
    stepTimeout?: number;
    /**
     * Screenshot directory (optional)
     */
    screenshotDir?: string;
}
export declare class PuppeteerStrategy extends BaseTestingStrategy {
    readonly name = "puppeteer";
    private config;
    private browser?;
    private page?;
    constructor(config: PuppeteerConfig);
    isAvailable(): Promise<boolean>;
    setup(): Promise<void>;
    teardown(): Promise<void>;
    runTests(feature: Feature): Promise<TestResult>;
    private executeStep;
    private executeClick;
    private executeType;
    private executeNavigate;
    private executeVerify;
    private parseStep;
}
//# sourceMappingURL=PuppeteerStrategy.d.ts.map