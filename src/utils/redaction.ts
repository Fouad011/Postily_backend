export const AI_PII_PLACEHOLDER = '[DONNEE_PERSONNELLE]';

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const URL_RE = /\b(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|ma|net|org|io|fr|dev|me|ly|be|ch|co|edu|gov))\S*/gi;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:0[\s.-]?)?[567]\d(?:[\s.-]?\d){7,8}|\+\d{1,3}[\s.-]?\d(?:[\s.-]?\d){7,11}/g;
const LONG_DIGITS_RE = /\b\d(?:[\s.-]?\d){8,}\b/g;
const CIN_RE = /\b(?:cin|carte\s+nationale|n[°o]\s*identit[ée]|identifiant\s+national)[:#\s]*[A-Z0-9]{5,14}\b/gi;
const BIRTH_RE = /\b(?:n[eé]e?\s+le|date\s+de\s+naissance|born\s+on)[:#\s]*[\d/\-.]+/gi;
const ADDRESS_RE = /\b(?:rue|avenue|boulevard|bd|quartier|lotissement|r[ée]sidence|immeuble|route|place|all[ée]e)\b[^,;\n]{0,80}?\b\d{0,5}\b/gi;

const DETECTORS: Array<[string, RegExp]> = [
  ['email', EMAIL_RE],
  ['url', URL_RE],
  ['phone', PHONE_RE],
  ['long_digits', LONG_DIGITS_RE],
  ['cin', CIN_RE],
  ['birth_date', BIRTH_RE],
  ['address', ADDRESS_RE],
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeSecret(value: string): string {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function uniqueStrings(values: Array<unknown>): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const v of values) {
    if (typeof v !== 'string') continue;
    const trimmed = v.trim();
    if (trimmed.length < 2) continue;
    const key = normalizeSecret(trimmed);
    if (!seen.has(key)) {
      seen.add(key);
      list.push(trimmed);
    }
  }
  return list.sort((a, b) => b.length - a.length);
}

export function nameTokens(...values: Array<unknown>): string[] {
  const tokens: string[] = [];
  for (const v of values) {
    if (typeof v !== 'string') continue;
    for (const part of v.split(/[^A-Za-zÀ-ÿ\u0600-\u06FF]+/)) {
      if (part.length >= 3) tokens.push(part);
    }
  }
  return uniqueStrings(tokens);
}

export function redactText(text: string, secrets: string[] = [], tokens: string[] = []): string {
  if (typeof text !== 'string' || !text) return '';
  let out = text;
  for (const secret of uniqueStrings(secrets)) {
    out = out.replace(new RegExp(escapeRegex(secret), 'gi'), AI_PII_PLACEHOLDER);
  }
  for (const [, regex] of DETECTORS) {
    out = out.replace(new RegExp(regex.source, regex.flags), AI_PII_PLACEHOLDER);
  }
  for (const token of uniqueStrings(tokens)) {
    out = out.replace(new RegExp(`(?<![A-Za-zÀ-ÿ\\u0600-\\u06FF])${escapeRegex(token)}(?![A-Za-zÀ-ÿ\\u0600-\\u06FF])`, 'gi'), AI_PII_PLACEHOLDER);
  }
  return out.replace(new RegExp(`${escapeRegex(AI_PII_PLACEHOLDER)}(?:\\s*${escapeRegex(AI_PII_PLACEHOLDER)})+`, 'g'), AI_PII_PLACEHOLDER);
}

export function findResidualPii(text: string, secrets: string[] = [], tokens: string[] = []): string[] {
  const issues: string[] = [];
  const lower = normalizeSecret(text);
  for (const secret of uniqueStrings(secrets)) {
    if (lower.includes(normalizeSecret(secret))) issues.push('secret');
  }
  for (const [name, regex] of DETECTORS) {
    if (new RegExp(regex.source, regex.flags).test(text)) issues.push(name);
  }
  for (const token of uniqueStrings(tokens)) {
    if (new RegExp(`(?<![A-Za-zÀ-ÿ\\u0600-\\u06FF])${escapeRegex(token)}(?![A-Za-zÀ-ÿ\\u0600-\\u06FF])`, 'i').test(text)) issues.push('name');
  }
  return Array.from(new Set(issues));
}

export interface AIIdentity {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  birthDate?: string;
  cin?: string;
  photo?: string;
}

export type RedactionResult =
  | { ok: true; safe: Record<string, unknown>; issues: [] }
  | { ok: false; safe: Record<string, unknown>; issues: string[] };

function collectSecrets(profile: Record<string, any>, identity: AIIdentity): string[] {
  return uniqueStrings([
    identity.name, identity.email, identity.phone, identity.address, identity.birthDate, identity.cin, identity.photo,
    profile.fullName, profile.email, profile.phone, profile.address, profile.linkedIn, profile.portfolio,
    profile.birthDate, profile.cin, profile.photo,
  ]);
}

export function redactProfileForAi(profile: Record<string, any>, identity: AIIdentity = {}): RedactionResult {
  const secrets = collectSecrets(profile, identity);
  const tokens = nameTokens(identity.name, profile.fullName);
  const clean = (value: unknown): any => {
    if (typeof value === 'string') return redactText(value, secrets, tokens);
    if (Array.isArray(value)) return value.map(clean);
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) out[k] = clean(v);
      return out;
    }
    return value;
  };

  const safe: Record<string, unknown> = {
    professionalTitle: clean(profile.professionalTitle || ''),
    preferredCity: clean(profile.location || ''),
    summary: clean(profile.summary || ''),
    skills: clean(profile.skills || []),
    personalSkills: clean(profile.personalSkills || []),
    languages: clean(profile.languages || []),
    education: clean((profile.education || []).map((e: any) => ({
      degree: e?.degree || '', school: e?.school || '', startDate: e?.startDate || '', endDate: e?.endDate || '', description: e?.description || '',
    }))),
    experience: clean((profile.experience || []).map((e: any) => ({
      title: e?.title || '', company: e?.company || '', startDate: e?.startDate || '', endDate: e?.endDate || '', description: e?.description || '',
    }))),
    certifications: clean(profile.certifications || []),
    projects: clean((profile.projects || []).map((p: any) => ({ name: p?.name || '', description: p?.description || '' }))),
    interests: clean(profile.interests || ''),
  };

  const issues = findResidualPii(JSON.stringify(safe), secrets, tokens);
  return issues.length ? { ok: false, safe, issues } : { ok: true, safe, issues: [] };
}
