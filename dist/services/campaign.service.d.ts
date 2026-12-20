import { CampaignStatus } from '../models/Ad.js';
export declare const CAMPAIGN_SLOTS: readonly ["top-leaderboard", "header", "sidebar-top", "sidebar-sticky", "in-feed", "article-p2", "article-p5", "below-infobox", "before-apply", "footer-banner", "bottom-banner", "mobile-sticky"];
/** Google policies forbid sticky/overlay ad placements implemented by third parties. */
export declare const ADSENSE_DISALLOWED_SLOTS: Set<string>;
export declare function containsForbiddenHtml(input: string): boolean;
/** Strict allow-list sanitizer. Scripts, event handlers and executable URLs are removed. */
export declare function sanitizeCustomHtml(input: string): string;
export declare function getAdUnitId(doc: {
    adsenseAdUnitId?: string;
    adsenseSlotId?: string;
}): string;
/** Effective status derived from manual state + schedule, so dates always win. */
export declare function computeStatus(doc: {
    status: CampaignStatus;
    startDate: Date;
    endDate: Date;
}, now?: Date): CampaignStatus;
/** Persists scheduled/expired transitions. Safe to call repeatedly. */
export declare function syncCampaignStatuses(now?: Date): Promise<void>;
