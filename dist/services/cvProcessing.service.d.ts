import { IUserCv } from '../models/index.js';
export declare function computeCvContentHash(input: {
    extractedText?: string;
    pdf?: {
        name?: string;
        size?: number;
        uploadedAt?: Date;
    };
    profile?: Record<string, unknown>;
}): string;
export declare function cvSourceHash(cv: IUserCv): string;
export declare function processCvWithAi(cvId: string, userId: string): Promise<any>;
export declare function ensureFreshAiProfile(userId: string): Promise<any>;
export declare function isAiProfileFresh(cv: IUserCv): boolean;
export declare function extractCvFieldsWithAi(cvId: string, userId: string): Promise<{
    cv: IUserCv;
    extracted: Record<string, unknown> | null;
}>;
