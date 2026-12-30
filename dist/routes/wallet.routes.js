import { Router } from 'express';
import { requireUserAuth } from '../middleware/userAuth.js';
import { WalletTransaction, PaymentRequest, User } from '../models/index.js';
import { getOrCreateSettings } from '../services/settings.service.js';
import { fromCentimes } from '../utils/money.js';
import { rechargeRequestSchema } from '../validators/user.schemas.js';
import { toCentimes } from '../utils/money.js';
import { privateReceiptUpload, processAndSavePrivateFile } from '../middleware/privateUpload.js';
const router = Router();
router.use(requireUserAuth);
router.get('/', async (req, res, next) => {
    try {
        const settings = await getOrCreateSettings();
        const [user, txs, pendingRequests] = await Promise.all([
            User.findById(req.user.id).select('walletBalanceCents').lean(),
            WalletTransaction.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(100).lean(),
            PaymentRequest.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50).lean(),
        ]);
        res.json({
            balanceCents: user?.walletBalanceCents ?? 0,
            balanceMad: fromCentimes(user?.walletBalanceCents ?? 0),
            pricing: {
                freeBalanceMad: settings.freeBalanceMad,
                applicationPriceMad: settings.applicationPriceMad,
                analysisFeeMad: settings.analysisFeeMad,
                cvAnalysisFeeMad: settings.cvAnalysisFeeMad ?? 0.15,
            },
            bank: {
                bankName: settings.bankName,
                bankAccountName: settings.bankAccountName,
                bankAccountIban: settings.bankAccountIban,
                bankAccountRib: settings.bankAccountRib,
                bankSwift: settings.bankSwift,
                bankInstructions: settings.bankInstructions,
            },
            transactions: txs.map((t) => ({
                ...t,
                id: String(t._id),
                amountMad: fromCentimes(t.amountCents),
                balanceBeforeMad: fromCentimes(t.balanceBeforeCents),
                balanceAfterMad: fromCentimes(t.balanceAfterCents),
            })),
            paymentRequests: pendingRequests.map((p) => ({ ...p, id: String(p._id), amountMadDisplay: fromCentimes(p.amountCents) })),
        });
    }
    catch (err) {
        next(err);
    }
});
router.post('/recharge-requests', privateReceiptUpload.single('receipt'), async (req, res, next) => {
    try {
        // parse multipart fields
        const parsed = rechargeRequestSchema.safeParse({
            fullName: req.body.fullName,
            accountEmail: req.body.accountEmail,
            amountMad: req.body.amountMad,
            bankReference: req.body.bankReference,
            transferDate: req.body.transferDate,
            selectedAmountMad: req.body.selectedAmountMad ?? req.body.amountMad,
        });
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input', details: parsed.error.flatten().fieldErrors });
            return;
        }
        const data = parsed.data;
        const amountCents = toCentimes(data.amountMad);
        const selectedCents = toCentimes(data.selectedAmountMad);
        if (amountCents !== selectedCents) {
            res.status(400).json({ error: 'Le montant saisi doit correspondre au montant sélectionné.' });
            return;
        }
        let receipt = undefined;
        if (req.file) {
            const saved = await processAndSavePrivateFile(req.file, 'receipts');
            receipt = { name: saved.name, url: saved.url, mimeType: saved.mimeType, size: saved.size, storagePath: saved.storagePath };
        }
        const pr = await PaymentRequest.create({
            user: req.user.id,
            fullName: data.fullName,
            accountEmail: data.accountEmail.toLowerCase(),
            amountMad: data.amountMad,
            amountCents,
            bankReference: data.bankReference,
            transferDate: data.transferDate,
            receipt,
            selectedAmountMad: data.selectedAmountMad,
            status: 'PENDING_REVIEW',
        });
        res.status(201).json({ paymentRequest: { ...pr.toObject(), id: String(pr._id) } });
    }
    catch (err) {
        next(err);
    }
});
export default router;
