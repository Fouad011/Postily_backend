import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { User, UserCv, AiSystemPrompt, AdminSetting, WalletTransaction } from '../models/index.js';
import { env } from '../config/env.js';
import { createApp } from '../app.js';
import { consentAcceptanceTimestamps } from '../config/consent.js';
import { startTestDb, stopTestDb, clearTestDb } from './testDb.js';
import { createOrReplaceCv, getActiveCv, heuristicExtract } from '../services/cv.service.js';
import { ensureFreshAiProfile, extractCvFieldsWithAi, isAiProfileFresh, processCvWithAi } from '../services/cvProcessing.service.js';
let server;
let baseUrl = '';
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
function userToken(id) {
    return jwt.sign({ sub: id, kind: 'user' }, env.USER_JWT_SECRET);
}
async function seedConsentedUser() {
    return User.create({
        name: 'Fatima El Amrani',
        email: 'fatima@example.ma',
        phone: '+212612345678',
        passwordHash: 'x',
        consent: consentAcceptanceTimestamps(),
    });
}
async function seedCvPrompt() {
    await AiSystemPrompt.deleteMany({ service_key: 'cv_processing' });
    await AiSystemPrompt.create({ service_key: 'cv_processing', system_prompt: 'Extrais uniquement les faits présents sans inventer.', version: 1, is_active: true });
}
const AI_RESPONSE = JSON.stringify({
    title: 'Développeuse React',
    skills: ['React', 'TypeScript'],
    experiences: [{ title: 'Développeuse', company: 'Atlas Digital', startDate: '2022', endDate: '2024', description: 'Frontend' }],
    education: [{ degree: 'Licence', school: 'Université de Casablanca', startDate: '2018', endDate: '2022', description: '' }],
    languages: [{ language: 'Français', level: 'C1' }, { language: 'Arabe', level: 'langue maternelle' }, { language: 'Anglais', level: 'B2' }],
    certifications: [{ title: 'AWS', issuer: 'Amazon', date: '2023' }],
    level: 'Bac+5',
    preferredCity: 'Casablanca',
});
function mockProvider(fn) {
    const originalFetch = globalThis.fetch;
    const originalKey = env.OPENAI_API_KEY;
    const captures = [];
    env.OPENAI_API_KEY = 'test-key';
    globalThis.fetch = async (_url, init) => {
        const body = JSON.parse(String(init.body));
        captures.push(body);
        return fn(body);
    };
    return {
        captures,
        restore: () => {
            globalThis.fetch = originalFetch;
            env.OPENAI_API_KEY = originalKey;
        },
    };
}
test('AI CV processing requires valid consent and blocks /analyze', async () => {
    await clearTestDb();
    const user = await User.create({ name: 'No Consent', email: 'nocv@example.ma', passwordHash: 'x' });
    const cv = await createOrReplaceCv(String(user._id), { fullName: 'No Consent' }, {
        name: 'cv.pdf', url: '/uploads/cv.pdf', storagePath: '/tmp/cv.pdf', mimeType: 'application/pdf', size: 100,
    });
    await assert.rejects(() => processCvWithAi(String(cv._id), String(user._id)), /Consentement IA requis/);
    const res = await fetch(`${baseUrl}/api/user/cv/analyze`, { method: 'POST', headers: { Authorization: `Bearer ${userToken(String(user._id))}` } });
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'CONSENT_REQUIRED');
    const active = await getActiveCv(String(user._id));
    assert.equal(active?.processingStatus, 'pending');
});
test('structured extraction redacts PII, normalizes language levels, and sets ready status', async () => {
    await clearTestDb();
    await seedCvPrompt();
    const user = await seedConsentedUser();
    const cv = await createOrReplaceCv(String(user._id), {
        fullName: 'Fatima El Amrani', email: 'fatima@example.ma', phone: '+212612345678', skills: ['React', 'TypeScript'], location: 'Casablanca',
    }, {
        name: 'cv.pdf', url: '/uploads/cv.pdf', storagePath: '/tmp/cv.pdf', mimeType: 'application/pdf', size: 100,
    });
    await UserCv.updateOne({ _id: cv._id }, { $set: { extractedText: 'Fatima El Amrani, fatima@example.ma, +212612345678, 12 Rue Mohammed V, React, TypeScript, Développeuse React chez Atlas Digital.' } });
    const mock = mockProvider(() => new Response(JSON.stringify({ choices: [{ message: { content: AI_RESPONSE } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    try {
        const updated = await processCvWithAi(String(cv._id), String(user._id));
        assert.equal(mock.captures.length, 1);
        const sent = JSON.stringify(mock.captures[0]);
        for (const secret of ['Fatima', 'El Amrani', 'fatima@example.ma', '+212612345678', '12 Rue Mohammed V']) {
            assert.equal(sent.toLowerCase().includes(secret.toLowerCase()), false, `PII sent to AI: ${secret}`);
        }
        assert.equal(mock.captures[0].messages[0].content, 'Extrais uniquement les faits présents sans inventer.');
        assert.equal(updated.processingStatus, 'ready');
        assert.equal(updated.processingError, '');
        assert.equal(updated.aiProfile?.title, 'Développeuse React');
        assert.deepEqual(updated.aiProfile?.skills, ['React', 'TypeScript']);
        assert.equal(updated.aiProfile?.languages.find((l) => l.language === 'Arabe')?.level, 'native');
        assert.equal(updated.aiProfile?.languages.find((l) => l.language === 'Français')?.level, 'C1');
        assert.equal(updated.aiProfile?.preferredCity, 'Casablanca');
        assert.equal(updated.aiProfileHash, updated.contentHash);
        assert.equal(isAiProfileFresh(updated), true);
    }
    finally {
        mock.restore();
    }
});
test('PII hallucinated by AI is scrubbed before saving the structured profile', async () => {
    await clearTestDb();
    await seedCvPrompt();
    const user = await seedConsentedUser();
    const cv = await createOrReplaceCv(String(user._id), { fullName: 'Fatima El Amrani' }, {
        name: 'cv.pdf', url: '/uploads/cv.pdf', storagePath: '/tmp/cv.pdf', mimeType: 'application/pdf', size: 100,
    });
    await UserCv.updateOne({ _id: cv._id }, { $set: { extractedText: 'Développeuse React, fatima@example.ma' } });
    const leaky = JSON.stringify({ ...JSON.parse(AI_RESPONSE), preferredCity: 'Casablanca, fatima@example.ma' });
    const mock = mockProvider(() => new Response(JSON.stringify({ choices: [{ message: { content: leaky } }] }), { status: 200 }));
    try {
        const updated = await processCvWithAi(String(cv._id), String(user._id));
        assert.equal(mock.captures.length, 1);
        const sent = JSON.stringify(mock.captures[0]);
        assert.equal(sent.toLowerCase().includes('fatima@example.ma'), false);
        assert.equal(updated.processingStatus, 'ready');
        assert.equal(updated.aiProfile.preferredCity.includes('fatima@example.ma'), false);
        assert.equal(updated.aiProfile.preferredCity.includes('[DONNEE_PERSONNELLE]'), true);
    }
    finally {
        mock.restore();
    }
});
test('AI failure sets failed status without PII and retry can succeed', async () => {
    await clearTestDb();
    await seedCvPrompt();
    const user = await seedConsentedUser();
    const cv = await createOrReplaceCv(String(user._id), { skills: ['React'] }, {
        name: 'cv.pdf', url: '/uploads/cv.pdf', storagePath: '/tmp/cv.pdf', mimeType: 'application/pdf', size: 100,
    });
    await UserCv.updateOne({ _id: cv._id }, { $set: { extractedText: 'Développeuse React, fatima@example.ma' } });
    const failing = mockProvider(() => new Response('upstream error', { status: 500 }));
    try {
        await assert.rejects(() => processCvWithAi(String(cv._id), String(user._id)), /indisponible/);
        const failed = await getActiveCv(String(user._id));
        assert.equal(failed?.processingStatus, 'failed');
        assert.equal(failed?.processingError?.includes('fatima'), false);
    }
    finally {
        failing.restore();
    }
    const mock = mockProvider(() => new Response(JSON.stringify({ choices: [{ message: { content: AI_RESPONSE } }] }), { status: 200 }));
    try {
        const updated = await processCvWithAi(String(cv._id), String(user._id));
        assert.equal(updated.processingStatus, 'ready');
    }
    finally {
        mock.restore();
    }
});
test('manual edit invalidates hash and ensureFreshAiProfile reprocesses before use', async () => {
    await clearTestDb();
    await seedCvPrompt();
    const user = await seedConsentedUser();
    const cv = await createOrReplaceCv(String(user._id), { skills: ['React'] }, {
        name: 'cv.pdf', url: '/uploads/cv.pdf', storagePath: '/tmp/cv.pdf', mimeType: 'application/pdf', size: 100,
    });
    await UserCv.updateOne({ _id: cv._id }, { $set: { extractedText: 'React, TypeScript, fatima@example.ma' } });
    const mock = mockProvider(() => new Response(JSON.stringify({ choices: [{ message: { content: AI_RESPONSE } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    try {
        const ready = await processCvWithAi(String(cv._id), String(user._id));
        assert.equal(isAiProfileFresh(ready), true);
        await createOrReplaceCv(String(user._id), { ...ready.toObject(), skills: ['React', 'Node.js'] });
        const stale = await getActiveCv(String(user._id));
        assert.equal(stale?.processingStatus, 'pending');
        assert.equal(stale?.aiProfileHash, '');
        assert.equal(isAiProfileFresh(stale), false);
        const refreshed = await ensureFreshAiProfile(String(user._id));
        assert.equal(refreshed?.processingStatus, 'ready');
        assert.equal(isAiProfileFresh(refreshed), true);
        assert.equal(mock.captures.length, 2);
        assert.equal(JSON.stringify(mock.captures[1]).toLowerCase().includes('node.js'), true);
    }
    finally {
        mock.restore();
    }
});
test('createOrReplaceCv updates active UserCv in place without creating duplicate documents', async () => {
    await clearTestDb();
    const user = await seedConsentedUser();
    const first = await createOrReplaceCv(String(user._id), { fullName: 'Fatima El Amrani', skills: ['React'] });
    const second = await createOrReplaceCv(String(user._id), { fullName: 'Fatima El Amrani', skills: ['React', 'Node.js'] });
    const third = await createOrReplaceCv(String(user._id), { fullName: 'Fatima El Amrani', location: 'Rabat', skills: ['React', 'Node.js'] });
    assert.equal(String(first._id), String(second._id));
    assert.equal(String(second._id), String(third._id));
    assert.equal(third.version, 3);
    assert.equal(await UserCv.countDocuments({ user: user._id }), 1);
});
test('extractCvFieldsWithAi uses cv_extraction prompt, redacts PII, and pre-fills empty CV fields', async () => {
    await clearTestDb();
    await AiSystemPrompt.create({ service_key: 'cv_extraction', system_prompt: 'PROMPT_CV_EXTRACTION_TEST sans PII.', version: 1, is_active: true });
    const user = await seedConsentedUser();
    const cv = await createOrReplaceCv(String(user._id), { fullName: 'Fatima El Amrani', email: 'fatima@example.ma' }, {
        name: 'cv.pdf', url: '/uploads/cv.pdf', storagePath: '/tmp/cv.pdf', mimeType: 'application/pdf', size: 100,
    });
    const extractedText = 'Fatima El Amrani, fatima@example.ma, Développeuse Fullstack à Casablanca, React, TypeScript, Arabe langue maternelle.';
    await UserCv.updateOne({ _id: cv._id }, { $set: { extractedText, summary: heuristicExtract(extractedText).summary } });
    const aiFields = JSON.stringify({
        professionalTitle: 'Développeuse Fullstack',
        summary: 'Développeuse expérimentée en React et TypeScript.',
        location: 'Casablanca',
        skills: ['React', 'TypeScript'],
        personalSkills: ['Autonomie'],
        experience: [{ title: 'Développeuse', company: 'Atlas Digital', location: 'Casablanca', startDate: '2022', endDate: '2024', current: false, description: 'Apps web' }],
        education: [{ degree: 'Master', school: 'ENSIAS', location: 'Rabat', startDate: '2020', endDate: '2022', description: '' }],
        languages: [{ language: 'Arabe', level: 'langue maternelle' }, { language: 'Français', level: 'C1' }],
        certifications: [{ title: 'AWS Cloud', issuer: 'Amazon', date: '2023' }],
        projects: [{ name: 'Postily', description: 'Plateforme emploi', link: '' }],
        interests: 'Open source',
        otherInformation: '',
    });
    const mock = mockProvider(() => new Response(JSON.stringify({ choices: [{ message: { content: aiFields } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    try {
        const res = await extractCvFieldsWithAi(String(cv._id), String(user._id));
        assert.equal(mock.captures.length, 1);
        assert.equal(mock.captures[0].messages[0].content, 'PROMPT_CV_EXTRACTION_TEST sans PII.');
        const sent = JSON.stringify(mock.captures[0]);
        assert.equal(sent.toLowerCase().includes('fatima@example.ma'), false);
        assert.equal(res.cv.professionalTitle, 'Développeuse Fullstack');
        assert.equal(res.cv.location, 'Casablanca');
        assert.equal(res.cv.summary, 'Développeuse expérimentée en React et TypeScript.');
        assert.deepEqual(res.cv.skills, ['React', 'TypeScript']);
        assert.equal(res.cv.languages.find((l) => l.language === 'Arabe')?.level, 'native');
        assert.equal(res.extracted?.professionalTitle, 'Développeuse Fullstack');
    }
    finally {
        mock.restore();
    }
});
test('CV analysis charges the CV analysis fee once per CV version and blocks when balance is insufficient', async () => {
    await clearTestDb();
    await seedCvPrompt();
    await AdminSetting.create({ key: 'global', cvAnalysisFeeMad: 0.5 });
    const user = await seedConsentedUser();
    await User.updateOne({ _id: user._id }, { $set: { walletBalanceCents: 100 } });
    const cv = await createOrReplaceCv(String(user._id), { fullName: 'Fatima El Amrani', skills: ['React'] }, {
        name: 'cv.pdf', url: '/uploads/cv.pdf', storagePath: '/tmp/cv.pdf', mimeType: 'application/pdf', size: 100,
    });
    await UserCv.updateOne({ _id: cv._id }, { $set: { extractedText: 'Développeuse React, TypeScript' } });
    const realFetch = globalThis.fetch;
    const mock = mockProvider(() => new Response(JSON.stringify({ choices: [{ message: { content: AI_RESPONSE } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    const analyze = () => realFetch(`${baseUrl}/api/user/cv/analyze`, { method: 'POST', headers: { Authorization: `Bearer ${userToken(String(user._id))}` } });
    try {
        const res1 = await analyze();
        assert.equal(res1.status, 200);
        assert.equal((await User.findById(user._id).lean()).walletBalanceCents, 50);
        assert.equal(await WalletTransaction.countDocuments({ user: user._id, type: 'CV_ANALYSIS_FEE' }), 1);
        const res2 = await analyze();
        assert.equal(res2.status, 200);
        assert.equal((await User.findById(user._id).lean()).walletBalanceCents, 50);
        assert.equal(await WalletTransaction.countDocuments({ user: user._id, type: 'CV_ANALYSIS_FEE' }), 1);
        await User.updateOne({ _id: user._id }, { $set: { walletBalanceCents: 10 } });
        await createOrReplaceCv(String(user._id), { skills: ['React'] });
        const res3 = await analyze();
        assert.equal(res3.status, 400);
        assert.match((await res3.json()).error, /Solde insuffisant/);
        assert.equal(mock.captures.length, 1);
    }
    finally {
        mock.restore();
    }
});
