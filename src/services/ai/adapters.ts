import { env } from '../../config/env.js';
import { AiGenerateRequest, AiGenerateResponse, AiProviderAdapter, AiProviderName } from './provider.types.js';

export class AiProviderError extends Error {
  statusCode: number;
  provider: AiProviderName;
  constructor(provider: AiProviderName, status: number, detail = '') {
    super(`AI provider ${provider} error: ${status}${detail ? ` - ${detail}` : ''}`);
    this.statusCode = status;
    this.provider = provider;
  }
}

async function postJson(url: string, headers: Record<string, string>, body: unknown, timeoutMs: number, provider: AiProviderName): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let detail = '';
      try {
        detail = JSON.parse(text)?.error?.message || '';
      } catch {
        detail = text.slice(0, 200);
      }
      throw new AiProviderError(provider, res.status, detail);
    }
    return await res.json();
  } catch (err) {
    if (err instanceof AiProviderError) throw err;
    if ((err as any)?.name === 'AbortError') throw new AiProviderError(provider, 504, 'timeout');
    throw new AiProviderError(provider, 502, err instanceof Error ? err.message : 'network error');
  } finally {
    clearTimeout(timer);
  }
}

const openaiCompatible = (name: 'openai' | 'groq', url: string, key: () => string): AiProviderAdapter => ({
  name,
  isConfigured: () => Boolean(key()),
  generate: async (req) => {
    const apiKey = key();
    if (!apiKey) throw new AiProviderError(name, 401);
    const data = await postJson(
      url,
      { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      {
        model: req.model,
        temperature: req.temperature ?? 0.4,
        ...(req.maxTokens ? { max_tokens: req.maxTokens } : {}),
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: req.systemPrompt },
          { role: 'user', content: req.userPrompt },
        ],
      },
      req.timeoutMs ?? 20000,
      name
    );
    return { text: String(data?.choices?.[0]?.message?.content || '').trim(), provider: name, model: req.model };
  },
});

const openaiAdapter = openaiCompatible('openai', 'https://api.openai.com/v1/chat/completions', () => env.OPENAI_API_KEY);
const groqAdapter = openaiCompatible('groq', 'https://api.groq.com/openai/v1/chat/completions', () => env.GROQ_API_KEY);

const geminiAdapter: AiProviderAdapter = {
  name: 'gemini',
  isConfigured: () => Boolean(env.GEMINI_API_KEY),
  generate: async (req) => {
    if (!env.GEMINI_API_KEY) throw new AiProviderError('gemini', 401);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(req.model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
    const data = await postJson(
      url,
      { 'Content-Type': 'application/json' },
      {
        systemInstruction: { parts: [{ text: req.systemPrompt }] },
        contents: [{ parts: [{ text: req.userPrompt }] }],
        generationConfig: { temperature: req.temperature ?? 0.4, ...(req.maxTokens ? { maxOutputTokens: req.maxTokens } : {}) },
      },
      req.timeoutMs ?? 20000,
      'gemini'
    );
    return {
      text: String(data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('\n') || '').trim(),
      provider: 'gemini',
      model: req.model,
    };
  },
};

const ADAPTERS: Record<AiProviderName, AiProviderAdapter> = {
  openai: openaiAdapter,
  groq: groqAdapter,
  gemini: geminiAdapter,
};

export function getAiAdapter(provider: AiProviderName): AiProviderAdapter {
  return ADAPTERS[provider];
}

export function aiKeyStatus(): Record<AiProviderName, 'configured' | 'missing'> {
  return {
    openai: openaiAdapter.isConfigured() ? 'configured' : 'missing',
    groq: groqAdapter.isConfigured() ? 'configured' : 'missing',
    gemini: geminiAdapter.isConfigured() ? 'configured' : 'missing',
  };
}

export async function generateWithProvider(req: AiGenerateRequest): Promise<AiGenerateResponse> {
  return getAiAdapter(req.provider).generate(req);
}
