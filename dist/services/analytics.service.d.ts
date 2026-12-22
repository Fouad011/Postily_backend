import type { Request } from 'express';
import { AnalyticsEventType } from '../models/index.js';
export declare function isBotUserAgent(ua: string | undefined): boolean;
export declare function getDevice(ua: string | undefined): 'mobile' | 'desktop' | 'tablet' | 'unknown';
export declare function getReferrerHost(referrer: string | undefined): string;
export declare function getCity(req: Request): string;
export declare function hasAnalyticsConsent(req: Request): boolean;
export declare function isAdminRequest(req: Request): boolean;
export declare function hashSession(sessionId: string | undefined): string;
export interface TrackInput {
    type: AnalyticsEventType;
    itemId?: string;
    itemType?: string;
    path?: string;
    searchQuery?: string;
    searchResultsCount?: number;
    sessionId?: string;
}
export declare function recordAnalyticsEvent(req: Request, input: TrackInput): Promise<boolean>;
export declare function parseRange(query: Record<string, unknown>): {
    from: Date;
    to: Date;
    tzOffsetMinutes: number;
    tz: string;
};
