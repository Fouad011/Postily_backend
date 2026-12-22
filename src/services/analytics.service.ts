import crypto from 'crypto';
import type { Request } from 'express';
import { AnalyticsEvent, AnalyticsEventType } from '../models/index.js';
import { env } from '../config/env.js';

const BOT_RE = /(bot|spider|crawl|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|discordbot|linkedinbot|twitterbot|headless|lighthouse|pagespeed|prerender|monitor|pingdom|uptime|ahrefs|semrush|yandex|baiduspider)/i;

export function isBotUserAgent(ua: string | undefined): boolean {
  if (!ua) return false;
  return BOT_RE.test(ua);
}

export function getDevice(ua: string | undefined): 'mobile' | 'desktop' | 'tablet' | 'unknown' {
  const s = (ua || '').toLowerCase();
  if (!s) return 'unknown';
  if (/ipad|tablet|playbook|silk/.test(s)) return 'tablet';
  if (/mobi|android|iphone|ipod|phone/.test(s)) return 'mobile';
  return 'desktop';
}

export function getReferrerHost(referrer: string | undefined): string {
  if (!referrer) return '';
  try {
    const u = new URL(referrer);
    const host = u.hostname.toLowerCase();
    if (host === 'postily.ma' || host.endsWith('.postily.ma') || host === 'localhost') return '';
    return host.slice(0, 120);
  } catch {
    return '';
  }
}

export function getCity(req: Request): string {
  // Only trust edge-provided geo headers (no IP lookup, no raw IP storage).
  const h = (name: string) => {
    const v = req.headers[name];
    return Array.isArray(v) ? v[0] : v;
  };
  const city = (h('x-vercel-ip-city') || h('cf-ipcity') || h('x-geo-city') || '').toString().trim();
  if (!city) return '';
  try {
    return decodeURIComponent(city).slice(0, 80);
  } catch {
    return city.slice(0, 80);
  }
}

export function hasAnalyticsConsent(req: Request): boolean {
  const v = req.get('x-analytics-consent');
  // Explicit analytics consent, or explicit ad/cookie consent (same banner).
  if (v === 'accepted') return true;
  const ad = req.get('x-ad-consent');
  return ad === 'accepted';
}

export function isAdminRequest(req: Request): boolean {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) return true;
  return req.get('x-admin-request') === '1';
}

export function hashSession(sessionId: string | undefined): string {
  const raw = (sessionId || '').trim().slice(0, 120);
  if (!raw) return '';
  return crypto.createHmac('sha256', env.JWT_SECRET).update(`analytics:${raw}`).digest('hex');
}

export interface TrackInput {
  type: AnalyticsEventType;
  itemId?: string;
  itemType?: string;
  path?: string;
  searchQuery?: string;
  searchResultsCount?: number;
  sessionId?: string;
}

export async function recordAnalyticsEvent(req: Request, input: TrackInput): Promise<boolean> {
  const ua = req.get('user-agent');
  const bot = isBotUserAgent(ua);
  const admin = isAdminRequest(req);
  if (bot || admin) return false;
  if (!hasAnalyticsConsent(req)) return false;

  const sessionHash = hashSession(input.sessionId);
  if (!sessionHash) return false;

  const path = (input.path || '').slice(0, 300);
  const doc = {
    type: input.type,
    itemId: (input.itemId || '').slice(0, 80),
    itemType: (input.itemType || '').slice(0, 40),
    path,
    referrerHost: getReferrerHost(req.get('referer')),
    device: getDevice(ua),
    sessionHash,
    searchQuery: (input.searchQuery || '').trim().slice(0, 120),
    searchResultsCount:
      typeof input.searchResultsCount === 'number' && Number.isFinite(input.searchResultsCount)
        ? Math.max(0, Math.min(100000, Math.round(input.searchResultsCount)))
        : undefined,
    isBot: false,
    isAdmin: false,
    ts: new Date(),
  };

  await AnalyticsEvent.create(doc);
  return true;
}

export function parseRange(query: Record<string, unknown>) {
  // Africa/Casablanca is UTC+1 (no DST currently observed by Morocco in practice for admin reporting; we use fixed +01:00 offset).
  const tzOffsetMinutes = 60; // Africa/Casablanca
  const now = new Date();
  const to = typeof query.to === 'string' && query.to ? new Date(query.to) : now;
  const from =
    typeof query.from === 'string' && query.from
      ? new Date(query.from)
      : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
  const safeTo = Number.isNaN(to.getTime()) ? now : to;
  const safeFrom = Number.isNaN(from.getTime()) ? new Date(safeTo.getTime() - 30 * 86400000) : from;
  return { from: safeFrom, to: safeTo, tzOffsetMinutes, tz: 'Africa/Casablanca' };
}
