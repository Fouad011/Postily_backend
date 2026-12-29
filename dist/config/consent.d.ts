export declare const CONSENT_VERSION = "2026-12-25.1";
export declare const CONSENT_TERMS_URL = "/conditions-utilisation";
export declare const CONSENT_PRIVACY_URL = "/confidentialite";
export interface IUserConsent {
    termsAcceptedAt?: Date;
    termsVersion?: string;
    privacyAcceptedAt?: Date;
    privacyVersion?: string;
    aiProcessingAcceptedAt?: Date;
    aiProcessingVersion?: string;
}
export declare function hasValidConsent(user?: {
    consent?: IUserConsent | null;
} | null): boolean;
export declare function consentAcceptanceTimestamps(): IUserConsent;
