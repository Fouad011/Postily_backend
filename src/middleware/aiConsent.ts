import { Request, Response, NextFunction } from 'express';
import { User } from '../models/index.js';
import { CONSENT_VERSION, hasValidConsent } from '../config/consent.js';

export async function requireAiConsent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.user!.id).select('consent').lean();
    if (!hasValidConsent(user)) {
      res.status(403).json({
        error: 'Consentement requis pour le traitement de votre CV par l’intelligence artificielle.',
        code: 'CONSENT_REQUIRED',
        consentVersion: CONSENT_VERSION,
      });
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}
