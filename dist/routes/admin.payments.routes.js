import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth, requirePasswordChanged, requireRole } from '../middleware/auth.js';
import { adminMutationOriginCheck, auditAdmin, requireObjectIdParam, sensitiveAdminRateLimit } from '../middleware/adminSecurity.js';
import { PaymentRequest, Notification } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import { applyWalletTransaction } from '../services/wallet.service.js';
import { fromCentimes } from '../utils/money.js';
import { withMongoTransaction } from '../utils/mongoSession.js';
import { escapeRegex } from '../utils/escapeRegex.js';
const router = Router();
router.use(requireAuth, requirePasswordChanged, adminMutationOriginCheck, requireRole('admin'));
router.get('/', async (req, res, next) => {
    try {
        const status = typeof req.query.status === 'string' ? req.query.status : undefined;
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        const filter = {};
        if (status && ['PENDING_REVIEW', 'PAID', 'REJECTED'].includes(status))
            filter.status = status;
        if (q) {
            const r = new RegExp(escapeRegex(q), 'i');
            filter.$or = [{ fullName: r }, { accountEmail: r }, { bankReference: r }];
        }
        const items = await PaymentRequest.find(filter).populate('user', 'name email').sort({ createdAt: -1 }).limit(200).lean();
        res.json({ items: items.map((p) => ({ ...p, id: String(p._id), amountMadDisplay: fromCentimes(p.amountCents) })) });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/approve', sensitiveAdminRateLimit(30), requireObjectIdParam('id'), auditAdmin('approve', 'payment_request'), async (req, res, next) => {
    try {
        const id = String(req.params.id);
        const result = await withMongoTransaction(async (session) => {
            const pr = await PaymentRequest.findById(id).session(session || null);
            if (!pr)
                throw new AppError('Payment request not found', 404);
            if (pr.status !== 'PENDING_REVIEW') {
                throw new AppError('Payment request already processed', 409);
            }
            pr.status = 'PAID';
            pr.reviewedBy = new mongoose.Types.ObjectId(req.admin.id);
            pr.reviewedAt = new Date();
            pr.adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote : pr.adminNote;
            const walletResult = await applyWalletTransaction({
                userId: pr.user,
                amountCents: pr.amountCents,
                type: 'RECHARGE',
                direction: 'credit',
                description: `Recharge approuvée (${pr.bankReference})`,
                paymentRequestId: pr._id,
                idempotencyKey: `RECHARGE:${String(pr._id)}`,
                metadata: { bankReference: pr.bankReference, adminId: req.admin.id },
            }, session);
            pr.walletTransactionId = walletResult.transaction?._id;
            await pr.save({ session: session || undefined });
            await Notification.create([{
                    user: pr.user,
                    type: 'payment_approved',
                    title: 'Recharge approuvée',
                    message: `Votre recharge de ${fromCentimes(pr.amountCents).toFixed(2)} MAD a été confirmée.`,
                    data: { paymentRequestId: String(pr._id), amountCents: pr.amountCents },
                }], session ? { session } : {});
            return pr;
        });
        res.json({ paymentRequest: result });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/reject', sensitiveAdminRateLimit(30), requireObjectIdParam('id'), auditAdmin('reject', 'payment_request'), async (req, res, next) => {
    try {
        const id = String(req.params.id);
        const reason = typeof req.body?.reason === 'string' ? req.body.reason.slice(0, 500) : '';
        const pr = await PaymentRequest.findById(id);
        if (!pr)
            throw new AppError('Payment request not found', 404);
        if (pr.status !== 'PENDING_REVIEW')
            throw new AppError('Payment request already processed', 409);
        pr.status = 'REJECTED';
        pr.rejectionReason = reason;
        pr.reviewedBy = new mongoose.Types.ObjectId(req.admin.id);
        pr.reviewedAt = new Date();
        await pr.save();
        await Notification.create({
            user: pr.user,
            type: 'payment_rejected',
            title: 'Recharge refusée',
            message: reason ? `Votre demande de recharge a été refusée: ${reason}` : 'Votre demande de recharge a été refusée.',
            data: { paymentRequestId: String(pr._id) },
        });
        res.json({ paymentRequest: pr });
    }
    catch (err) {
        next(err);
    }
});
export default router;
