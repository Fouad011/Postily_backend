import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Announcement, Organization, Category, CityRegion } from '../models/index.js';
import { parseCsv } from '../services/csv.service.js';
// Insert-only importer for "offres_emploi_format_formulaire_arabe.csv".
// It never deletes or updates anything: existing offers are detected and skipped,
// and reference documents (organization / city / sector) are created only if absent.
const H = {
    titleFr: 'Titre (Français)',
    titleAr: 'العنوان (العربية)',
    type: 'Type',
    organization: 'Organisme',
    city: 'Ville / Région',
    sector: 'Secteur',
    diploma: 'Diplôme requis',
    positions: 'Nombre de postes',
    status: 'Statut',
    deadline: 'Date limite (Deadline)',
    examDate: 'Date du concours',
    officialLink: 'Lien officiel de candidature',
    descriptionFr: 'Description (Français HTML)',
    descriptionAr: 'التفاصيل (العربية HTML)',
    conditionsFr: 'Conditions (FR)',
    conditionsAr: 'شروط الترشيح (AR)',
};
function norm(value) {
    return String(value || '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
}
function slugify(value) {
    return norm(value)
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
}
async function uniqueSlug(model, base) {
    const clean = slugify(base) || `item-${Date.now()}`;
    let candidate = clean;
    let suffix = 2;
    while (await model.exists({ slug: candidate })) {
        candidate = `${clean}-${suffix++}`;
    }
    return candidate;
}
function parseDate(value) {
    const raw = String(value || '').trim();
    if (!raw)
        return undefined;
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? undefined : date;
}
function mapType(value) {
    const v = norm(value);
    if (v.includes('concours'))
        return 'concours';
    if (v.includes('stage'))
        return 'internship';
    if (v.includes('resultat') || v.includes('résultat'))
        return 'result';
    if (v.includes('guide'))
        return 'guide';
    return 'job';
}
function mapDiploma(value) {
    const v = norm(value);
    if (v.includes('bac+5') || v.includes('master') || v.includes('ingenieur') || v.includes('ingénieur'))
        return 'bac5';
    if (v.includes('bac+3') || v.includes('bac 3'))
        return 'bac3';
    if (v.includes('bac+2') || v.includes('bac 2'))
        return 'bac2';
    if (v === 'bac' || v.includes('niveau bac'))
        return 'bac';
    return 'none';
}
function mapContract(conditions) {
    const v = norm(conditions);
    if (v.includes('freelance'))
        return 'freelance';
    if (v.includes('cdd'))
        return 'cdd';
    if (v.includes('stage'))
        return 'stage';
    if (v.includes('cdi'))
        return 'cdi';
    return 'other';
}
function mapStatus(value) {
    const v = norm(value);
    if (v.includes('expir'))
        return 'expired';
    if (v.includes('brouillon'))
        return 'draft';
    return 'published';
}
function extractApply(conditions) {
    const parts = String(conditions || '')
        .split('|')
        .map((part) => part.trim());
    const match = parts.find((part) => /^candidature\s*\/\s*contact\s*:/i.test(part));
    if (match)
        return match.replace(/^candidature\s*\/\s*contact\s*:/i, '').trim();
    const arMatch = parts.find((part) => /^(التقديم|التواصل|طريقة الترشح)\s*:/.test(part));
    return arMatch ? arMatch.replace(/^(التقديم|التواصل|طريقة الترشح)\s*:/, '').trim() : '';
}
function extractUrl(value) {
    const match = String(value || '').match(/https?:\/\/[^\s|"<>]+/i);
    return match ? match[0] : '';
}
async function resolveOrganization(name, city, created) {
    const clean = String(name || '').trim();
    const key = norm(clean);
    const all = await Organization.find().select('name slug').lean();
    const match = all.find((o) => {
        const fr = norm(o.name?.fr || '');
        const ar = norm(o.name?.ar || '');
        return fr === key || ar === key || (key.length > 4 && (fr.includes(key) || key.includes(fr)));
    });
    if (match)
        return match._id;
    const slug = await uniqueSlug(Organization, clean || 'organisation');
    const doc = await Organization.create({
        name: { fr: clean || 'Non précisée', ar: clean || 'غير محدد' },
        slug,
        type: 'private_company',
        city: String(city || '').trim(),
    });
    created.count++;
    return doc._id;
}
async function resolveCity(name, created) {
    const clean = String(name || '').trim();
    const key = norm(clean);
    const all = await CityRegion.find().select('cityName regionName slug').lean();
    const match = all.find((r) => {
        const city = norm(r.cityName?.fr || r.cityName?.ar || '');
        const region = norm(r.regionName?.fr || r.regionName?.ar || '');
        return city === key || region === key || (city && key.includes(city)) || (region && key.includes(region));
    });
    if (match)
        return match._id;
    const slug = await uniqueSlug(CityRegion, clean || 'ville');
    const doc = await CityRegion.create({
        regionCode: (slugify(clean) || 'autre').split('-')[0].toUpperCase().slice(0, 24),
        regionName: { fr: clean, ar: clean },
        cityName: { fr: clean, ar: clean },
        slug,
        isMajorCity: false,
        order: 999,
    });
    created.count++;
    return doc._id;
}
async function resolveCategory(name, created) {
    const clean = String(name || '').trim();
    const key = norm(clean);
    const all = await Category.find().select('name slug').lean();
    const match = all.find((c) => {
        const fr = norm(c.name?.fr || '');
        const ar = norm(c.name?.ar || '');
        return fr === key || ar === key || (fr && (key.includes(fr) || fr.includes(key)));
    });
    if (match)
        return match._id;
    const slug = await uniqueSlug(Category, clean || 'secteur');
    const doc = await Category.create({
        name: { fr: clean || 'Autre', ar: clean || 'أخرى' },
        slug,
        icon: 'briefcase',
        order: 999,
    });
    created.count++;
    return doc._id;
}
async function main() {
    const file = process.argv[2];
    if (!file)
        throw new Error('Usage: tsx src/scripts/import-offres-arabe.ts <file.csv> [--dry-run]');
    const dryRun = process.argv.includes('--dry-run');
    const content = fs.readFileSync(path.resolve(file), 'utf8');
    const rows = parseCsv(content).filter((row) => String(row[H.titleFr] || '').trim());
    console.log(`[Import] ${rows.length} offers found in ${path.basename(file)}${dryRun ? ' (dry run)' : ''}`);
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 30000 });
    console.log('[Import] Connected to MongoDB');
    const stats = {
        inserted: 0,
        skippedDuplicates: 0,
        skippedEmpty: 0,
        organizationsCreated: 0,
        citiesCreated: 0,
        categoriesCreated: 0,
        errors: 0,
    };
    const createdOrg = { count: 0 };
    const createdCity = { count: 0 };
    const createdCat = { count: 0 };
    try {
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const titleFr = String(row[H.titleFr] || '').trim();
            const titleAr = String(row[H.titleAr] || '').trim();
            const orgName = String(row[H.organization] || '').trim();
            const cityName = String(row[H.city] || '').trim();
            const sectorName = String(row[H.sector] || '').trim();
            if (!titleFr || !orgName || !cityName || !sectorName) {
                stats.skippedEmpty++;
                continue;
            }
            try {
                const conditionsFr = String(row[H.conditionsFr] || '').trim();
                const descriptionFr = String(row[H.descriptionFr] || '').trim();
                const descriptionAr = String(row[H.descriptionAr] || '').trim();
                const officialFromColumn = String(row[H.officialLink] || '').trim();
                // Duplicate check by title + organization (works regardless of slug format).
                const orgForCheck = await (dryRun
                    ? Promise.resolve(null)
                    : Organization.findOne({ 'name.fr': orgName }).select('_id').lean());
                const duplicate = orgForCheck
                    ? await Announcement.findOne({ 'title.fr': titleFr, organization: orgForCheck._id, type: 'job' })
                        .select('_id')
                        .lean()
                    : await Announcement.findOne({ 'title.fr': titleFr }).select('_id').lean();
                if (duplicate) {
                    stats.skippedDuplicates++;
                    console.log(`SKIP duplicate: ${titleFr}`);
                    continue;
                }
                const slugBase = slugify(titleFr) || `offre-${i + 1}`;
                const orgSlug = slugify(orgName);
                const candidates = [slugBase, `${slugBase}-${orgSlug}`].filter(Boolean);
                let slug = '';
                if (dryRun) {
                    slug = candidates[0];
                }
                else {
                    for (const candidate of candidates) {
                        if (!(await Announcement.exists({ slug: candidate }))) {
                            slug = candidate;
                            break;
                        }
                    }
                }
                if (!slug) {
                    stats.skippedDuplicates++;
                    console.log(`SKIP duplicate slug: ${titleFr}`);
                    continue;
                }
                if (dryRun) {
                    console.log(`WOULD INSERT: ${titleFr}`);
                    stats.inserted++;
                    continue;
                }
                const orgId = await resolveOrganization(orgName, cityName, createdOrg);
                const cityId = await resolveCity(cityName, createdCity);
                const sectorId = await resolveCategory(sectorName, createdCat);
                await Announcement.create({
                    title: { fr: titleFr, ar: titleAr || titleFr },
                    slug,
                    type: mapType(String(row[H.type] || '')),
                    organization: orgId,
                    cityRegion: cityId,
                    sector: sectorId,
                    diplomaLevel: mapDiploma(String(row[H.diploma] || '')),
                    contractType: mapContract(conditionsFr),
                    numberOfPositions: Math.max(1, parseInt(String(row[H.positions] || '1'), 10) || 1),
                    publicationDate: new Date(),
                    deadlineDate: parseDate(String(row[H.deadline] || '')),
                    examDate: parseDate(String(row[H.examDate] || '')),
                    description: {
                        fr: descriptionFr || titleFr,
                        ar: descriptionAr || titleAr || titleFr,
                    },
                    requirements: {
                        fr: String(row[H.conditionsFr] || '').trim(),
                        ar: String(row[H.conditionsAr] || '').trim(),
                    },
                    howToApply: {
                        fr: extractApply(conditionsFr),
                        ar: extractApply(String(row[H.conditionsAr] || '')),
                    },
                    officialLink: officialFromColumn || extractUrl(conditionsFr),
                    source: 'csv:offres_emploi_format_formulaire_arabe',
                    status: mapStatus(String(row[H.status] || '')),
                    featured: false,
                    tags: [],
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
main().catch((err) => {
    console.error('[Import] Failed:', err instanceof Error ? err.message : err);
    process.exitCode = 1;
});
