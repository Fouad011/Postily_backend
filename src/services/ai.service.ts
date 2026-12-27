import { z } from 'zod';
import { getAiGenerationConfig } from './settings.service.js';
import { generateWithProvider } from './ai/adapters.js';
import { redactProfileForAi, redactText } from '../utils/redaction.js';
import { AppError } from '../middleware/errorHandler.js';

type CvProfile = {
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  professionalTitle?: string;
  summary?: string;
  skills?: string[];
  personalSkills?: string[];
  languages?: Array<string | { language?: string; level?: string }>;
  education?: Array<{ degree?: string; school?: string; startDate?: string; endDate?: string; description?: string }>;
  experience?: Array<{ title?: string; company?: string; startDate?: string; endDate?: string; description?: string }>;
  certifications?: Array<string | { title?: string; issuer?: string; date?: string }>;
  projects?: Array<{ name?: string; description?: string; link?: string }>;
  interests?: string;
  linkedIn?: string;
  portfolio?: string;
  address?: string;
  otherInformation?: string;
};

function asTextList(items?: Array<string | Record<string, unknown>>): string[] {
  return (items || []).map((x) => typeof x === 'string' ? x : Object.values(x || {}).filter((v) => typeof v === 'string').join(' '));
}

type JobOffer = {
  title?: string;
  organization?: string;
  location?: string;
  description?: string;
  requirements?: string;
  diplomaLevel?: string;
  type?: string;
};

export type MatchResult = { score: number; reasons: string[]; missing: string[] };
export type GeneratedEmail = { subject: string; body: string; language: 'fr' | 'ar' };

const aiEmailSchema = z.object({
  subject: z.string().trim().min(1).max(300),
  body: z.string().trim().min(1).max(20000),
  language: z.enum(['fr', 'ar']).optional(),
});

function normalize(text: string) {
  return (text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function tokenize(text: string) {
  return normalize(text).split(/[^a-z0-9\u0600-\u06FF+]+/).filter((t) => t.length > 2);
}

export function scoreCvAgainstOffer(cv: CvProfile, offer: JobOffer): MatchResult {
  const cvText = normalize([
    cv.fullName, cv.professionalTitle, cv.summary, cv.location, cv.address, cv.interests, cv.otherInformation,
    ...(cv.skills || []), ...(cv.personalSkills || []), ...asTextList(cv.languages as any), ...asTextList(cv.certifications as any),
    ...(cv.projects || []).map((p) => `${p.name} ${p.description}`),
    ...(cv.education || []).map((e) => `${e.degree} ${e.school} ${e.description}`),
    ...(cv.experience || []).map((e) => `${e.title} ${e.company} ${e.description}`),
  ].join(' '));
  const offerText = normalize([offer.title, offer.organization, offer.location, offer.description, offer.requirements, offer.diplomaLevel, offer.type].join(' '));
  const offerTokens = Array.from(new Set(tokenize(offerText))).slice(0, 60);
  const matched: string[] = [];
  const missing: string[] = [];
  for (const t of offerTokens) {
    if (cvText.includes(t)) matched.push(t); else missing.push(t);
  }
  const keywordScore = offerTokens.length ? (matched.length / offerTokens.length) * 100 : 50;
  let score = Math.round(Math.max(10, Math.min(98, keywordScore * 0.7 + 30)));
  // location bonus
  if (cv.location && offer.location && normalize(offer.location).includes(normalize(cv.location))) score = Math.min(99, score + 5);
  const reasons: string[] = [];
  if (matched.length) reasons.push(`Mots-clés correspondants: ${matched.slice(0, 8).join(', ')}`);
  if (cv.professionalTitle && offer.title && normalize(offer.title).split(/\s+/).some((w) => normalize(cv.professionalTitle || '').includes(w))) reasons.push('Intitulé professionnel cohérent avec l’offre.');
  if (cv.experience?.length) reasons.push('Expérience présente dans le CV.');
  if (cv.education?.length) reasons.push('Formation présente dans le CV.');
  if (reasons.length === 0) reasons.push('Correspondance partielle basée sur le contenu du CV.');
  return { score, reasons, missing: missing.slice(0, 8) };
}

function localSignature(cv: CvProfile, language: 'fr' | 'ar'): string {
  const name = cv.fullName || (language === 'ar' ? 'مرشح' : 'Candidat');
  const phone = cv.phone ? `\n${cv.phone}` : '';
  const email = cv.email ? `\n${cv.email}` : '';
  return `${name}${phone}${email}`;
}

function deterministicFallback(offer: JobOffer, language: 'fr' | 'ar'): GeneratedEmail {
  const title = offer.title || (language === 'ar' ? 'المنصب' : 'le poste');
  const org = offer.organization ? (language === 'ar' ? ` ${offer.organization}` : ` au sein de ${offer.organization}`) : '';
  const subject = language === 'ar' ? `ترشح لمنصب ${title}` : `Candidature au poste de ${title}`;
  const body = language === 'ar'
    ? `السلام عليكم،\n\nأتقدم بترشيحي لمنصب ${title}${org}.\n\nالرجاء الاطلاع على سيرتي الذاتية m\\'arcelle.\n\nAvec les v\\'euillies,,\n{{SIGNATURE}}`
    : `Bonjour,\n\nJe me permets de vous adresser ma candidature pour le poste de ${title}${org}.\n\nVous trouverez mon CV en pièce jointe pour plus de détails sur mon parcours.\n\nCordialement,\n{{SIGNATURE}}`;
  return { subject, body, language };
}

export { deterministicFallback };

export async function generateApplicationEmail(cv: CvProfile, offer: JobOffer, language: 'fr' | 'ar' = 'fr'): Promise<GeneratedEmail> {
  const redacted = redactProfileForAi(cv as Record<string, unknown>);
  if (!redacted.ok) {
    throw new AppError('Certaines informations personnelles n’ont pas pu être masquées. Vérifiez votre CV avant de continuer.', 400);
  }
  const safeOffer = {
    title: redactText(offer.title || ''),
    organization: redactText(offer.organization || ''),
    location: redactText(offer.location || ''),
    description: redactText(offer.description || ''),
    requirements: redactText(offer.requirements || ''),
    diplomaLevel: redactText(offer.diplomaLevel || ''),
    type: redactText(offer.type || ''),
  };
  const facts = JSON.stringify({ cv: redacted.safe, offer: safeOffer }, null, 2);
  const config = await getAiGenerationConfig('email_generation');
  const userPrompt = `Langue requise: ${language}. Bascule-toi UNIQUEMENT sur les faits suivants (déjà anonymisés). N'invente aucune qualification, expérience, certification ou information sur l'entreprise. N'écris aucun nom, email, téléphone, adresse ou lien personnel. Termine le corps par {{SIGNATURE}}. Retourne uniquement un JSON valide de la forme {"subject":"...","body":"...","language":"${language}"}.\n\nFaits:\n${facts}`;

  let parsed: z.infer<typeof aiEmailSchema> | null = null;
  try {
    const raw = await generateWithProvider({
      provider: config.provider,
      model: config.model,
      systemPrompt: config.systemPrompt,
      userPrompt,
      temperature: 0.4,
      timeoutMs: config.timeoutMs,
    });
    const candidate = aiEmailSchema.safeParse(JSON.parse(raw.text.replace(/```json|```/g, '').trim()));
    if (candidate.success) parsed = candidate.data;
  } catch {
    parsed = null;
  }

  const email = parsed || deterministicFallback(offer, language);
  const signature = localSignature(cv, language);
  const body = email.body.includes('{{SIGNATURE}}')
    ? email.body.replace('{{SIGNATURE}}', signature)
    : `${email.body}\n\n${signature}`;
  return { subject: email.subject, body: body.slice(0, 20000), language };
}
