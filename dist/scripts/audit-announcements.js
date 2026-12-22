import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
function wc(s) { return (s || '').trim().split(/\s+/).filter(Boolean).length; }
async function main() {
    await mongoose.connect(env.MONGODB_URI);
    const db = mongoose.connection.db;
    const docs = await db.collection('announcements').find({}).sort({ createdAt: 1 }).toArray();
    const orgs = Object.fromEntries((await db.collection('organizations').find({}).toArray()).map((o) => [String(o._id), o]));
    const cats = Object.fromEntries((await db.collection('categories').find({}).toArray()).map((o) => [String(o._id), o]));
    const cities = Object.fromEntries((await db.collection('cityregions').find({}).toArray()).map((o) => [String(o._id), o]));
    const rows = docs.map((d) => {
        const fr = d.description?.fr || '';
        const ar = d.description?.ar || '';
        return {
            _id: String(d._id),
            slug: d.slug,
            type: d.type,
            status: d.status,
            titleFr: d.title?.fr || '',
            titleAr: d.title?.ar || '',
            org: orgs[String(d.organization)]?.name?.fr || orgs[String(d.organization)]?.name?.ar || '',
            city: cities[String(d.cityRegion)]?.cityName?.fr || '',
            sector: cats[String(d.sector)]?.name?.fr || '',
            diplomaLevel: d.diplomaLevel,
            contractType: d.contractType,
            numberOfPositions: d.numberOfPositions,
            deadlineDate: d.deadlineDate,
            examDate: d.examDate,
            officialLink: d.officialLink,
            source: d.source,
            profileFr: d.profile?.fr || '',
            requirementsFr: d.requirements?.fr || '',
            howToApplyFr: d.howToApply?.fr || '',
            descFrWords: wc(fr),
            descArWords: wc(ar),
            descFrChars: fr.length,
            descArChars: ar.length,
            hasFr: fr.trim().length > 0,
            hasAr: ar.trim().length > 0,
        };
    });
    const summary = {
        total: rows.length,
        frEmpty: rows.filter(r => !r.hasFr).length,
        frUnder200: rows.filter(r => r.descFrWords < 200).length,
        frOver300: rows.filter(r => r.descFrWords > 300).length,
        fr200to300: rows.filter(r => r.descFrWords >= 200 && r.descFrWords <= 300).length,
        byType: rows.reduce((a, r) => { a[r.type] = (a[r.type] || 0) + 1; return a; }, {}),
    };
    const out = path.resolve(process.cwd(), 'backups', 'audit-announcements.json');
    fs.writeFileSync(out, JSON.stringify({ summary, rows }, null, 2), 'utf8');
    console.log(JSON.stringify(summary, null, 2));
    console.log('AUDIT=' + out);
    await mongoose.disconnect();
}
main().catch(e => { console.error(e); process.exit(1); });
