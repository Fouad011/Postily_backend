import fs from 'fs';
import { PDFParse } from 'pdf-parse';
import { UserCv } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import { cvSourceHash } from './cvProcessing.service.js';
export async function extractPdfText(filePath) {
    const buf = await fs.promises.readFile(filePath);
    const parser = new PDFParse({ data: buf });
    try {
        const data = await parser.getText();
        return (data.text || '')
            .replace(/\r\n/g, '\n')
            .replace(/[ \t]+/g, ' ')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    }
    finally {
        await parser.destroy();
    }
}
export function heuristicExtract(text) {
    const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const phoneMatch = text.match(/(\+?\d[\d\s().-]{7,}\d)/);
    const linkedInMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[A-Za-z0-9_\-/%]+/i);
    const portfolioMatch = text.match(/https?:\/\/[^\s]+/i);
    const addressMatch = text.match(/\b(?:rue|avenue|av\.|boulevard|bd|quartier|lotissement|r[ée]sidence|immeuble|route|place|all[ée]e|hay|secteur)\b[^\n|]{3,80}/i);
    const lines = text.split(/\n|\r/).map((s) => s.trim()).filter(Boolean);
    const firstLine = lines[0] || '';
    const looksLikeName = lines.length > 1
        && firstLine.length >= 4
        && firstLine.length <= 60
        && !/[@\d:/|]/.test(firstLine)
        && !/^(cv|curriculum|resume|résumé|profil|contact|summary)\b/i.test(firstLine)
        && /^[A-Za-zÀ-ÿ]+(?:[\s'-][A-Za-zÀ-ÿ]+){1,3}$/.test(firstLine);
    const section = (names) => {
        const idx = lines.findIndex((l) => names.some((n) => l.toLowerCase().includes(n)));
        if (idx < 0)
            return [];
        const out = [];
        for (let i = idx + 1; i < lines.length && out.length < 20; i++) {
            const l = lines[i];
            if (/^(experience|expérience|education|formation|competences|compétences|skills|langues|languages|certifications|projets|projects|interets|intérêts|profil|summary)/i.test(l))
                break;
            out.push(l);
        }
        return out;
    };
    const skills = section(['compétences', 'competences', 'skills']).join(',').split(/[,•|]/).map((s) => s.trim()).filter((s) => s.length > 1 && s.length < 60).slice(0, 20);
    const langLines = section(['langues', 'languages']);
    const languages = langLines.map((l) => { const m = l.split(/[-–:]/).map((x) => x.trim()); return { language: m[0] || l, level: m[1] || '' }; }).filter((l) => l.language).slice(0, 10);
    return {
        fullName: looksLikeName ? firstLine : '',
        email: emailMatch?.[0] || '',
        phone: phoneMatch?.[0] || '',
        address: addressMatch?.[0]?.trim() || '',
        location: '',
        linkedIn: linkedInMatch?.[0] || '',
        portfolio: portfolioMatch && !/linkedin\.com/i.test(portfolioMatch[0]) ? portfolioMatch[0] : '',
        professionalTitle: '',
        summary: lines.slice(0, 4).join(' ').slice(0, 700),
        education: [],
        experience: [],
        skills,
        personalSkills: [],
        languages,
        certifications: [],
        projects: [],
        interests: '',
        otherInformation: '',
        rawPreview: text.slice(0, 4000),
    };
}
export async function getActiveCv(userId) {
    return UserCv.findOne({ user: userId, isActive: true }).sort({ version: -1, createdAt: -1 });
}
export async function createOrReplaceCv(userId, payload, file) {
    const current = await getActiveCv(userId);
    const version = (current?.version || 0) + 1;
    let extractedText = current?.extractedText || '';
    let aiExtracted = current?.aiExtracted || undefined;
    if (file) {
        const oldPath = current?.originalPdf?.storagePath;
        if (oldPath && oldPath !== file.storagePath && fs.existsSync(oldPath)) {
            try {
                await fs.promises.unlink(oldPath);
            }
            catch { /* ignore */ }
        }
        try {
            extractedText = await extractPdfText(file.storagePath);
            aiExtracted = heuristicExtract(extractedText);
        }
        catch {
            // keep upload even if extraction fails; user can fill manually
            extractedText = extractedText || '';
        }
    }
    const normLang = (v) => Array.isArray(v) ? v.map((x) => typeof x === 'string' ? ({ language: x, level: '' }) : ({ language: x?.language || x?.name || '', level: x?.level || '' })).filter((x) => x.language) : [];
    const normCert = (v) => Array.isArray(v) ? v.map((x) => typeof x === 'string' ? ({ title: x, issuer: '', date: '' }) : ({ title: x?.title || x?.name || '', issuer: x?.issuer || x?.organization || '', date: x?.date || x?.year || '' })).filter((x) => x.title) : [];
    const normStr = (v) => Array.isArray(v) ? v.map((x) => String(x || '').trim()).filter(Boolean) : [];
    const base = current?.toObject?.() || {};
    const local = file && aiExtracted ? aiExtracted : {};
    const fields = {
        fullName: payload.fullName ?? base.fullName ?? local.fullName ?? '',
        email: payload.email ?? base.email ?? local.email ?? '',
        phone: payload.phone ?? base.phone ?? local.phone ?? '',
        address: payload.address ?? base.address ?? local.address ?? '',
        location: payload.location ?? base.location ?? local.location ?? '',
        linkedIn: payload.linkedIn ?? base.linkedIn ?? local.linkedIn ?? '',
        portfolio: payload.portfolio ?? base.portfolio ?? local.portfolio ?? '',
        professionalTitle: payload.professionalTitle ?? base.professionalTitle ?? local.professionalTitle ?? '',
        summary: payload.summary ?? base.summary ?? local.summary ?? '',
        education: payload.education ?? base.education ?? local.education ?? [],
        experience: payload.experience ?? base.experience ?? local.experience ?? [],
        skills: normStr(payload.skills ?? base.skills ?? local.skills ?? []),
        personalSkills: normStr(payload.personalSkills ?? base.personalSkills ?? local.personalSkills ?? []),
        languages: normLang(payload.languages ?? base.languages ?? local.languages ?? []),
        certifications: normCert(payload.certifications ?? base.certifications ?? local.certifications ?? []),
        projects: payload.projects ?? base.projects ?? local.projects ?? [],
        interests: payload.interests ?? base.interests ?? local.interests ?? '',
        otherInformation: payload.otherInformation ?? base.otherInformation ?? local.otherInformation ?? '',
        originalPdf: file ? { ...file, uploadedAt: new Date() } : (current?.originalPdf || undefined),
        extractedText,
        aiExtracted,
        aiProfileHash: '',
        processingStatus: 'pending',
        processingError: '',
        isActive: true,
        version,
    };
    if (current) {
        // Update the single active CV document in place instead of creating duplicate usercvs rows
        Object.assign(current, fields);
        current.contentHash = cvSourceHash(current);
        await current.save();
        return current;
    }
    const doc = await UserCv.create({
        user: userId,
        ...fields,
    });
    doc.contentHash = cvSourceHash(doc);
    await doc.save();
    return doc;
}
export async function deleteCv(userId) {
    const cv = await getActiveCv(userId);
    if (!cv)
        throw new AppError('CV not found', 404);
    cv.isActive = false;
    await cv.save();
    // optionally remove file
    const p = cv.originalPdf?.storagePath;
    if (p && fs.existsSync(p)) {
        try {
            await fs.promises.unlink(p);
        }
        catch { /* ignore */ }
    }
    return { ok: true };
}
