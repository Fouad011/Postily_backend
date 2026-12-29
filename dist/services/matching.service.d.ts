export declare function findAndPrepareMatchesForUser(userId: string, options?: {
    limit?: number;
    autoPrepare?: boolean;
    mode?: 'semi_auto' | 'auto';
}): Promise<{
    matches: never[];
    prepared: number;
    reason: string;
    threshold?: undefined;
    jobsAnalyzed?: undefined;
} | {
    matches: any[];
    prepared: number;
    threshold: number;
    jobsAnalyzed: number;
    reason?: undefined;
}>;
