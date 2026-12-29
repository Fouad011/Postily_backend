export const AI_PROVIDERS = ['openai', 'groq', 'gemini'];
export const ALLOWED_MODELS = {
    openai: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'],
    groq: ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile', 'gemma2-9b-it'],
    gemini: ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'],
};
export function isValidProvider(value) {
    return typeof value === 'string' && AI_PROVIDERS.includes(value);
}
export function isValidModel(provider, model) {
    return ALLOWED_MODELS[provider].includes(model);
}
export function defaultModelFor(provider) {
    return ALLOWED_MODELS[provider][0];
}
