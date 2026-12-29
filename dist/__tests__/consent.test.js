import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { CONSENT_VERSION, consentAcceptanceTimestamps, hasValidConsent } from '../config/consent.js';
import { env } from '../config/env.js';
import { redactProfileForAi, findResidualPii, redactText } from '../utils/redaction.js';
import { generateApplicationEmail } from '../services/ai.service.js';
import { requireAiConsent } from '../middleware/aiConsent.js';
import { AiSystemPrompt, User } from '../models/index.js';
import { startTestDb, stopTestDb, clearTestDb } from './testDb.js';
before(() => startTestDb());
after(() => stopTestDb());
test('consent version and timestamps gate AI processing', () => {
    const accepted = { consent: consentAcceptanceTimestamps() };
    assert.equal(hasValidConsent(accepted), true);
    assert.equal(hasValidConsent({}), false);
    assert.equal(hasValidConsent({ consent: { ...consentAcceptanceTimestamps(), aiProcessingVersion: 'old' } }), false);
    assert.equal(CONSENT_VERSION.length > 0, true);
});
test('redaction removes personal data from structured CV and free text', () => {
    const identity = { name: 'Fatima El Amrani', email: 'fatima@example.ma', phone: '+212612345678', address: '12 Rue Mohammed V, Casablanca', birthDate: '12/05/1998', cin: 'CIN AB123456' };
    const cv = {
        ...identity,
        fullName: 'Fatima El Amrani',
        linkedIn: 'https://www.linkedin.com/in/fatima-el-amrani',
        portfolio: 'https://fatima.dev',
        professionalTitle: 'Développeuse React',
        summary: 'Fatima El Amrani, contact : fatima@example.ma ou +212612345678, CIN AB123456, née le 12/05/1998, 12 Rue Mohammed V, Casablanca.',
        skills: ['React', 'TypeScript'],
        experience: [{ title: 'Développeuse', company: 'Atlas Digital', description: 'Contact fatima@example.ma, www.linkedin.com/in/fatima-el-amrani, 06 12 34 56 78' }],
        projects: [{ name: 'Portail', description: 'https://fatima.dev', link: 'https://fatima.dev' }],
        location: 'Casablanca',
    };
    const result = redactProfileForAi(cv, identity);
    assert.equal(result.ok, true);
    const payload = JSON.stringify(result.safe);
    for (const secret of ['Fatima', 'El Amrani', 'fatima@example.ma', '+212612345678', '06 12 34 56 78', '12 Rue Mohammed V', 'AB123456', '12/05/1998', 'linkedin.com', 'fatima.dev']) {
        assert.equal(payload.toLowerCase().includes(secret.toLowerCase()), false, `PII leaked: ${secret}`);
    }
    assert.equal(payload.includes('React'), true);
    assert.equal('link' in result.safe.projects[0], false);
    assert.equal(redactText('none'), 'none');
});
test('redaction reports unreliable cases instead of sending', () => {
    const cv = { fullName: 'Fatima El Amrani', summary: 'Email: fatima@example.ma' };
    const failed = redactProfileForAi(cv, { name: 'Fatima El Amrani', email: 'fatima@example.ma' });
    assert.equal(failed.ok, true);
    assert.ok(findResidualPii('contact: 0612345678').includes('phone'));
    assert.ok(findResidualPii('https://linkedin.com/in/someone').includes('url'));
});
test('generateApplicationEmail never sends PII to the provider and fills signature locally', async () => {
    await clearTestDb();
    await AiSystemPrompt.create({ service_key: 'email_generation', system_prompt: 'Rédige un email sans inventer ni inclure de données personnelles.', version: 1, is_active: true });
    const originalFetch = globalThis.fetch;
    const originalKey = env.OPENAI_API_KEY;
    env.OPENAI_API_KEY = 'test-key';
    const captures = [];
    globalThis.fetch = async (_url, init) => {
        captures.push(String(init.body));
        return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ subject: 'Candidature React', body: 'Bonjour, je propose mes compétences React.\n\n{{SIGNATURE}}', language: 'fr' }) } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    try {
        const cv = {
            fullName: 'Fatima El Amrani', email: 'fatima@example.ma', phone: '+212612345678',
            professionalTitle: 'Développeuse React', skills: ['React'], summary: 'Fatima El Amrani, fatima@example.ma',
        };
        const email = await generateApplicationEmail(cv, { title: 'Développeuse Frontend', organization: 'Atlas Digital' }, 'fr');
        assert.equal(captures.length, 1);
        const sent = captures[0];
        for (const secret of ['Fatima', 'El Amrani', 'fatima@example.ma', '+212612345678']) {
            assert.equal(sent.toLowerCase().includes(secret.toLowerCase()), false, `PII sent to AI: ${secret}`);
        }
        assert.equal(sent.includes('{{SIGNATURE}}'), true);
        assert.equal(email.body.includes('Fatima El Amrani'), true);
        assert.equal(email.body.includes('fatima@example.ma'), true);
        assert.equal(email.language, 'fr');
    }
    finally {
        globalThis.fetch = originalFetch;
        env.OPENAI_API_KEY = originalKey;
    }
});
test('requireAiConsent blocks users without valid consent', async () => {
    await clearTestDb();
    const user = await User.create({ name: 'No Consent', email: 'noconsent@test.ma', passwordHash: 'x' });
    let statusCode = 0;
    let body = null;
    let nextCalled = false;
    const req = { user: { id: String(user._id) } };
    const res = { status(code) { statusCode = code; return this; }, json(payload) { body = payload; return this; } };
    await requireAiConsent(req, res, () => { nextCalled = true; });
    assert.equal(statusCode, 403);
    assert.equal(body.code, 'CONSENT_REQUIRED');
    assert.equal(nextCalled, false);
    await User.findByIdAndUpdate(user._id, { $set: { consent: consentAcceptanceTimestamps() } });
    await requireAiConsent(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
});
