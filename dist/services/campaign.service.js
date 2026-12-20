import sanitizeHtml from 'sanitize-html';
import { Ad } from '../models/Ad.js';
export const CAMPAIGN_SLOTS = [
    'top-leaderboard',
    'header',
    'sidebar-top',
    'sidebar-sticky',
    'in-feed',
    'article-p2',
    'article-p5',
    'below-infobox',
    'before-apply',
    'footer-banner',
    'bottom-banner',
    'mobile-sticky',
];
/** Google policies forbid sticky/overlay ad placements implemented by third parties. */
export const ADSENSE_DISALLOWED_SLOTS = new Set(['mobile-sticky']);
const FORBIDDEN_HTML = /<\s*(script|iframe|object|embed|svg|math|form|input|button|style|link|meta|base|ins)\b|javascript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=|adsbygoogle|googlesyndication/i;
export function containsForbiddenHtml(input) {
    return FORBIDDEN_HTML.test(input || '');
}
const SAFE_COLOR = [/^#[0-9a-fA-F]{3,8}$/, /^(?:transparent|inherit|currentColor|[a-zA-Z]{3,20})$/];
const SAFE_SIZE = [/^\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw)?$/i];
const SAFE_NUMBER = [/^\d+(?:\.\d+)?$/];
const SAFE_LAYOUT = [/^(?:flex|block|inline-block|inline|none|grid|inherit)$/i];
const SAFE_DIRECTION = [/^(?:row|column|row-reverse|column-reverse|inherit)$/i];
const SAFE_ALIGN = [/^(?:start|end|center|stretch|baseline|space-between|space-around|space-evenly|inherit)$/i];
// Gradients are allowed, but url()/expression()/javascript: can never reach the output.
const SAFE_BACKGROUND = [
    /^#[0-9a-fA-F]{3,8}$/,
    /^(?:transparent|inherit|[a-zA-Z]{3,20})$/,
    /^(?!.*(?:url\s*\(|expression|javascript:))linear-gradient\([a-zA-Z0-9#(),.%+\-\s]+\)$/i,
];
/** Strict allow-list sanitizer. Scripts, event handlers and executable URLs are removed. */
export function sanitizeCustomHtml(input) {
    if (!input?.trim())
        return '';
    const sanitized = sanitizeHtml(input, {
        allowedTags: ['div', 'span', 'p', 'strong', 'b', 'em', 'i', 'u', 'small', 'br', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'img'],
        allowedAttributes: {
            img: ['src', 'alt', 'width', 'height'],
        },
        allowedSchemes: ['http', 'https'],
        allowedSchemesAppliedToAttributes: ['src'],
        allowProtocolRelative: false,
        allowedStyles: {
            '*': {
                color: SAFE_COLOR,
                'background-color': SAFE_COLOR,
                background: SAFE_BACKGROUND,
                'font-size': SAFE_SIZE,
                'font-weight': SAFE_NUMBER,
                'font-family': [/^[a-zA-Z0-9\s,'"-]{1,60}$/],
                'line-height': SAFE_NUMBER,
                'text-align': SAFE_ALIGN,
                'text-transform': [/^(?:uppercase|lowercase|capitalize|none|inherit)$/i],
                'letter-spacing': SAFE_SIZE,
                'white-space': [/^(?:nowrap|normal|pre|pre-wrap|inherit)$/i],
                opacity: SAFE_NUMBER,
                display: SAFE_LAYOUT,
                'flex-direction': SAFE_DIRECTION,
                'justify-content': SAFE_ALIGN,
                'align-items': SAFE_ALIGN,
                gap: SAFE_SIZE,
                width: SAFE_SIZE,
                height: SAFE_SIZE,
                'max-width': SAFE_SIZE,
                'min-height': SAFE_SIZE,
                padding: [SAFE_SIZE[0]],
                'padding-top': SAFE_SIZE,
                'padding-bottom': SAFE_SIZE,
                'padding-left': SAFE_SIZE,
                'padding-right': SAFE_SIZE,
                margin: [SAFE_SIZE[0]],
                'margin-top': SAFE_SIZE,
                'margin-bottom': SAFE_SIZE,
                'border-radius': SAFE_SIZE,
                border: [/^(?!.*(?:url\s*\(|expression|javascript:))[a-zA-Z0-9#(),.%+\-\s]{1,80}$/i],
                'box-sizing': [/^(?:border-box|content-box|inherit)$/],
            },
        },
        disallowedTagsMode: 'discard',
    });
    return containsForbiddenHtml(sanitized) ? '' : sanitized;
}
export function getAdUnitId(doc) {
    return (doc.adsenseAdUnitId || doc.adsenseSlotId || '').trim();
}
/** Effective status derived from manual state + schedule, so dates always win. */
export function computeStatus(doc, now = new Date()) {
    if (now.getTime() > new Date(doc.endDate).getTime())
        return 'expired';
    if (doc.status === 'archived' || doc.status === 'paused')
        return doc.status;
    if (now.getTime() < new Date(doc.startDate).getTime())
        return 'scheduled';
    return 'active';
}
/** Persists scheduled/expired transitions. Safe to call repeatedly. */
export async function syncCampaignStatuses(now = new Date()) {
    await Ad.updateMany({ status: { $in: ['active', 'scheduled'] }, startDate: { $gt: now } }, { $set: { status: 'scheduled' } });
    await Ad.updateMany({ status: 'scheduled', startDate: { $lte: now }, endDate: { $gt: now } }, { $set: { status: 'active' } });
    await Ad.updateMany({ status: { $in: ['active', 'scheduled'] }, endDate: { $lte: now } }, { $set: { status: 'expired' } });
}
