import { Types } from 'mongoose';
import { User, WalletTransaction } from '../models/index.js';
import { assertNonNegativeCentimes } from '../utils/money.js';
import { AppError } from '../middleware/errorHandler.js';
function toObjId(v) {
    return new Types.ObjectId(String(v));
}
async function findExisting(userId, idempotencyKey, session) {
    if (!idempotencyKey)
        return null;
    const q = WalletTransaction.findOne({ user: userId, idempotencyKey });
    if (session)
        q.session(session);
    return q.lean();
}
export async function applyWalletTransaction(opts, session) {
    assertNonNegativeCentimes(opts.amountCents, 'Amount');
    const uid = toObjId(opts.userId);
    // Session/transaction path (replica set)
    if (session) {
        const existing = await findExisting(uid, opts.idempotencyKey, session);
        if (existing) {
            const user = await User.findById(uid).session(session).lean();
            return { transaction: existing, user, alreadyApplied: true };
        }
        const user = await User.findById(uid).session(session);
        if (!user)
            throw new AppError('User not found', 404);
        const delta = opts.direction === 'credit' ? opts.amountCents : -opts.amountCents;
        const nextBalance = user.walletBalanceCents + delta;
        if (!opts.allowNegative && nextBalance < 0)
            throw new AppError('Solde insuffisant', 400);
        if (nextBalance < 0)
            throw new AppError('Invalid wallet balance', 400);
        const before = user.walletBalanceCents;
        user.walletBalanceCents = nextBalance;
        await user.save({ session });
        const [tx] = await WalletTransaction.create([{
                user: uid,
                amountCents: opts.amountCents,
                type: opts.type,
                direction: opts.direction,
                description: opts.description,
                applicationId: opts.applicationId || undefined,
                paymentRequestId: opts.paymentRequestId || undefined,
                balanceBeforeCents: before,
                balanceAfterCents: nextBalance,
                status: 'completed',
                idempotencyKey: opts.idempotencyKey,
                metadata: opts.metadata,
            }], { session });
        return { transaction: tx, user, alreadyApplied: false };
    }
    // Fallback atomic path (standalone Mongo) - safe for single-doc balance updates.
    const existing = await findExisting(uid, opts.idempotencyKey);
    if (existing) {
        const user = await User.findById(uid).lean();
        return { transaction: existing, user, alreadyApplied: true };
    }
    const amount = opts.amountCents;
    const inc = opts.direction === 'credit' ? amount : -amount;
    const filter = { _id: uid };
    if (opts.direction === 'debit' && !opts.allowNegative) {
        filter.walletBalanceCents = { $gte: amount };
    }
    const updated = await User.findOneAndUpdate(filter, { $inc: { walletBalanceCents: inc } }, { new: true });
    if (!updated) {
        const exists = await User.findById(uid).select('_id walletBalanceCents').lean();
        if (!exists)
            throw new AppError('User not found', 404);
        throw new AppError('Solde insuffisant', 400);
    }
    const after = updated.walletBalanceCents;
    const before = after - inc;
    if (before < 0 || after < 0) {
        // compensating guard (should not happen)
        await User.updateOne({ _id: uid }, { $inc: { walletBalanceCents: -inc } });
        throw new AppError('Invalid wallet balance', 400);
    }
    try {
        const tx = await WalletTransaction.create({
            user: uid,
            amountCents: amount,
            type: opts.type,
            direction: opts.direction,
            description: opts.description,
            applicationId: opts.applicationId || undefined,
            paymentRequestId: opts.paymentRequestId || undefined,
            balanceBeforeCents: before,
            balanceAfterCents: after,
            status: 'completed',
            idempotencyKey: opts.idempotencyKey,
            metadata: opts.metadata,
        });
        return { transaction: tx, user: updated, alreadyApplied: false };
    }
    catch (err) {
        // Duplicate idempotency key - compensate balance change and return existing.
        if (err?.code === 11000 && opts.idempotencyKey) {
            await User.updateOne({ _id: uid }, { $inc: { walletBalanceCents: -inc } });
            const existingTx = await WalletTransaction.findOne({ user: uid, idempotencyKey: opts.idempotencyKey }).lean();
            const user = await User.findById(uid).lean();
            return { transaction: existingTx, user, alreadyApplied: true };
        }
        // compensate on unexpected failure
        await User.updateOne({ _id: uid }, { $inc: { walletBalanceCents: -inc } });
        throw err;
    }
}
export async function grantRegistrationCreditIfNeeded(userId) {
    const user = await User.findById(userId);
    if (!user)
        throw new AppError('User not found', 404);
    if (user.registrationCreditGrantedAt)
        return { granted: false, user: user.toObject() };
    const { getPricingCents } = await import('./settings.service.js');
    const { freeBalanceCents } = await getPricingCents();
    if (freeBalanceCents <= 0) {
        user.registrationCreditGrantedAt = new Date();
        await user.save();
        return { granted: false, user: user.toObject() };
    }
    // idempotency key prevents duplicate credit even under races.
    const result = await applyWalletTransaction({
        userId,
        amountCents: freeBalanceCents,
        type: 'FREE_CREDIT',
        direction: 'credit',
        description: 'Crédit de bienvenue',
        idempotencyKey: `FREE_CREDIT:${userId}`,
        metadata: { reason: 'registration' },
    });
    await User.updateOne({ _id: userId, registrationCreditGrantedAt: { $exists: false } }, { $set: { registrationCreditGrantedAt: new Date() } });
    const finalUser = await User.findById(userId).lean();
    return { granted: !result.alreadyApplied, user: finalUser };
}
