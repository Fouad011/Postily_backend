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

export const AI_PROVIDERS: AiProviderName[] = ['openai', 'groq', 'gemini'];

export const ALLOWED_MODELS: Record<AiProviderName, string[]> = {
  openai: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'],
  groq: ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile', 'gemma2-9b-it'],
  gemini: ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'],
};

export function isValidProvider(value: unknown): value is AiProviderName {
  return typeof value === 'string' && (AI_PROVIDERS as string[]).includes(value);
}

export function isValidModel(provider: AiProviderName, model: string): boolean {
  return ALLOWED_MODELS[provider].includes(model);
}

export function defaultModelFor(provider: AiProviderName): string {
  return ALLOWED_MODELS[provider][0];
}
