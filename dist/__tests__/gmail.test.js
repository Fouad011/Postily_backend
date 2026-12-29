import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { google } from 'googleapis';
import mongoose from 'mongoose';
import { startTestDb, stopTestDb, clearTestDb, seedActiveAiPrompts } from './testDb.js';
import { Announcement, Category, CityRegion, GmailConnection, JobApplication, Organization, User, UserCv, WalletTransaction } from '../models/index.js';
import { userProfileUpdateSchema } from '../validators/user.schemas.js';
import { buildGoogleAuthUrl, verifyOauthState, sendApplicationEmail, disconnectGmail } from '../services/gmail.service.js';
import { getOrCreateSettings } from '../services/settings.service.js';
import { encryptString, decryptString } from '../utils/crypto.js';
import { scoreCvAgainstOffer, generateApplicationEmail } from '../services/ai.service.js';
import { findAndPrepareMatchesForUser } from '../services/matching.service.js';
import { processAutonomousUsers, getAgentOverview } from '../services/agentRunner.service.js';
import { ignorePreparedApplication, restoreIgnoredApplication, sendPreparedApplication } from '../services/application.service.js';
process.env.TOKEN_ENCRYPTION_KEY = 'a'.repeat(64);
process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
process.env.GOOGLE_REDIRECT_URI = 'https://www.postily.ma/api/user/gmail/callback';
before(() => startTestDb());
after(() => stopTestDb());
test('Gmail OAuth state is signed and scoped, tokens are encrypted, disconnect clears secrets', async () => {
    await clearTestDb();
    const user = await User.create({ name: 'Gmail User', email: 'gmail@test.ma', passwordHash: 'x', walletBalanceCents: 1000 });
    const { url, state } = buildGoogleAuthUrl(String(user._id));
    assert.match(url, /accounts\.google\.com/);
    assert.match(url, /gmail\.send/);
    assert.match(url, /access_type=offline/);
    assert.equal(verifyOauthState(state).userId, String(user._id));
    assert.throws(() => verifyOauthState('invalid.state.token'));
    await GmailConnection.create({
        user: user._id,
        googleEmail: 'gmail@test.ma',
        encryptedAccessToken: encryptString('access-secret'),
        encryptedRefreshToken: encryptString('refresh-secret'),
        status: 'connected',
    });
    const saved = await GmailConnection.findOne({ user: user._id }).lean();
    assert.notEqual(saved.encryptedRefreshToken, 'refresh-secret');
    assert.equal(decryptString(saved.encryptedRefreshToken), 'refresh-secret');
    await disconnectGmail(String(user._id));
    const afterDisconnect = await GmailConnection.findOne({ user: user._id }).lean();
    assert.equal(afterDisconnect.status, 'disconnected');
    assert.equal(afterDisconnect.encryptedAccessToken, '');
    assert.equal(afterDisconnect.encryptedRefreshToken, '');
});
test('Gmail MIME send includes recipient and PDF attachment', async () => {
    const calls = [];
    const originalGmail = google.gmail;
    google.gmail = () => ({
        users: {
            messages: {
                send: async (args) => { calls.push(args); return { data: { id: 'msg-123' } }; },
            },
        },
    });
    const userId = new mongoose.Types.ObjectId();
    await GmailConnection.create({
        user: userId,
        googleEmail: 'sender@test.ma',
        encryptedAccessToken: encryptString('access'),
        encryptedRefreshToken: encryptString('refresh'),
        status: 'connected',
    });
    try {
        const res = await sendApplicationEmail({
            userId: userId.toString(),
            to: 'recrutement@test.ma',
            subject: 'Candidature',
            bodyText: 'Bonjour, voici ma candidature.',
            attachment: { filename: 'cv.pdf', content: Buffer.from('%PDF-1.4 test'), mimeType: 'application/pdf' },
        });
        assert.equal(res.messageId, 'msg-123');
        assert.equal(calls.length, 1);
        const raw = Buffer.from(calls[0].requestBody.raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
        assert.match(raw, /To: recrutement@test\.ma/);
        assert.match(raw, /Content-Disposition: attachment; filename="cv\.pdf"/);
        assert.match(raw, /JVBERi0xLjQ/);
    }
    finally {
        google.gmail = originalGmail;
    }
});
test('AI matching prepares application with announcement applicationEmail and autonomous runner respects consent and caps', async () => {
    await clearTestDb();
    await seedActiveAiPrompts();
    const settings = await getOrCreateSettings();
    settings.autonomousEnabledGlobal = true;
    settings.maxAutonomousApplicationsPerDay = 1;
    settings.maxAutonomousApplicationsPerRun = 1;
    await settings.save();
    const user = await User.create({
        name: 'Fatima El Amrani',
        email: 'fatima@test.ma',
        passwordHash: 'x',
        walletBalanceCents: 1000,
        active: true,
        autonomousEnabled: false,
        maxAutonomousApplicationsPerDay: 1,
        minMatchScore: 60,
    });
    await UserCv.create({
        user: user._id,
        fullName: 'Fatima El Amrani',
        email: 'fatima@test.ma',
        professionalTitle: 'Développeuse full stack',
        summary: 'Expérience en TypeScript, React, Node.js et MongoDB à Casablanca',
        skills: ['TypeScript', 'React', 'Node.js', 'MongoDB'],
        location: 'Casablanca',
        isActive: true,
    });
    const sector = await Category.create({ name: { fr: 'Informatique', ar: 'المعلوميات' }, slug: 'informatique-test' });
    const cityRegion = await CityRegion.create({
        regionCode: '06',
        regionName: { fr: 'Casablanca-Settat', ar: 'الدار البيضاء-سطات' },
        cityName: { fr: 'Casablanca', ar: 'الدار البيضاء' },
        slug: 'casablanca-test',
    });
    const organization = await Organization.create({
        name: { fr: 'Entreprise Test', ar: 'شركة اختبار' },
        slug: 'entreprise-test',
        type: 'private_company',
    });
    await Announcement.create({
        title: { fr: 'Développeur Full Stack TypeScript React', ar: 'مطور متكامل' },
        description: { fr: 'Nous recherchons un profil TypeScript React Node.js MongoDB à Casablanca.', ar: 'وصف' },
        slug: 'developpeur-full-stack-test',
        type: 'job',
        status: 'published',
        organization: organization._id,
        cityRegion: cityRegion._id,
        sector: sector._id,
        applicationEmail: 'recrutement@entreprise.ma',
    });
    const scan = await findAndPrepareMatchesForUser(String(user._id), { autoPrepare: true, limit: 5, mode: 'semi_auto' });
    assert.ok(scan.matches.length >= 1);
    assert.equal(scan.prepared, 1);
    const app = await JobApplication.findOne({ user: user._id }).lean();
    assert.equal(app.status, 'PREPARED');
    assert.equal(app.recipientEmail, 'recrutement@entreprise.ma');
    assert.equal(app.analysisFeeCents, 15);
    assert.ok(app.chargedAnalysisAt);
    const feeTxs = await WalletTransaction.find({ user: user._id, type: 'ANALYSIS_FEE' }).lean();
    assert.equal(feeTxs.length, 1);
    assert.equal(feeTxs[0].amountCents, 15);
    assert.equal((await User.findById(user._id).lean()).walletBalanceCents, 985);
    const cv = await UserCv.findOne({ user: user._id }).lean();
    const ann = await Announcement.findOne({}).populate('organization', 'name').populate('cityRegion', 'cityName').lean();
    const offer = {
        title: ann.title?.fr || '',
        organization: ann.organization?.name?.fr || '',
        location: ann.cityRegion?.cityName?.fr || '',
        description: ann.description?.fr || '',
        requirements: '',
        diplomaLevel: ann.diplomaLevel || '',
        type: ann.type || '',
    };
    const score = scoreCvAgainstOffer(cv, offer);
    assert.ok(score.score > 20);
    const email = await generateApplicationEmail(cv, offer, 'fr');
    assert.ok(email.subject.length > 3);
    assert.ok(email.body.includes('Fatima'));
    assert.ok(!email.body.toLowerCase().includes('python'));
    const beforeConsent = await processAutonomousUsers();
    assert.equal(beforeConsent.processed, 0);
    assert.equal(beforeConsent.sent, 0);
    const overview = await getAgentOverview(String(user._id));
    assert.equal(overview.status, 'inactif');
    assert.equal(overview.pendingCount, 1);
    await ignorePreparedApplication(String(user._id), String(app._id));
    assert.equal((await JobApplication.findById(app._id).lean()).status, 'IGNORED');
    assert.equal((await getAgentOverview(String(user._id))).pendingCount, 0);
    await restoreIgnoredApplication(String(user._id), String(app._id));
    assert.equal((await JobApplication.findById(app._id).lean()).status, 'PREPARED');
});
test('failed application can be restored and resent with CV attachment', async () => {
    await clearTestDb();
    const user = await User.create({ name: 'Retry User', email: 'retry@test.ma', passwordHash: 'x', walletBalanceCents: 1000 });
    await GmailConnection.create({
        user: user._id,
        googleEmail: 'retry@test.ma',
        encryptedAccessToken: encryptString('access'),
        encryptedRefreshToken: encryptString('refresh'),
        accessTokenExpiresAt: new Date(Date.now() + 3_600_000),
        status: 'connected',
    });
    const pdfDir = fs.mkdtempSync(path.join(os.tmpdir(), 'postily-cv-'));
    const pdfPath = path.join(pdfDir, 'cv.pdf');
    fs.writeFileSync(pdfPath, '%PDF-1.4\n%test');
    const cv = await UserCv.create({
        user: user._id,
        fullName: 'Retry User',
        email: 'retry@test.ma',
        isActive: true,
        originalPdf: {
            name: 'cv.pdf',
            url: '/api/user/files/cv/cv.pdf',
            storagePath: pdfPath,
            mimeType: 'application/pdf',
            size: 16,
            uploadedAt: new Date(),
        },
    });
    const failed = await JobApplication.create({
        user: user._id,
        cvId: cv._id,
        announcement: new mongoose.Types.ObjectId(),
        mode: 'semi_auto',
        status: 'FAILED',
        failureReason: 'Unsupported state or unable to authenticate data',
        emailSubject: 'Candidature test',
        emailBody: 'Bonjour, veuillez trouver mon CV.',
        recipientEmail: 'retry@test.ma',
        applicationPriceCents: 30,
        analysisFeeCents: 15,
    });
    const calls = [];
    const originalGmail = google.gmail;
    google.gmail = () => ({
        users: { messages: { send: async (args) => { calls.push(args); return { data: { id: 'msg-retry' } }; } } },
    });
    try {
        const restored = await restoreIgnoredApplication(String(user._id), String(failed._id));
        assert.equal(restored.status, 'PREPARED');
        assert.equal(restored.failureReason, '');
        const sent = await sendPreparedApplication(String(user._id), String(failed._id));
        assert.equal(sent?.status, 'SENT');
        assert.equal(sent?.gmailMessageId, 'msg-retry');
        assert.equal(calls.length, 1);
        assert.ok(Buffer.from(calls[0].requestBody.raw, 'base64url').toString('utf8').includes('retry@test.ma'));
    }
    finally {
        google.gmail = originalGmail;
        fs.rmSync(pdfDir, { recursive: true, force: true });
    }
});
test('maxAgeWithoutDeadlineDays filters only jobs without deadlineDate using publicationDate', async () => {
    await clearTestDb();
    await seedActiveAiPrompts();
    const user = await User.create({ name: 'Sara', email: 'sara@test.ma', passwordHash: 'x', walletBalanceCents: 1000, minMatchScore: 10 });
    assert.equal(user.maxAgeWithoutDeadlineDays, 30);
    assert.equal(userProfileUpdateSchema.safeParse({ maxAgeWithoutDeadlineDays: 90 }).success, true);
    assert.equal(userProfileUpdateSchema.safeParse({ maxAgeWithoutDeadlineDays: 15 }).success, false);
    await UserCv.create({
        user: user._id, fullName: 'Sara', email: 'sara@test.ma', professionalTitle: 'Développeuse React',
        skills: ['React', 'TypeScript'], isActive: true,
    });
    const cat = await Category.create({ name: { fr: 'IT', ar: 'IT' }, slug: 'it-age' });
    const org = await Organization.create({ name: { fr: 'Atlas', ar: 'Atlas' }, slug: 'atlas-age', type: 'private_company' });
    const reg = await CityRegion.create({ cityName: { fr: 'Casablanca', ar: 'الدار البيضاء' }, regionName: { fr: 'Casa', ar: 'الدار البيضاء' }, slug: 'casa-age', regionCode: '06' });
    const now = Date.now();
    const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);
    const makeAnn = (slug, extra) => Announcement.create({
        title: { fr: `Développeuse React ${slug}`, ar: `React ${slug}` }, slug, type: 'job', status: 'published', isActive: true,
        organization: org._id, sector: cat._id, cityRegion: reg._id,
        description: { fr: 'Développeuse React TypeScript', ar: 'React TypeScript' }, applicationEmail: 'hr@atlas.ma',
        ...extra,
    });
    // 1) No deadline, 10 days old -> eligible under 30d and 90d
    const recentNoDeadline = await makeAnn('recent-no-dl', { publicationDate: daysAgo(10) });
    // 2) No deadline (null), 45 days old -> excluded under 30d, eligible under 90d
    const midNoDeadline = await makeAnn('mid-no-dl', { publicationDate: daysAgo(45), deadlineDate: null });
    // 3) No deadline, 120 days old -> excluded under 30d and 90d
    await makeAnn('old-no-dl', { publicationDate: daysAgo(120) });
    // 4) Valid future deadline, 120 days old -> ALWAYS eligible regardless of publicationDate
    const oldWithDeadline = await makeAnn('old-with-dl', {
        publicationDate: daysAgo(120),
        deadlineDate: new Date(now + 10 * 24 * 60 * 60 * 1000),
    });
    // 5) No deadline and missing publicationDate -> safely excluded
    const missingPub = await makeAnn('missing-pub', {});
    await Announcement.updateOne({ _id: missingPub._id }, { $unset: { publicationDate: 1 } });
    // Default 30 days
    const res30 = await findAndPrepareMatchesForUser(String(user._id), { limit: 10 });
    const ids30 = new Set(res30.matches.map((m) => m.announcementId));
    assert.equal(ids30.has(String(recentNoDeadline._id)), true);
    assert.equal(ids30.has(String(oldWithDeadline._id)), true);
    assert.equal(ids30.has(String(midNoDeadline._id)), false);
    assert.equal(ids30.has(String(missingPub._id)), false);
    assert.equal(res30.matches.length, 2);
    // Switch client setting to 90 days (3 months)
    await User.updateOne({ _id: user._id }, { $set: { maxAgeWithoutDeadlineDays: 90 } });
    const res90 = await findAndPrepareMatchesForUser(String(user._id), { limit: 10 });
    const ids90 = new Set(res90.matches.map((m) => m.announcementId));
    assert.equal(ids90.has(String(recentNoDeadline._id)), true);
    assert.equal(ids90.has(String(midNoDeadline._id)), true);
    assert.equal(ids90.has(String(oldWithDeadline._id)), true);
    assert.equal(ids90.has(String(missingPub._id)), false);
    assert.equal(res90.matches.length, 3);
    const settings = await getOrCreateSettings();
    settings.minMatchScore = 95;
    await settings.save();
    const resUserLow = await findAndPrepareMatchesForUser(String(user._id), { limit: 10 });
    assert.equal(resUserLow.matches.length, 3);
    await User.updateOne({ _id: user._id }, { $set: { minMatchScore: 95 } });
    const resUserHigh = await findAndPrepareMatchesForUser(String(user._id), { limit: 10 });
    assert.equal(resUserHigh.matches.length, 0);
    await User.updateOne({ _id: user._id }, { $set: { minMatchScore: 10 } });
    // Announcement with mailto: in officialLink and empty applicationEmail is also eligible
    const mailtoAnn = await makeAnn('mailto-only', {
        applicationEmail: '',
        officialLink: 'mailto:jobs@atlas.ma',
        publicationDate: daysAgo(2),
    });
    const resMailto = await findAndPrepareMatchesForUser(String(user._id), { limit: 10, autoPrepare: true });
    assert.equal(resMailto.matches.some((m) => m.announcementId === String(mailtoAnn._id)), true);
    const mailtoApp = await JobApplication.findOne({ user: user._id, announcement: mailtoAnn._id }).lean();
    assert.equal(mailtoApp?.recipientEmail, 'jobs@atlas.ma');
});
test('AI preparation charges analysis fee per email and stops when balance is insufficient', async () => {
    await clearTestDb();
    await seedActiveAiPrompts();
    const user = await User.create({
        name: 'Low Balance', email: 'low-fee@test.ma', passwordHash: 'x', walletBalanceCents: 15, minMatchScore: 10,
    });
    await UserCv.create({
        user: user._id, fullName: 'Low Balance', email: 'low-fee@test.ma', professionalTitle: 'Développeuse React',
        skills: ['React', 'TypeScript'], isActive: true,
    });
    const cat = await Category.create({ name: { fr: 'IT', ar: 'IT' }, slug: 'it-fee' });
    const org = await Organization.create({ name: { fr: 'Atlas', ar: 'Atlas' }, slug: 'atlas-fee', type: 'private_company' });
    const reg = await CityRegion.create({ cityName: { fr: 'Casablanca', ar: 'الدار البيضاء' }, regionName: { fr: 'Casa', ar: 'الدار البيضاء' }, slug: 'casa-fee', regionCode: '06' });
    for (const slug of ['fee-1', 'fee-2']) {
        await Announcement.create({
            title: { fr: `Développeuse React ${slug}`, ar: 'React' }, slug, type: 'job', status: 'published', isActive: true,
            organization: org._id, sector: cat._id, cityRegion: reg._id,
            description: { fr: 'Développeuse React TypeScript', ar: 'React' }, applicationEmail: 'hr@atlas.ma',
        });
    }
    const scan = await findAndPrepareMatchesForUser(String(user._id), { autoPrepare: true, limit: 10 });
    assert.equal(scan.prepared, 1);
    const apps = await JobApplication.find({ user: user._id }).lean();
    assert.equal(apps.length, 1);
    const feeTxs = await WalletTransaction.find({ user: user._id, type: 'ANALYSIS_FEE' }).lean();
    assert.equal(feeTxs.length, 1);
    assert.equal((await User.findById(user._id).lean()).walletBalanceCents, 0);
});
test('legacy published announcements without isActive are still eligible', async () => {
    await clearTestDb();
    await seedActiveAiPrompts();
    const user = await User.create({
        name: 'Legacy Ann', email: 'legacy-ann@test.ma', passwordHash: 'x', walletBalanceCents: 1000, minMatchScore: 10,
    });
    await UserCv.create({
        user: user._id, fullName: 'Legacy Ann', email: 'legacy-ann@test.ma', professionalTitle: 'Développeuse React',
        skills: ['React', 'TypeScript'], isActive: true,
    });
    const cat = await Category.create({ name: { fr: 'IT', ar: 'IT' }, slug: 'it-legacy' });
    const org = await Organization.create({ name: { fr: 'Atlas', ar: 'Atlas' }, slug: 'atlas-legacy', type: 'private_company' });
    const reg = await CityRegion.create({ cityName: { fr: 'Casablanca', ar: 'الدار البيضاء' }, regionName: { fr: 'Casa', ar: 'الدار البيضاء' }, slug: 'casa-legacy', regionCode: '06' });
    const ann = await Announcement.create({
        title: { fr: 'Développeuse React legacy', ar: 'React' }, slug: 'legacy-no-isactive', type: 'job', status: 'published',
        organization: org._id, sector: cat._id, cityRegion: reg._id,
        description: { fr: 'Développeuse React TypeScript', ar: 'React' }, applicationEmail: 'hr@atlas.ma',
    });
    await Announcement.updateOne({ _id: ann._id }, { $unset: { isActive: 1 } });
    const scan = await findAndPrepareMatchesForUser(String(user._id), { autoPrepare: true, limit: 5 });
    assert.ok(scan.matches.some((m) => m.announcementId === String(ann._id)));
    assert.equal(scan.prepared, 1);
});
