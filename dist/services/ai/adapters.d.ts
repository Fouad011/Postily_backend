import { AiGenerateRequest, AiGenerateResponse, AiProviderAdapter, AiProviderName } from './provider.types.js';
export declare class AiProviderError extends Error {
    statusCode: number;
    constructor(provider: AiProviderName, status: number);
}
export declare function getAiAdapter(provider: AiProviderName): AiProviderAdapter;
export declare function aiKeyStatus(): Record<AiProviderName, 'configured' | 'missing'>;
export declare function generateWithProvider(req: AiGenerateRequest): Promise<AiGenerateResponse>;
