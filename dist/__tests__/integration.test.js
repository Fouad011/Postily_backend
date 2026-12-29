import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestDb, stopTestDb, clearTestDb } from './testDb.js';
import { User, WalletTransaction, AdminSetting, PaymentRequest, JobApplication } from '../models/index.js';
import { grantRegistrationCreditIfNeeded, applyWalletTransaction } from '../services/wallet.service.js';
import { getPricingCents } from '../services/settings.service.js';
import { cancelPreparedApplication } from '../services/application.service.js';
process.env.TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
test('wallet & applications integration', async (t) => {
    await startTestDb();
    t.after(async () => { await stopTestDb(); });
    await t.test('registration grants free credit once and prevents duplicates', async () => {
        await clearTestDb();
        const user = await User.create({ name: 'Test User', email: 'test1@postily.ma', passwordHash: 'hash' });
        const pricing = await getPricingCents();
        assert.equal(pricing.freeBalanceCents, 1000);
        const r1 = await grantRegistrationCreditIfNeeded(String(user._id));
        assert.equal(r1.granted, true);
        const r2 = await grantRegistrationCreditIfNeeded(String(user._id));
        assert.equal(r2.granted, false);
        const fresh = await User.findById(user._id).lean();
        assert.equal(fresh.walletBalanceCents, pricing.freeBalanceCents);
        const credits = await WalletTransaction.countDocuments({ user: user._id, type: 'FREE_CREDIT' });
        assert.equal(credits, 1);
        // concurrent calls
        const user2 = await User.create({ name: 'Test User 2', email: 'test2@postily.ma', passwordHash: 'hash' });
        const results = await Promise.all([
            grantRegistrationCreditIfNeeded(String(user2._id)),
            grantRegistrationCreditIfNeeded(String(user2._id)),
            grantRegistrationCreditIfNeeded(String(user2._id)),
        ]);
        assert.equal(results.filter((r) => r.granted).length, 1);
        const count2 = await WalletTransaction.countDocuments({ user: user2._id, type: 'FREE_CREDIT' });
        assert.equal(count2, 1);
    });
    await t.test('insufficient balance and decimal precision', async () => {
        await clearTestDb();
        const user = await User.create({ name: 'Low', email: 'low@postily.ma', passwordHash: 'hash', walletBalanceCents: 25 });
        await assert.rejects(applyWalletTransaction({ userId: user._id, amountCents: 30, type: 'APPLICATION_DEBIT', direction: 'debit', description: 'app' }), /Solde insuffisant/);
        const fresh = await User.findById(user._id).lean();
        assert.equal(fresh.walletBalanceCents, 25);
        const txs = await WalletTransaction.countDocuments({ user: user._id });
        assert.equal(txs, 0);
    });
    await t.test('concurrent debits never overdraw', async () => {
        await clearTestDb();
        const user = await User.create({ name: 'Concurrent', email: 'conc@postily.ma', passwordHash: 'hash', walletBalanceCents: 100 });
        const attempts = await Promise.allSettled(Array.from({ length: 6 }, (_, i) => applyWalletTransaction({ userId: user._id, amountCents: 30, type: 'APPLICATION_DEBIT', direction: 'debit', description: `app ${i}` })));
        const ok = attempts.filter((a) => a.status === 'fulfilled').length;
        assert.equal(ok, 3);
        const fresh = await User.findById(user._id).lean();
        assert.equal(fresh.walletBalanceCents, 10);
    });
    await t.test('admin pricing changes do not alter historical transactions', async () => {
        await clearTestDb();
        const settings = await AdminSetting.findOneAndUpdate({ key: 'global' }, {
            $set: { applicationPriceMad: 0.30, analysisFeeMad: 0.15 },
        }, { upsert: true, new: true });
        const user = await User.create({ name: 'Pricing', email: 'pricing@postily.ma', passwordHash: 'hash', walletBalanceCents: 1000 });
        await JobApplication.create({
            user: user._id,
            announcement: new (await import('mongoose')).Types.ObjectId(),
            status: 'PREPARED',
            mode: 'semi_auto',
            emailSubject: 'Candidature',
            emailBody: 'Bonjour, voici ma candidature.',
            applicationPriceCents: 30,
            analysisFeeCents: 15,
        });
        settings.applicationPriceMad = 1.5;
        settings.analysisFeeMad = 0.75;
        await settings.save();
        const newPricing = await getPricingCents();
        assert.equal(newPricing.applicationPriceCents, 150);
        const app = await JobApplication.findOne({ user: user._id });
        assert.equal(app.applicationPriceCents, 30);
        assert.equal(app.analysisFeeCents, 15);
    });
    await t.test('payment approval credits once; reject does not credit', async () => {
        await clearTestDb();
        const user = await User.create({ name: 'Payer', email: 'payer@postily.ma', passwordHash: 'hash', walletBalanceCents: 100 });
        const p1 = await PaymentRequest.create({
            user: user._id, fullName: 'Payer', accountEmail: 'payer@postily.ma',
            amountMad: 50, amountCents: 5000, bankReference: 'REF-1', transferDate: new Date(), selectedAmountMad: 50,
        });
        const p2 = await PaymentRequest.create({
            user: user._id, fullName: 'Payer', accountEmail: 'payer@postily.ma',
            amountMad: 20, amountCents: 2000, bankReference: 'REF-2', transferDate: new Date(), selectedAmountMad: 20,
        });
        // simulate approval logic
        const approve = async (id) => {
            const pr = await PaymentRequest.findById(id);
            if (!pr || pr.status !== 'PENDING_REVIEW')
                throw new Error('already processed');
            pr.status = 'PAID';
            await pr.save();
            await applyWalletTransaction({
                userId: pr.user, amountCents: pr.amountCents, type: 'RECHARGE', direction: 'credit',
                description: 'Recharge', paymentRequestId: pr._id, idempotencyKey: `RECHARGE:${pr._id}`,
            });
        };
        await approve(p1._id);
        await assert.rejects(approve(p1._id), /already processed/);
        const u1 = await User.findById(user._id).lean();
        assert.equal(u1.walletBalanceCents, 5100);
        const rechargeTxs = await WalletTransaction.countDocuments({ user: user._id, type: 'RECHARGE' });
        assert.equal(rechargeTxs, 1);
        p2.status = 'REJECTED';
        await p2.save();
        const u2 = await User.findById(user._id).lean();
        assert.equal(u2.walletBalanceCents, 5100);
    });
    await t.test('application state: cancel does not charge, sending cannot cancel', async () => {
        await clearTestDb();
        const user = await User.create({ name: 'Applicant', email: 'app@postily.ma', passwordHash: 'hash', walletBalanceCents: 1000 });
        const annId = new (await import('mongoose')).Types.ObjectId();
        const app = await JobApplication.create({
            user: user._id, announcement: annId, status: 'PREPARED', mode: 'semi_auto',
            emailSubject: 'Candidature', emailBody: 'Bonjour, ma candidature.',
            applicationPriceCents: 30, analysisFeeCents: 15,
        });
        const cancelled = await cancelPreparedApplication(String(user._id), String(app._id));
        assert.equal(cancelled.status, 'CANCELLED');
        const u = await User.findById(user._id).lean();
        assert.equal(u.walletBalanceCents, 1000);
        const feeTxs = await WalletTransaction.countDocuments({ user: user._id, type: 'ANALYSIS_FEE' });
        assert.equal(feeTxs, 0);
        const app2 = await JobApplication.create({
            user: user._id, announcement: new (await import('mongoose')).Types.ObjectId(), status: 'PREPARED', mode: 'semi_auto',
            emailSubject: 'Candidature 2', emailBody: 'Bonjour, ma candidature 2.',
            applicationPriceCents: 30, analysisFeeCents: 15,
        });
        await JobApplication.updateOne({ _id: app2._id }, { $set: { status: 'SENDING' } });
        await assert.rejects(cancelPreparedApplication(String(user._id), String(app2._id)), /Cancellation is not allowed/);
    });
});
