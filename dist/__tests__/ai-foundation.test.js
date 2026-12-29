import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { AdminUser, AdminSetting, AiSystemPrompt } from '../models/index.js';
import { env } from '../config/env.js';
import { createApp } from '../app.js';
import { startTestDb, stopTestDb, clearTestDb } from './testDb.js';
import { aiKeyStatus } from '../services/ai/adapters.js';
import { ALLOWED_MODELS, defaultModelFor, isValidModel, isValidProvider } from '../services/ai/provider.types.js';
import { getActiveSystemPrompt } from '../services/settings.service.js';
import { generateApplicationEmail } from '../services/ai.service.js';
let server;
let baseUrl = '';
let adminToken = '';
let editorToken = '';
before(async () => {
    await startTestDb();
    server = await new Promise((resolve) => {
        const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
});
after(async () => {
    await new Promise((resolve) => server.close(() => resolve()));
    await stopTestDb();
});
async function call(path, opts = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
        method: opts.method || 'GET',
        headers: {
            ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
            ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(opts.body ? { body: JSON.stringify(opts.body) } : {}),
    });
    return { status: res.status, data: await res.json() };
}
test('provider/model allowlist and key status never expose API keys', async () => {
    assert.equal(isValidProvider('groq'), true);
    assert.equal(isValidProvider('unknown'), false);
    assert.equal(isValidModel('groq', 'llama-3.1-8b-instant'), true);
    assert.equal(isValidModel('openai', 'llama-3.1-8b-instant'), false);
    assert.equal(defaultModelFor('groq'), ALLOWED_MODELS.groq[0]);
    const status = aiKeyStatus();
    assert.deepEqual(Object.keys(status).sort(), ['gemini', 'groq', 'openai']);
    for (const value of Object.values(status))
        assert.ok(value === 'configured' || value === 'missing');
    if (env.OPENAI_API_KEY)
        assert.equal(JSON.stringify(status).includes(env.OPENAI_API_KEY), false);
});
test('admin settings endpoint requires admin and returns only key status', async () => {
    await clearTestDb();
    const admin = await AdminUser.create({ name: 'Admin', email: 'admin@test.ma', passwordHash: 'x', role: 'admin', mustChangePassword: false });
    const editor = await AdminUser.create({ name: 'Editor', email: 'editor@test.ma', passwordHash: 'x', role: 'editor', mustChangePassword: false });
    adminToken = jwt.sign({ sub: String(admin._id), role: 'admin' }, env.JWT_SECRET);
    editorToken = jwt.sign({ sub: String(editor._id), role: 'editor' }, env.JWT_SECRET);
    assert.equal((await call('/api/admin/settings')).status, 401);
    assert.equal((await call('/api/admin/settings', { token: editorToken })).status, 403);
    const get = await call('/api/admin/settings', { token: adminToken });
    assert.equal(get.status, 200);
    assert.deepEqual(Object.keys(get.data.ai.keys).sort(), ['gemini', 'groq', 'openai']);
    assert.ok(get.data.ai.models.groq.includes('llama-3.1-8b-instant'));
    assert.equal(JSON.stringify(get.data).includes('sk-'), false);
});
test('admin settings validate provider/model and enforce new limits', async () => {
    const bad = await call('/api/admin/settings', { method: 'PUT', token: adminToken, body: { aiProvider: 'groq', aiModel: 'gpt-4o-mini' } });
    assert.equal(bad.status, 400);
    const ok = await call('/api/admin/settings', {
        method: 'PUT',
        token: adminToken,
        body: {
            aiProvider: 'groq',
            minMatchScore: 75,
            maxJobsAnalyzedPerUserPerDay: 12,
            maxEmailsPerUserPerDay: 8,
        },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.settings.aiProvider, 'groq');
    assert.equal(ok.data.settings.aiModel, 'llama-3.1-8b-instant');
    assert.equal(ok.data.settings.minMatchScore, 75);
    assert.equal(ok.data.settings.jobMatchThreshold, 75);
    assert.equal(ok.data.settings.maxJobsAnalyzedPerUserPerDay, 12);
    assert.equal(ok.data.settings.maxEmailsPerUserPerDay, 8);
    const setting = await AdminSetting.findOne({ key: 'global' }).lean();
    assert.equal(setting?.minMatchScore, 75);
});
test('system prompts live in DB with version history and one active version', async () => {
    await AiSystemPrompt.deleteMany({});
    const v1 = await call('/api/admin/settings/ai/prompts', {
        method: 'POST',
        token: adminToken,
        body: { service_key: 'email_generation', system_prompt: 'Version 1 du prompt système.', activate: true },
    });
    assert.equal(v1.status, 201);
    assert.equal(v1.data.prompt.version, 1);
    assert.equal(v1.data.prompt.is_active, true);
    const v2 = await call('/api/admin/settings/ai/prompts', {
        method: 'POST',
        token: adminToken,
        body: { service_key: 'email_generation', system_prompt: 'Version 2 du prompt système.', activate: true },
    });
    assert.equal(v2.status, 201);
    assert.equal(v2.data.prompt.version, 2);
    const active = await getActiveSystemPrompt('email_generation');
    assert.equal(active.version, 2);
    assert.equal(active.system_prompt, 'Version 2 du prompt système.');
    const activeCount = await AiSystemPrompt.countDocuments({ service_key: 'email_generation', is_active: true });
    assert.equal(activeCount, 1);
    const list = await call('/api/admin/settings/ai/prompts', { token: adminToken });
    assert.equal(list.status, 200);
    assert.equal(list.data.prompts.length, 2);
    assert.equal(list.data.prompts[0].version, 2);
    const reactivate = await call('/api/admin/settings/ai/prompts/activate?service_key=email_generation', {
        method: 'POST',
        token: adminToken,
        body: { version: 1 },
    });
    assert.equal(reactivate.status, 200);
    const activeAgain = await getActiveSystemPrompt('email_generation');
    assert.equal(activeAgain.version, 1);
});
test('generateApplicationEmail uses selected Groq adapter and DB system prompt without PII', async () => {
    const originalFetch = globalThis.fetch;
    const originalKey = env.GROQ_API_KEY;
    env.GROQ_API_KEY = 'test-groq-key';
    const captures = [];
    globalThis.fetch = async (url, init) => {
        captures.push({ url: String(url), body: JSON.parse(String(init.body)) });
        return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ subject: 'Candidature', body: 'Bonjour.\n\n{{SIGNATURE}}', language: 'fr' }) } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    try {
        await AiSystemPrompt.deleteMany({});
        await AiSystemPrompt.create({ service_key: 'email_generation', system_prompt: 'PROMPT_BASE_GROQ sans données personnelles.', version: 1, is_active: true });
        await AdminSetting.updateOne({ key: 'global' }, { $set: { aiProvider: 'groq', aiModel: 'llama-3.1-8b-instant' } });
        const email = await generateApplicationEmail({ fullName: 'Fatima El Amrani', email: 'fatima@example.ma', phone: '+212612345678', professionalTitle: 'Développeuse React', skills: ['React'] }, { title: 'Développeuse Frontend', organization: 'Atlas Digital' }, 'fr');
        assert.equal(captures.length, 1);
        assert.equal(captures[0].url, 'https://api.groq.com/openai/v1/chat/completions');
        assert.equal(captures[0].body.model, 'llama-3.1-8b-instant');
        assert.equal(captures[0].body.messages[0].content, 'PROMPT_BASE_GROQ sans données personnelles.');
        assert.equal(JSON.stringify(captures[0].body).toLowerCase().includes('fatima'), false);
        assert.equal(email.body.includes('Fatima El Amrani'), true);
    }
    finally {
        globalThis.fetch = originalFetch;
        env.GROQ_API_KEY = originalKey;
    }
});
test('Gemini adapter sends systemInstruction and sanitized facts only', async () => {
    const originalFetch = globalThis.fetch;
    const originalKey = env.GEMINI_API_KEY;
    env.GEMINI_API_KEY = 'test-gemini-key';
    const captures = [];
    globalThis.fetch = async (url, init) => {
        captures.push({ url: String(url), body: JSON.parse(String(init.body)) });
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ subject: 'Candidature', body: 'Bonjour.\n\n{{SIGNATURE}}', language: 'fr' }) }] } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    try {
        await AdminSetting.updateOne({ key: 'global' }, { $set: { aiProvider: 'gemini', aiModel: 'gemini-3.5-flash-lite' } });
        const email = await generateApplicationEmail({ fullName: 'Youssef Bennani', email: 'youssef@example.ma', phone: '0612345678', professionalTitle: 'Ingénieur Data', skills: ['Python'] }, { title: 'Data Analyst', organization: 'Atlas' }, 'fr');
        assert.equal(captures.length, 1);
        assert.equal(captures[0].url.includes('generativelanguage.googleapis.com'), true);
        assert.equal(captures[0].body.systemInstruction.parts[0].text, 'PROMPT_BASE_GROQ sans données personnelles.');
        assert.equal(JSON.stringify(captures[0].body).toLowerCase().includes('youssef'), false);
        assert.equal(email.body.includes('Youssef Bennani'), true);
    }
    finally {
        globalThis.fetch = originalFetch;
        env.GEMINI_API_KEY = originalKey;
    }
});
