import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Announcement, Organization, Category, CityRegion } from '../models/index.js';
function norm(value) {
    return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}
function slugify(value) {
    return norm(value).replace(/[^a-z0-9\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
}
async function uniqueSlug(model, base) {
    const clean = slugify(base) || `item-${Date.now()}`;
    let candidate = clean;
    let suffix = 2;
    while (await model.exists({ slug: candidate }))
        candidate = `${clean}-${suffix++}`;
    return candidate;
}
function parseDate(value) {
    const raw = String(value || '').trim();
    if (!raw)
        return undefined;
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? undefined : d;
}
function mapType(kind) {
    const v = norm(kind);
    if (v.includes('internship') || v.includes('stage'))
        return 'internship';
    if (v.includes('concours'))
        return 'concours';
    if (v.includes('resultat'))
        return 'result';
    return 'job';
}
function mapContract(kind, conditionsFr) {
    const v = norm(kind + ' ' + conditionsFr);
    if (v.includes('freelance'))
        return 'freelance';
    if (v.includes('internship') || v.includes('stage') || v.includes('pfe'))
        return 'stage';
    if (v.includes('cdd'))
        return 'cdd';
    if (v.includes('cdi'))
        return 'cdi';
    if (v.includes('anapec'))
        return 'anapec';
    return 'other';
}
function mapDiploma(value) {
    const v = norm(value);
    if (v.includes('doctorat') || v.includes('phd'))
        return 'doctorat';
    if (v.includes('bac+5') || v.includes('master') || v.includes('ingenieur') || v.includes('mba') || v.includes('cycle ingenieur') || v.includes("diplome d'ingenieur"))
        return 'bac5';
    if (v.includes('bac+4'))
        return 'bac5';
    if (v.includes('bac+3') || v.includes('licence') || v.includes('bachelor'))
        return 'bac3';
    if (v.includes('bac+2') || v.includes('dut') || v.includes('deust') || v.includes('technicien specialise'))
        return 'bac2';
    if (v === 'bac' || v.includes('baccalaureat') || v.includes('niveau bac'))
        return 'bac';
    return 'none';
}
function mapStatus(value) {
    const v = norm(value);
    if (v.includes('publish') || v.includes('publie'))
        return 'published';
    if (v.includes('expir'))
        return 'expired';
    return 'draft';
}
function parsePositions(value) {
    const n = parseInt(String(value || '').replace(/[^0-9]/g, ''), 10);
    return Number.isFinite(n) && n > 0 ? n : 1;
}
function parseCityRegion(raw) {
    const s = String(raw || '').trim();
    const m = s.match(/^(.+?)\s*\((.+?)\)\s*$/);
    if (m) {
        const city = m[1].trim();
        const region = m[2].trim();
        if (norm(city).startsWith('non precise'))
            return { city: 'Maroc', region: region || 'Maroc' };
        return { city, region };
    }
    if (!s || norm(s).startsWith('non precise'))
        return { city: 'Maroc', region: 'Maroc' };
    return { city: s, region: s };
}
function makeHowToApply(row) {
    const email = String(row['Contact email'] || '').trim();
    const subject = String(row['Email subject'] || '').trim();
    const link = String(row['Official application link'] || '').trim();
    const frParts = [];
    const arParts = [];
    if (email) {
        frParts.push(`Envoyer votre CV à : <a href="mailto:${email}">${email}</a>${subject ? ` (objet : <strong>${subject}</strong>)` : ''}.`);
        arParts.push(`يرجى إرسال السيرة الذاتية إلى: <a href="mailto:${email}">${email}</a>${subject ? ` (الموضوع: <strong>${subject}</strong>)` : ''}.`);
    }
    if (link) {
        frParts.push(`Lien officiel / candidature : <a href="${link}" target="_blank" rel="noopener noreferrer">${link}</a>`);
        arParts.push(`الرابط الرسمي / الترشح: <a href="${link}" target="_blank" rel="noopener noreferrer">${link}</a>`);
    }
    if (frParts.length === 0) {
        frParts.push("Consulter la source officielle de l'offre pour les modalités de candidature.");
        arParts.push('يرجى الرجوع إلى المصدر الرسمي للإعلان لمعرفة كيفية الترشح.');
    }
    return { fr: `<p>${frParts.join('<br/>')}</p>`, ar: `<p dir="rtl">${arParts.join('<br/>')}</p>` };
}
async function resolveOrganization(name, city, created) {
    const clean = String(name || '').trim();
    const key = norm(clean);
    const all = await Organization.find().select('name slug').lean();
    const match = all.find((o) => { const fr = norm(o.name?.fr || ''); const ar = norm(o.name?.ar || ''); return fr === key || ar === key || (key.length > 4 && (fr.includes(key) || key.includes(fr))); });
    if (match)
        return match._id;
    const slug = await uniqueSlug(Organization, clean || 'organisation');
    const doc = await Organization.create({ name: { fr: clean || 'Non précisée', ar: clean || 'غير محدد' }, slug, type: 'private_company', city: String(city || '').trim() });
    created.count++;
    return doc._id;
}
async function resolveCity(raw, created) {
    const { city, region } = parseCityRegion(raw);
    const keyCity = norm(city);
    const keyRegion = norm(region);
    const all = await CityRegion.find().select('cityName regionName slug').lean();
    const match = all.find((r) => { const cfr = norm(r.cityName?.fr || ''); const car = norm(r.cityName?.ar || ''); const rfr = norm(r.regionName?.fr || ''); return cfr === keyCity || car === keyCity || (keyCity !== 'maroc' && cfr && (keyCity.includes(cfr) || cfr.includes(keyCity))) || (keyRegion && rfr === keyRegion); });
    if (match)
        return match._id;
    const slug = await uniqueSlug(CityRegion, city || region || 'ville');
    const doc = await CityRegion.create({ regionCode: (slugify(region) || 'maroc').split('-')[0].toUpperCase().slice(0, 24), regionName: { fr: region, ar: region }, cityName: { fr: city, ar: city }, slug, isMajorCity: false, order: 999 });
    created.count++;
    return doc._id;
}
async function resolveCategory(name, created) {
    const clean = String(name || '').trim();
    const key = norm(clean);
    const all = await Category.find().select('name slug').lean();
    const match = all.find((c) => { const fr = norm(c.name?.fr || ''); const ar = norm(c.name?.ar || ''); return fr === key || ar === key || (key.length > 4 && fr && (key.includes(fr) || fr.includes(key))); });
    if (match)
        return match._id;
    const slug = await uniqueSlug(Category, clean || 'secteur');
    const doc = await Category.create({ name: { fr: clean || 'Autre', ar: clean || 'أخرى' }, slug, icon: 'briefcase', order: 999 });
    created.count++;
    return doc._id;
}
async function main() {
    const file = process.argv[2];
    if (!file)
        throw new Error('Usage: tsx src/scripts/import-offres-bilingues-xlsx.ts <rows.json> [--dry-run]');
    const dryRun = process.argv.includes('--dry-run');
    const rows = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
    console.log(`[Import] ${rows.length} rows from ${path.basename(file)}${dryRun ? ' (dry run)' : ''}`);
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 30000 });
    console.log('[Import] Connected to MongoDB');
    const stats = { inserted: 0, skippedDuplicates: 0, skippedEmpty: 0, organizationsCreated: 0, citiesCreated: 0, categoriesCreated: 0, errors: 0 };
    const createdOrg = { count: 0 };
    const createdCity = { count: 0 };
    const createdCat = { count: 0 };
    try {
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const titleFr = String(row['Title (French)'] || '').trim();
            const titleAr = String(row['Title (Arabic)'] || '').trim();
            const orgName = String(row['Organization'] || '').trim();
            const cityRaw = String(row['City / Region'] || '').trim();
            const sectorName = String(row['Sector'] || '').trim();
            const kind = String(row['Kind'] || '').trim();
            const sourceNote = String(row['Source / notes'] || '').trim();
            if (!titleFr || !orgName) {
                stats.skippedEmpty++;
                continue;
            }
            try {
                const type = mapType(kind);
                const orgForCheck = await Organization.findOne({ 'name.fr': orgName }).select('_id').lean();
                let duplicate = null;
                if (orgForCheck)
                    duplicate = await Announcement.findOne({ 'title.fr': titleFr, organization: orgForCheck._id, type }).select('_id slug').lean();
                if (!duplicate)
                    duplicate = await Announcement.findOne({ 'title.fr': titleFr, type }).select('_id slug').lean();
                if (duplicate) {
                    stats.skippedDuplicates++;
                    console.log(`SKIP duplicate: ${titleFr}`);
                    continue;
                }
                const baseSlug = slugify(titleFr) || `offre-${i + 1}`;
                const slug = dryRun ? baseSlug : await uniqueSlug(Announcement, baseSlug);
                if (dryRun) {
                    console.log(`WOULD INSERT [${mapStatus(String(row['Status'] || ''))}] ${titleFr}`);
                    stats.inserted++;
                    continue;
                }
                const orgId = await resolveOrganization(orgName, parseCityRegion(cityRaw).city, createdOrg);
                const cityId = await resolveCity(cityRaw || 'Maroc', createdCity);
                const sectorId = await resolveCategory(sectorName || 'Autre', createdCat);
                const descFr = String(row['Description (French HTML)'] || '').trim() || `<p>${titleFr}</p>`;
                const descAr = String(row['Description (Arabic HTML)'] || '').trim() || `<p dir="rtl">${titleAr || titleFr}</p>`;
                const condFr = String(row['Conditions (FR)'] || '').trim();
                const condAr = String(row['Conditions (AR)'] || '').trim();
                const officialLink = String(row['Official application link'] || '').trim();
                const howToApply = makeHowToApply(row);
                const sourceParts = ['xlsx:offres_recrutement_descriptions_bilingues_300_mots'];
                if (sourceNote)
                    sourceParts.push(sourceNote);
                await Announcement.create({
                    title: { fr: titleFr, ar: titleAr || titleFr },
                    slug, type, organization: orgId, cityRegion: cityId, sector: sectorId,
                    diplomaLevel: mapDiploma(String(row['Diploma required'] || '')),
                    contractType: mapContract(kind, condFr),
                    numberOfPositions: parsePositions(String(row['Number of positions'] || '1')),
                    publicationDate: new Date(),
                    deadlineDate: parseDate(String(row['Deadline'] || '')),
                    examDate: parseDate(String(row['Date of the competition'] || '')),
                    description: { fr: descFr, ar: descAr },
                    requirements: { fr: condFr, ar: condAr },
                    howToApply, officialLink,
                    source: sourceParts.join(' | ').slice(0, 500),
                    status: mapStatus(String(row['Status'] || '')),
                    featured: false, tags: [],
                });
                stats.inserted++;
                console.log(`INSERTED: ${titleFr}`);
            }
            catch (err) {
                stats.errors++;
                console.error(`ERROR row ${i + 2}:`, err instanceof Error ? err.message : err);
            }
        }
        stats.organizationsCreated = createdOrg.count;
        stats.citiesCreated = createdCity.count;
        stats.categoriesCreated = createdCat.count;
        console.log(JSON.stringify(stats));
    }
    finally {
        await mongoose.disconnect();
    }
}
main().catch((err) => { console.error('[Import] Failed:', err instanceof Error ? err.message : err); process.exitCode = 1; });
