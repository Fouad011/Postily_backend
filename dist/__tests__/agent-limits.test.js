import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { startTestDb, stopTestDb, clearTestDb, seedActiveAiPrompts } from './testDb.js';
import { JobApplication, User } from '../models/index.js';
import { getOrCreateSettings } from '../services/settings.service.js';
import { getAgentOverview, countDailyUsed, withUserAgentLock } from '../services/agentRunner.service.js';
import { consentAcceptanceTimestamps } from '../config/consent.js';
before(() => startTestDb());
after(() => stopTestDb());
test('daily limit is set by the user only and counts SENT, SENDING and TO_VERIFY', async () => {
    await clearTestDb();
    await seedActiveAiPrompts();
    const settings = await getOrCreateSettings();
    settings.autonomousEnabledGlobal = true;
    settings.maxAutonomousApplicationsPerDay = 2;
    await settings.save();
    const user = await User.create({
        name: 'Limit User',
        email: 'limits@test.ma',
        passwordHash: 'x',
        maxAutonomousApplicationsPerDay: 5,
        agentMode: 'auto',
        autonomousEnabled: true,
        autonomousConsentAt: new Date(),
        consent: consentAcceptanceTimestamps(),
    });
    const overview0 = await getAgentOverview(String(user._id));
    assert.equal(overview0.dailyLimit, 5);
    assert.equal(overview0.dailyRemaining, 5);
    const now = new Date();
    const base = {
        user: user._id,
        announcement: new (await import('mongoose')).Types.ObjectId(),
        mode: 'auto',
        applicationPriceCents: 30,
        analysisFeeCents: 15,
    };
    await JobApplication.create([
        { ...base, status: 'SENT', sentAt: now },
        { ...base, announcement: new (await import('mongoose')).Types.ObjectId(), status: 'SENDING', sendingStartedAt: now },
        { ...base, announcement: new (await import('mongoose')).Types.ObjectId(), status: 'TO_VERIFY', createdAt: now },
    ]);
    assert.equal(await countDailyUsed(user._id), 3);
    const overview1 = await getAgentOverview(String(user._id));
    assert.equal(overview1.dailyLimit, 5);
    assert.equal(overview1.dailyRemaining, 2);
    user.maxAutonomousApplicationsPerDay = 7;
    await user.save();
    const overviewUp = await getAgentOverview(String(user._id));
    assert.equal(overviewUp.dailyLimit, 7);
    assert.equal(overviewUp.dailyRemaining, 4);
    user.maxAutonomousApplicationsPerDay = 1;
    await user.save();
    const overview2 = await getAgentOverview(String(user._id));
    assert.equal(overview2.dailyLimit, 1);
    assert.equal(overview2.dailyRemaining, 0);
    await JobApplication.deleteMany({ user: user._id });
    const overview3 = await getAgentOverview(String(user._id));
    assert.equal(overview3.dailyRemaining, 1);
});
test('per-user agent lock serializes overlapping runs', async () => {
    let active = 0;
    let maxActive = 0;
    const work = () => withUserAgentLock('lock-user', async () => {
        active++;
        maxActive = Math.max(maxActive, active);
        await new Promise((r) => setTimeout(r, 30));
        active--;
        return true;
    });
    await Promise.all([work(), work(), work()]);
    assert.equal(maxActive, 1);
});
