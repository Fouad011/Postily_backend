export declare function startOfToday(): Date;
export declare function isAutonomousCronEnabled(): boolean;
export declare function dailyUsedStatuses(): string[];
export declare function countDailyUsed(userId: string | import('mongoose').Types.ObjectId): Promise<number>;
export declare function withUserAgentLock<T>(userId: string, work: () => Promise<T>): Promise<T>;
export declare function getAgentOverview(userId: string): Promise<{
    status: "actif" | "en_pause" | "inactif";
    mode: import("../models/User.js").UserAgentMode;
    autonomousEnabled: boolean;
    autonomousConsentAt: Date | null;
    globalAutonomousEnabled: boolean;
    dailyLimit: number;
    dailyRemaining: number;
    sentToday: number;
    usedToday: number;
    totalSent: number;
    pendingCount: number;
    failedCount: number;
    gmail: {
        connected: boolean;
        status: "error" | "connected" | "disconnected" | "revoked";
        googleEmail: string;
        oauthConfigured: boolean;
        lastError: string;
    };
    cvReady: boolean;
    pricing: {
        freeBalanceMad: number;
        applicationPriceMad: number;
        analysisFeeMad: number;
        cvAnalysisFeeMad: number;
    };
} | null>;
export declare function runSemiAutoForUser(userId: string, limit?: number): Promise<{
    prepared: number;
    matches: number;
    threshold: number | undefined;
    reason: string | undefined;
}>;
export declare function runAutonomousForUser(userId: string): Promise<{
    sent: number;
    prepared: number;
    remaining: number;
    errors: string[];
    reason: string;
} | {
    sent: number;
    prepared: number;
    remaining: number;
    errors: string[];
    reason?: undefined;
}>;
export declare function processAutonomousUsers(): Promise<{
    processed: number;
    sent: number;
}>;
export declare function startAutonomousAgentCron(): void;
