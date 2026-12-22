import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Announcement, Organization, Category, CityRegion } from '../models/index.js';
function parseCsv(content) {
    const input = content.replace(/^\uFEFF/, '');
    const rows = [];
    let current = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (inQuotes) {
            if (ch === '"') {
                if (input[i + 1] === '"') {
                    field += '"';
                    i++;
                }
                else {
                    inQuotes = false;
                }
            }
            else {
                field += ch;
            }
        }
        else {
            if (ch === '"')
                inQuotes = true;
            else if (ch === ',') {
                current.push(field);
                field = '';
            }
            else if (ch === '\n' || ch === '\r') {
                if (ch === '\r' && input[i + 1] === '\n')
                    i++;
                current.push(field);
                field = '';
                if (current.length > 1 || (current.length === 1 && current[0] !== ''))
                    rows.push(current);
                current = [];
            }
            else {
                field += ch;
            }
        }
    }
    if (field.length > 0 || current.length > 0) {
        current.push(field);
        if (current.length > 1 || (current.length === 1 && current[0] !== ''))
            rows.push(current);
    }
    if (rows.length === 0)
        return [];
    const headers = rows[0].map((h) => h.trim());
    return rows.slice(1).map((cols) => {
        const obj = {};
        headers.forEach((h, idx) => { obj[h] = (cols[idx] ?? '').trim(); });
        return obj;
    });
}
function slugify(input) {
    return input.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
}
async function uniqueSlug(model, base) {
    const clean = slugify(base) || `item-${Date.now()}`;
    let candidate = clean;
    let suffix = 1;
    while (await model.exists({ slug: candidate })) {
        candidate = `${clean}-${suffix++}`;
    }
    return candidate;
}
const norm = (v) => (v || '').trim().toLowerCase();
async function applyArabicOrgName(org, nameAr) {
    const ar = (nameAr || '').trim();
    if (!ar || !org?._id || (org.name?.ar && org.name.ar !== org.name?.fr))
        return;
    await Organization.updateOne({ _id: org._id }, { $set: { 'name.ar': ar } });
}
async function resolveOrg(name, slugHint, nameAr) {
    const cleanName = (name || '').trim();
    const cleanSlug = (slugHint || '').trim();
    if (cleanSlug) {
        const bySlug = await Organization.findOne({ slug: cleanSlug });
        if (bySlug) {
            await applyArabicOrgName(bySlug, nameAr);
            return bySlug._id;
        }
    }
    if (cleanName) {
        const all = await Organization.find().select('name slug').lean();
        const low = norm(cleanName);
        const match = all.find((o) => { const fr = norm(o.name?.fr || ''); const ar = norm(o.name?.ar || ''); return fr === low || ar === low || (low.length > 4 && (fr.includes(low) || low.includes(fr))); });
        if (match) {
            await applyArabicOrgName(match, nameAr);
            return match._id;
        }
        const created = await Organization.create({ name: { fr: cleanName, ar: (nameAr || '').trim() || cleanName }, slug: await uniqueSlug(Organization, cleanSlug || cleanName), type: 'public_office', logo: '', website: '', description: { fr: '', ar: '' }, city: '', featured: false });
        return created._id;
    }
    return null;
}
async function resolveCity(name, slugHint) {
    const cleanName = (name || '').trim();
    const cleanSlug = (slugHint || '').trim();
    if (cleanSlug) {
        const bySlug = await CityRegion.findOne({ slug: cleanSlug }).select('_id').lean();
        if (bySlug)
            return bySlug._id;
    }
    if (cleanName) {
        const low = norm(cleanName);
        const all = await CityRegion.find().select('cityName regionName slug').lean();
        const match = all.find((r) => { const fr = norm(r.cityName?.fr || ''); const reg = norm(r.regionName?.fr || ''); return fr === low || reg === low || (fr && low.includes(fr)) || (reg && low.includes(reg)); });
        if (match)
            return match._id;
    }
    const rabat = await CityRegion.findOne({ slug: 'rabat' }).select('_id').lean();
    if (rabat)
        return rabat._id;
    const first = await CityRegion.findOne().select('_id').lean();
    return first?._id ?? null;
}
async function resolveCategory(name, slugHint) {
    const cleanName = (name || '').trim();
    const cleanSlug = (slugHint || '').trim();
    if (cleanSlug) {
        const bySlug = await Category.findOne({ slug: cleanSlug }).select('_id').lean();
        if (bySlug)
            return bySlug._id;
    }
    if (cleanName) {
        const low = norm(cleanName);
        const all = await Category.find().select('name slug').lean();
        const match = all.find((c) => { const fr = norm(c.name?.fr || ''); return fr === low || (fr && (low.includes(fr) || fr.includes(low))); });
        if (match)
            return match._id;
    }
    const first = await Category.findOne({ slug: 'administration-publique' }).select('_id').lean();
    return first?._id ?? (await Category.findOne().select('_id').lean())?._id ?? null;
}
function parseDate(value) { const v = (value || '').trim(); if (!v)
    return undefined; const d = new Date(v); return Number.isNaN(d.getTime()) ? undefined : d; }
async function main() {
    const file = process.argv[2];
    if (!file)
        throw new Error('Usage: tsx src/scripts/import-csv.ts <file.csv>');
    const content = fs.readFileSync(path.resolve(file), 'utf8');
    const rows = parseCsv(content);
    console.log(`Rows: ${rows.length}`);
    await mongoose.connect(env.MONGODB_URI);
    console.log('[MongoDB] Connected');
    let inserted = 0, updated = 0, skipped = 0, errors = 0;
    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        try {
            const titleFr = (row.title_fr || '').trim();
            const titleAr = (row.title_ar || titleFr).trim();
            if (!titleFr) {
                skipped++;
                continue;
            }
            const orgId = await resolveOrg(row.organization || '', row.organization_slug || '', row.organization_ar || '');
            const cityId = await resolveCity(row.cityRegion || '', row.cityRegion_slug || '');
            const sectorId = await resolveCategory(row.sector || '', row.sector_slug || '');
            if (!orgId || !cityId || !sectorId) {
                skipped++;
                console.log('SKIP row', i + 2, 'missing ref');
                continue;
            }
            const type = row.type || 'concours';
            const payload = {
                title: { fr: titleFr, ar: titleAr },
                type: ['job', 'concours', 'internship', 'result', 'guide'].includes(type) ? type : 'concours',
                organization: orgId, cityRegion: cityId, sector: sectorId,
                diplomaLevel: ['none', 'bac', 'bac2', 'bac3', 'bac5', 'doctorat'].includes(row.diplomaLevel) ? row.diplomaLevel : 'bac3',
                contractType: ['cdi', 'cdd', 'anapec', 'stage', 'freelance', 'fonction_publique', 'other'].includes(row.contractType) ? row.contractType : 'fonction_publique',
                numberOfPositions: Math.max(1, parseInt(row.numberOfPositions || '1', 10) || 1),
                publicationDate: parseDate(row.publicationDate) || new Date(),
                deadlineDate: parseDate(row.deadlineDate),
                examDate: parseDate(row.examDate),
                description: { fr: (row.description_fr || titleFr).trim(), ar: (row.description_ar || row.description_fr || titleAr).trim() },
                requirements: { fr: (row.requirements_fr || '').trim(), ar: (row.requirements_ar || '').trim() },
                howToApply: { fr: (row.howToApply_fr || '').trim(), ar: (row.howToApply_ar || '').trim() },
                officialLink: (row.officialLink || '').trim(),
                source: (row.source || 'csv-import').trim(),
                status: ['draft', 'published', 'expired'].includes(row.status) ? row.status : 'draft',
                featured: ['1', 'true', 'yes', 'oui'].includes((row.featured || '').toLowerCase()),
                tags: (row.tags || '').split(/[|;,]/).map(t => t.trim()).filter(Boolean),
            };
            const rowSlug = (row.slug || '').trim();
            if (rowSlug)
                payload.slug = rowSlug;
            const existingId = (row.id || '').trim();
            if (existingId && /^[a-fA-F0-9]{24}$/.test(existingId)) {
                const u = await Announcement.findByIdAndUpdate(existingId, { $set: payload }, { new: true });
                if (u) {
                    updated++;
                    continue;
                }
            }
            if (payload.officialLink) {
                const ex = await Announcement.findOne({ officialLink: payload.officialLink }).select('_id').lean();
                if (ex) {
                    await Announcement.findByIdAndUpdate(ex._id, { $set: payload });
                    updated++;
                    console.log('UPDATED (officialLink):', titleFr.slice(0, 80));
                    continue;
                }
            }
            const slug = (row.slug || '').trim() || await uniqueSlug(Announcement, titleFr);
            const exSlug = await Announcement.findOne({ slug }).select('_id').lean();
            if (exSlug) {
                await Announcement.findByIdAndUpdate(exSlug._id, { $set: payload });
                updated++;
                console.log('UPDATED (slug):', titleFr.slice(0, 80));
                continue;
            }
            await Announcement.create({ ...payload, slug });
            inserted++;
            console.log('INSERTED:', titleFr.slice(0, 80));
        }
        catch (e) {
            errors++;
            console.log('ERROR row', i + 2, e?.message || e);
        }
    }
    console.log(JSON.stringify({ inserted, updated, skipped, errors }));
    await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
