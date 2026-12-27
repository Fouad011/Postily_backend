export const CONSENT_VERSION = '2026-12-25.1';

export const CONSENT_TERMS_URL = '/conditions-utilisation';
export const CONSENT_PRIVACY_URL = '/confidentialite';

export interface IUserConsent {
  termsAcceptedAt?: Date;
  termsVersion?: string;
  privacyAcceptedAt?: Date;
  privacyVersion?: string;
  aiProcessingAcceptedAt?: Date;
  aiProcessingVersion?: string;
}

export function hasValidConsent(user?: { consent?: IUserConsent | null } | null): boolean {
  const c = user?.consent;
  return Boolean(
    c?.termsAcceptedAt &&
    c.termsVersion === CONSENT_VERSION &&
    c?.privacyAcceptedAt &&
    c.privacyVersion === CONSENT_VERSION &&
    c?.aiProcessingAcceptedAt &&
    c.aiProcessingVersion === CONSENT_VERSION
  );
}

export function consentAcceptanceTimestamps(): IUserConsent {
  const now = new Date();
  return {
    termsAcceptedAt: now,
    termsVersion: CONSENT_VERSION,
    privacyAcceptedAt: now,
    privacyVersion: CONSENT_VERSION,
    aiProcessingAcceptedAt: now,
    aiProcessingVersion: CONSENT_VERSION,
  };
}
