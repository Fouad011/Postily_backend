export type AiProviderName = 'openai' | 'groq' | 'gemini';
export interface AiGenerateRequest {
    provider: AiProviderName;
    model: string;
    systemPrompt: string;
    userPrompt: string;
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
}
export interface AiGenerateResponse {
    text: string;
    provider: AiProviderName;
    model: string;
}
export interface AiProviderAdapter {
    name: AiProviderName;
    isConfigured(): boolean;
    generate(req: Omit<AiGenerateRequest, 'provider'>): Promise<AiGenerateResponse>;
}
export declare const AI_PROVIDERS: AiProviderName[];
export declare const ALLOWED_MODELS: Record<AiProviderName, string[]>;
export declare function isValidProvider(value: unknown): value is AiProviderName;
export declare function isValidModel(provider: AiProviderName, model: string): boolean;
export declare function defaultModelFor(provider: AiProviderName): string;
