export declare function logError(entry: {
    source: string;
    message: string;
    code?: string;
    status?: number;
    context?: string;
}): Promise<void>;
