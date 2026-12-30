import crypto from 'crypto';
import { z } from 'zod';
import { User, UserCv } from '../models/index.js';
import { hasValidConsent } from '../config/consent.js';
import { findResidualPii, nameTokens, redactProfileForAi, redactText } from '../utils/redaction.js';
import { getAiGenerationConfig } from './settings.service.js';
import { generateWithProvider } from './ai/adapters.js';
import { heuristicExtract } from './cv.service.js';
import { AppError } from '../middleware/errorHandler.js';
import { logError } from '../utils/errorLog.js';
const LANGUAGE_LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'native']);
const LANG_MAX = 12;
const LIST_MAX = 20;
const zStr = z.preprocess((v) => (typeof v === 'string' ? v : ''), z.string().trim());
const zObjArr = (item) => z.preprocess((v) => (Array.isArray(v) ? v : []), z.array(item));
const aiProfileSchema = z.object({
    title: zStr,
    skills: z.preprocess((v) => (Array.isArray(v) ? v : []), z.array(zStr)),
    experiences: zObjArr(z.object({
        title: zStr,
        company: zStr,
        startDate: zStr,
        endDate: zStr,
        description: zStr,
    })),
    education: zObjArr(z.object({
        degree: zStr,
        school: zStr,
        startDate: zStr,
        endDate: zStr,
        description: zStr,
    })),
    languages: zObjArr(z.object({
        language: zStr,
        level: zStr,
    })),
    certifications: zObjArr(z.object({
        title: zStr,
        issuer: zStr,
        date: zStr,
    })),
    level: zStr,
    preferredCity: zStr,
});
export function computeCvContentHash(input) {
    const canonical = JSON.stringify({
        text: String(input.extractedText || '').trim(),
        pdf: input.pdf ? { name: input.pdf.name || '', size: input.pdf.size || 0 } : null,
        profile: input.profile || null,
    });
    return crypto.createHash('sha256').update(canonical).digest('hex');
}
export function cvSourceHash(cv) {
    return computeCvContentHash({
        extractedText: cv.extractedText,
        pdf: cv.originalPdf ? { name: cv.originalPdf.name, size: cv.originalPdf.size } : undefined,
        profile: redactProfileForAi(cv.toObject ? cv.toObject() : cv).safe,
    });
}
function normalizeLevel(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s)
        return '';
    if (['langue maternelle', 'maternelle', 'native', 'natif', 'mother tongue'].includes(s))
        return 'native';
    const match = s.match(/\b(a1|a2|b1|b2|c1|c2)\b/i);
    return match ? match[1].toUpperCase() : '';
}
function identityFromCvAndUser(cv, user) {
    return {
        name: user.name || cv.fullName,
        email: user.email || cv.email,
        phone: user.phone || cv.phone,
        address: cv.address,
        birthDate: cv.birthDate,
        cin: cv.cin,
        photo: cv.photo,
    };
}
async function extractStructuredProfile(cv, user) {
    const identity = identityFromCvAndUser(cv, user);
    const secrets = [identity.name, identity.email, identity.phone, identity.address, identity.birthDate, identity.cin, identity.photo, cv.linkedIn, cv.portfolio]
        .filter((s) => typeof s === 'string' && Boolean(s));
    const tokens = nameTokens(identity.name, cv.fullName);
    const safeText = redactText(cv.extractedText || '', secrets, tokens);
    const redactedFields = redactProfileForAi(cv.toObject ? cv.toObject() : cv, identity);
    const issues = findResidualPii(safeText, secrets, tokens);
    if (!redactedFields.ok || issues.length > 0) {
        throw new AppError('Certaines informations personnelles n’ont pas pu être masquées. Vérifiez votre CV avant de relancer l’analyse.', 400);
    }
    const config = await getAiGenerationConfig('cv_processing');
    const facts = JSON.stringify({
        cv_anonymise: redactedFields.safe,
        texte_cv_anonymise: safeText.slice(0, 12000),
    }, null, 2);
    const userPrompt = `Extrais UNIQUEMENT les faits présents dans ce CV anonymisé. N'invente aucune compétence, expérience, formation, certification, niveau de langue ou ville. Pour les niveaux de langue, utilise uniquement A1, A2, B1, B2, C1, C2, native ou une chaîne vide. Retourne uniquement un JSON valide de la forme : {"title":"","skills":[],"experiences":[{"title":"","company":"","startDate":"","endDate":"","description":""}],"education":[{"degree":"","school":"","startDate":"","endDate":"","description":""}],"languages":[{"language":"","level":""}],"certifications":[{"title":"","issuer":"","date":""}],"level":"","preferredCity":""}.\n\nFaits:\n${facts}`;
    let raw;
    try {
        const res = await generateWithProvider({
            provider: config.provider,
            model: config.model,
            systemPrompt: config.systemPrompt,
            userPrompt,
            temperature: 0.1,
            timeoutMs: config.timeoutMs,
        });
        raw = res.text;
    }
    catch (err) {
        const detail = err?.message || String(err);
        console.error('[cvProcessing] AI generation failed:', detail);
        await logError({
            source: 'cv_processing.ai',
            message: detail,
            code: err?.code || (err?.statusCode === 401 ? 'provider_unauthorized' : undefined),
            status: err?.statusCode,
            context: `provider=${config.provider} model=${config.model}`,
        });
        throw new AppError('L’analyse intelligente est indisponible pour le moment. Contactez l’administrateur ou complétez votre CV manuellement.', 502);
    }
    let parsed;
    try {
        parsed = aiProfileSchema.parse(JSON.parse(raw.replace(/```json|```/g, '').trim()));
    }
    catch (err) {
        const detail = err?.message || String(err);
        console.error('[cvProcessing] invalid AI JSON:', detail, 'raw=', raw.slice(0, 500));
        await logError({
            source: 'cv_processing.parse',
            message: detail,
            context: `provider=${config.provider} model=${config.model} raw=${raw.slice(0, 1200)}`,
        });
        throw new AppError('La réponse de l’analyse intelligente était invalide. Réessayez ou complétez votre CV manuellement.', 502);
    }
    const clean = (text) => redactText(text || '', secrets, tokens);
    const trim = (text, max) => clean(text).slice(0, max);
    const profile = {
        title: trim(parsed.title, 200),
        skills: parsed.skills.map((s) => trim(s, 120)).filter(Boolean).slice(0, LIST_MAX),
        experiences: parsed.experiences.slice(0, LIST_MAX).map((e) => ({
            title: trim(e.title, 200), company: trim(e.company, 200), startDate: trim(e.startDate, 40), endDate: trim(e.endDate, 40), description: trim(e.description, 2000),
        })),
        education: parsed.education.slice(0, LIST_MAX).map((e) => ({
            degree: trim(e.degree, 200), school: trim(e.school, 200), startDate: trim(e.startDate, 40), endDate: trim(e.endDate, 40), description: trim(e.description, 2000),
        })),
        languages: parsed.languages.slice(0, LANG_MAX).map((l) => ({ language: trim(l.language, 120), level: normalizeLevel(l.level) })).filter((l) => l.language),
        certifications: parsed.certifications.slice(0, LIST_MAX).map((c) => ({ title: trim(c.title, 200), issuer: trim(c.issuer, 200), date: trim(c.date, 60) })),
        level: trim(parsed.level, 120),
        preferredCity: trim(parsed.preferredCity, 120),
    };
    if (findResidualPii(JSON.stringify(profile), secrets, tokens).length > 0) {
        throw new AppError('Certaines informations personnelles n’ont pas pu être masquées. Vérifiez votre CV avant de relancer l’analyse.', 400);
    }
    return profile;
}
export async function processCvWithAi(cvId, userId) {
    const [cv, user] = await Promise.all([
        UserCv.findOne({ _id: cvId, user: userId, isActive: true }),
        User.findById(userId).lean(),
    ]);
    if (!cv)
        throw new AppError('CV introuvable', 404);
    if (!user || !hasValidConsent(user))
        throw new AppError('Consentement IA requis pour analyser votre CV.', 403);
    const sourceHash = cvSourceHash(cv);
    if (cv.processingStatus === 'ready' && cv.aiProfileHash === sourceHash && cv.aiProfile)
        return cv;
    await UserCv.updateOne({ _id: cv._id, user: userId, isActive: true }, { $set: { processingStatus: 'processing', contentHash: sourceHash, processingError: '' } });
    try {
        const aiProfile = await extractStructuredProfile(cv, user);
        const updated = await UserCv.findOneAndUpdate({ _id: cv._id, user: userId, isActive: true, contentHash: sourceHash }, { $set: { aiProfile, aiProfileHash: sourceHash, contentHash: sourceHash, processingStatus: 'ready', processingError: '' } }, { new: true });
        if (!updated)
            throw new AppError('Votre CV a été modifié pendant l’analyse. Veuillez relancer l’analyse.', 409);
        return updated;
    }
    catch (err) {
        const message = err instanceof AppError
            ? err.message
            : 'L’analyse IA a échoué. Vérifiez votre CV ou complétez-le manuellement.';
        await UserCv.updateOne({ _id: cv._id, user: userId, isActive: true }, { $set: { processingStatus: 'failed', processingError: message } });
        throw err instanceof AppError ? err : new AppError(message, 502);
    }
}
export async function ensureFreshAiProfile(userId) {
    const cv = await UserCv.findOne({ user: userId, isActive: true }).sort({ version: -1, createdAt: -1 });
    if (!cv)
        return null;
    const sourceHash = cvSourceHash(cv);
    if (cv.processingStatus === 'ready' && cv.aiProfileHash === sourceHash && cv.aiProfile)
        return cv;
    try {
        return await processCvWithAi(String(cv._id), userId);
    }
    catch {
        return cv;
    }
}
const aiCvFieldsSchema = z.object({
    professionalTitle: zStr,
    summary: zStr,
    location: zStr,
    skills: z.preprocess((v) => (Array.isArray(v) ? v : []), z.array(zStr)),
    personalSkills: z.preprocess((v) => (Array.isArray(v) ? v : []), z.array(zStr)),
    experience: zObjArr(z.object({
        title: zStr,
        company: zStr,
        location: zStr,
        startDate: zStr,
        endDate: zStr,
        current: z.preprocess((v) => Boolean(v), z.boolean()),
        description: zStr,
    })),
    education: zObjArr(z.object({
        degree: zStr,
        school: zStr,
        location: zStr,
        startDate: zStr,
        endDate: zStr,
        description: zStr,
    })),
    languages: zObjArr(z.object({
        language: zStr,
        level: zStr,
    })),
    certifications: zObjArr(z.object({
        title: zStr,
        issuer: zStr,
        date: zStr,
    })),
    projects: zObjArr(z.object({
        name: zStr,
        description: zStr,
        link: zStr,
    })),
    interests: zStr,
    otherInformation: zStr,
});
export function isAiProfileFresh(cv) {
    return cv.processingStatus === 'ready' && Boolean(cv.aiProfile) && cv.aiProfileHash === cvSourceHash(cv);
}
export async function extractCvFieldsWithAi(cvId, userId) {
    const [cv, user] = await Promise.all([
        UserCv.findOne({ _id: cvId, user: userId, isActive: true }),
        User.findById(userId).lean(),
    ]);
    if (!cv)
        throw new AppError('CV introuvable', 404);
    if (!user || !hasValidConsent(user))
        throw new AppError('Consentement IA requis pour extraire votre CV.', 403);
    if (!cv.extractedText?.trim())
        return { cv, extracted: cv.aiExtracted || null };
    const identity = identityFromCvAndUser(cv, user);
    const secrets = [identity.name, identity.email, identity.phone, identity.address, identity.birthDate, identity.cin, identity.photo, cv.linkedIn, cv.portfolio]
        .filter((s) => typeof s === 'string' && Boolean(s));
    const tokens = nameTokens(identity.name, cv.fullName);
    const safeText = redactText(cv.extractedText || '', secrets, tokens);
    if (findResidualPii(safeText, secrets, tokens).length > 0) {
        throw new AppError('Certaines informations personnelles n’ont pas pu être masquées avant l’extraction.', 400);
    }
    const config = await getAiGenerationConfig('cv_extraction');
    const userPrompt = `Extrais UNIQUEMENT les informations présentes dans ce texte de CV anonymisé pour pré-remplir les champs du formulaire. N'invente aucune donnée.
Pour le champ "summary", rédige un résumé professionnel amélioré, clair et valorisant, en français, en 2 à 4 phrases (60 à 100 mots, 900 caractères maximum) : poste actuel ou visé, expérience clé, compétences principales et objectif professionnel, uniquement à partir des faits présents dans le CV. N'invente aucune compétence, aucun chiffre ni aucune expérience. Si le CV ne contient pas assez d'éléments, laisse "summary" vide.
Retourne uniquement un JSON valide de la forme : {"professionalTitle":"","summary":"","location":"","skills":[],"personalSkills":[],"experience":[{"title":"","company":"","location":"","startDate":"","endDate":"","current":false,"description":""}],"education":[{"degree":"","school":"","location":"","startDate":"","endDate":"","description":""}],"languages":[{"language":"","level":""}],"certifications":[{"title":"","issuer":"","date":""}],"projects":[{"name":"","description":"","link":""}],"interests":"","otherInformation":""}.\n\nTexte CV anonymisé:\n${safeText.slice(0, 12000)}`;
    let raw;
    try {
        const res = await generateWithProvider({
            provider: config.provider,
            model: config.model,
            systemPrompt: config.systemPrompt,
            userPrompt,
            temperature: 0.1,
            timeoutMs: config.timeoutMs,
        });
        raw = res.text;
    }
    catch (err) {
        const detail = err?.message || String(err);
        console.error('[cvProcessing] extraction AI failed:', detail);
        await logError({
            source: 'cv_processing.extraction_ai',
            message: detail,
            code: err?.code || (err?.statusCode === 401 ? 'provider_unauthorized' : undefined),
            status: err?.statusCode,
            context: `provider=${config.provider} model=${config.model}`,
        });
        throw new AppError('L’extraction IA est momentanément indisponible.', 502);
    }
    let parsed;
    try {
        parsed = aiCvFieldsSchema.parse(JSON.parse(raw.replace(/```json|```/g, '').trim()));
    }
    catch (err) {
        const detail = err?.message || String(err);
        console.error('[cvProcessing] invalid extraction AI JSON:', detail, 'raw=', raw.slice(0, 500));
        await logError({
            source: 'cv_processing.extraction_parse',
            message: detail,
            context: `provider=${config.provider} model=${config.model} raw=${raw.slice(0, 1200)}`,
        });
        throw new AppError('La réponse de l’extraction IA était invalide.', 502);
    }
    const clean = (text) => redactText(text || '', secrets, tokens);
    const trim = (text, max) => clean(text).slice(0, max);
    const sanitized = {
        professionalTitle: trim(parsed.professionalTitle, 200),
        summary: trim(parsed.summary, 1000),
        location: trim(parsed.location, 120),
        skills: parsed.skills.map((s) => trim(s, 120)).filter(Boolean).slice(0, LIST_MAX),
        personalSkills: parsed.personalSkills.map((s) => trim(s, 120)).filter(Boolean).slice(0, 15),
        experience: parsed.experience.slice(0, LIST_MAX).map((e) => ({
            title: trim(e.title, 200), company: trim(e.company, 200), location: trim(e.location, 120),
            startDate: trim(e.startDate, 40), endDate: trim(e.endDate, 40), current: Boolean(e.current), description: trim(e.description, 2000),
        })).filter((e) => e.title || e.company),
        education: parsed.education.slice(0, LIST_MAX).map((e) => ({
            degree: trim(e.degree, 200), school: trim(e.school, 200), location: trim(e.location, 120),
            startDate: trim(e.startDate, 40), endDate: trim(e.endDate, 40), description: trim(e.description, 2000),
        })).filter((e) => e.degree || e.school),
        languages: parsed.languages.slice(0, LANG_MAX).map((l) => ({ language: trim(l.language, 120), level: normalizeLevel(l.level) })).filter((l) => l.language),
        certifications: parsed.certifications.slice(0, LIST_MAX).map((c) => ({ title: trim(c.title, 200), issuer: trim(c.issuer, 200), date: trim(c.date, 60) })).filter((c) => c.title),
        projects: parsed.projects.slice(0, LIST_MAX).map((p) => ({ name: trim(p.name, 200), description: trim(p.description, 2000), link: trim(p.link, 500) })).filter((p) => p.name),
        interests: trim(parsed.interests, 2000),
        otherInformation: trim(parsed.otherInformation, 2000),
    };
    if (findResidualPii(JSON.stringify(sanitized), secrets, tokens).length > 0) {
        throw new AppError('Certaines informations personnelles n’ont pas pu être masquées après extraction.', 400);
    }
    const localHeuristic = {
        ...heuristicExtract(cv.extractedText || ''),
        ...((cv.aiExtracted && typeof cv.aiExtracted === 'object') ? cv.aiExtracted : {}),
    };
    // Fill personal info strictly locally (never sent to AI) from PDF heuristics + user profile
    if (!cv.fullName)
        cv.fullName = localHeuristic.fullName || user.name || '';
    if (!cv.email)
        cv.email = localHeuristic.email || user.email || '';
    if (!cv.phone)
        cv.phone = localHeuristic.phone || user.phone || '';
    if (!cv.address && localHeuristic.address)
        cv.address = localHeuristic.address;
    if (!cv.location)
        cv.location = sanitized.location || user.location || '';
    if (!cv.linkedIn && localHeuristic.linkedIn)
        cv.linkedIn = localHeuristic.linkedIn;
    if (!cv.portfolio && localHeuristic.portfolio)
        cv.portfolio = localHeuristic.portfolio;
    const mergedExtracted = {
        ...localHeuristic,
        ...sanitized,
        fullName: cv.fullName || '',
        email: cv.email || '',
        phone: cv.phone || '',
        address: cv.address || '',
        location: cv.location || '',
        linkedIn: cv.linkedIn || '',
        portfolio: cv.portfolio || '',
    };
    // Pre-fill empty CV fields so the form is populated immediately
    const autoSummary = heuristicExtract(cv.extractedText || '').summary;
    if (!cv.professionalTitle && sanitized.professionalTitle)
        cv.professionalTitle = sanitized.professionalTitle;
    if ((!cv.summary || cv.summary === autoSummary) && sanitized.summary)
        cv.summary = sanitized.summary;
    if ((!cv.skills || cv.skills.length === 0) && sanitized.skills.length > 0)
        cv.skills = sanitized.skills;
    if ((!cv.personalSkills || cv.personalSkills.length === 0) && sanitized.personalSkills.length > 0)
        cv.personalSkills = sanitized.personalSkills;
    if ((!cv.experience || cv.experience.length === 0) && sanitized.experience.length > 0)
        cv.experience = sanitized.experience;
    if ((!cv.education || cv.education.length === 0) && sanitized.education.length > 0)
        cv.education = sanitized.education;
    if ((!cv.languages || cv.languages.length === 0) && sanitized.languages.length > 0)
        cv.languages = sanitized.languages;
    if ((!cv.certifications || cv.certifications.length === 0) && sanitized.certifications.length > 0)
        cv.certifications = sanitized.certifications;
    if ((!cv.projects || cv.projects.length === 0) && sanitized.projects.length > 0)
        cv.projects = sanitized.projects;
    if (!cv.interests && sanitized.interests)
        cv.interests = sanitized.interests;
    if (!cv.otherInformation && sanitized.otherInformation)
        cv.otherInformation = sanitized.otherInformation;
    cv.aiExtracted = mergedExtracted;
    cv.contentHash = cvSourceHash(cv);
    await cv.save();
    return { cv, extracted: mergedExtracted };
}
