import { env } from '../config/env.js';

/**
 * Google AdSense helpers.
 *
 * The publisher ID is public information, but the Management API access token is
 * a secret and must stay in environment variables on the server only.
 */

export function normalizePublisherId(input?: string | null): string | null {
  if (!input) return null;
  const raw = input.trim();
  const withoutCa = raw.startsWith('ca-') ? raw.slice(3) : raw;
  if (!/^pub-[0-9]{8,}$/.test(withoutCa)) return null;
  if (/^pub-0+$/.test(withoutCa)) return null;
  return `ca-${withoutCa}`;
}

export function getConfiguredPublisherId(): string | null {
  return normalizePublisherId(env.ADSENSE_PUBLISHER_ID);
}

/** ads.txt requires the bare pub-... form. */
export function getAdsTxtPublisherId(): string {
  const normalized = getConfiguredPublisherId();
  return normalized ? normalized.slice(3) : 'pub-0000000000000000';
}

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

interface ReportRow {
  metrics?: Record<string, string>;
}

interface ReportResponse {
  rows?: ReportRow[];
}

let cache: { at: number; data: AdSenseOfficialStats } | null = null;

function unauthorized(message: string): AdSenseOfficialStats {
  return {
    authorized: false,
    source: 'adsense-management-api',
    period: 'LAST_30_DAYS',
    fetchedAt: new Date().toISOString(),
    message,
  };
}

/**
 * Fetches real performance figures from the official AdSense Management API v2.
 * Returns `authorized: false` (and no numbers) when no token/account is configured
 * or when the API call fails. Locally tracked direct-ad events are never used here.
 */
export async function fetchOfficialAdSenseStats(): Promise<AdSenseOfficialStats> {
  const token = env.ADSENSE_ACCESS_TOKEN.trim();
  const accountId = env.ADSENSE_ACCOUNT_ID.trim();

  if (!token || !accountId) {
    return unauthorized('API AdSense non autorisée : définir ADSENSE_ACCESS_TOKEN et ADSENSE_ACCOUNT_ID.');
  }
  if (cache && Date.now() - cache.at < 5 * 60 * 1000) {
    return cache.data;
  }

  try {
    const url = new URL(
      `https://adsense.googleapis.com/v2/accounts/${encodeURIComponent(accountId)}/reports`
    );
    url.searchParams.set('dateRange', 'LAST_30_DAYS');
    url.searchParams.set('metrics', 'IMPRESSIONS,CLICKS,CTR,EARNINGS');

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.error(`[AdSense API] Report request failed with status ${response.status}`);
      return unauthorized('La API AdSense a refusé la requête. Vérifiez les identifiants et les permissions.');
    }

    const body = (await response.json()) as ReportResponse;
    let impressions = 0;
    let clicks = 0;
    let earningsMicros = 0;

    for (const row of body.rows ?? []) {
      impressions += Number(row.metrics?.IMPRESSIONS ?? 0) || 0;
      clicks += Number(row.metrics?.CLICKS ?? 0) || 0;
      earningsMicros += Number(row.metrics?.EARNINGS ?? 0) || 0;
    }

    const data: AdSenseOfficialStats = {
      authorized: true,
      source: 'adsense-management-api',
      period: 'LAST_30_DAYS',
      fetchedAt: new Date().toISOString(),
      impressions,
      clicks,
      ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
      earningsMicros,
    };
    cache = { at: Date.now(), data };
    return data;
  } catch (err) {
    console.error('[AdSense API] Unable to fetch official report:', err);
    return unauthorized('Indisponible : la API AdSense n’a pas pu être contactée.');
  }
}
