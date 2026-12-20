/**
 * Google AdSense helpers.
 *
 * The publisher ID is public information, but the Management API access token is
 * a secret and must stay in environment variables on the server only.
 */
export declare function normalizePublisherId(input?: string | null): string | null;
export declare function getConfiguredPublisherId(): string | null;
/** ads.txt requires the bare pub-... form. */
export declare function getAdsTxtPublisherId(): string;
export interface AdSenseOfficialStats {
    authorized: boolean;
    source: 'adsense-management-api';
    period: string;
    fetchedAt: string;
    currency?: string;
    impressions?: number;
    clicks?: number;
    ctr?: number;
    earningsMicros?: number;
    message?: string;
}
/**
 * Fetches real performance figures from the official AdSense Management API v2.
 * Returns `authorized: false` (and no numbers) when no token/account is configured
 * or when the API call fails. Locally tracked direct-ad events are never used here.
 */
export declare function fetchOfficialAdSenseStats(): Promise<AdSenseOfficialStats>;
