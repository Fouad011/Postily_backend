import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const reviewDir = process.argv[2];
if(!reviewDir) throw new Error('Usage: node apply-description-migration.mjs <reviewDir>');
const planPath = path.resolve(reviewDir, 'migration-plan.json');
const reportPath = path.resolve(reviewDir, 'report.json');
const plan = JSON.parse(fs.readFileSync(planPath,'utf8'));
const report = JSON.parse(fs.readFileSync(reportPath,'utf8'));

const mongoUri = process.env.MONGODB_URI;
if(!mongoUri) throw new Error('MONGODB_URI missing');
await mongoose.connect(mongoUri);
const db = mongoose.connection.db;
const col = db.collection('announcements');

// pre-migration backup of only descriptions for rollback
const ids = plan.map(p => new mongoose.Types.ObjectId(String(p._id)));
const beforeDocs = await col.find({ _id: { $in: ids } }, { projection: { _id:1, description:1, slug:1, title:1, updatedAt:1 } }).toArray();
const stamp = new Date().toISOString().replace(/[:.]/g,'-');
const backupDir = path.resolve(process.cwd(), 'backups', 'description-migration-backup-' + stamp);
fs.mkdirSync(backupDir, { recursive: true });
fs.writeFileSync(path.join(backupDir,'before-descriptions.json'), JSON.stringify(beforeDocs, null, 2));
fs.writeFileSync(path.join(backupDir,'migration-plan-used.json'), JSON.stringify(plan, null, 2));

const results = [];
let updated=0, skipped=0, errors=0;
for(const item of plan){
  try {
    const _id = new mongoose.Types.ObjectId(String(item._id));
    const existing = await col.findOne({ _id }, { projection: { description:1 } });
    if(!existing){ results.push({ _id:item._id, status:'missing' }); errors++; continue; }
    const beforeFr = (existing.description && existing.description.fr) || '';
    // safety: only update description.fr
    const res = await col.updateOne({ _id }, { $set: { 'description.fr': item.afterFr } });
    // verify
    const after = await col.findOne({ _id }, { projection: { description:1 } });
    const afterFr = (after.description && after.description.fr) || '';
    const ok = afterFr === item.afterFr && ((after.description && after.description.ar) || '') === ((existing.description && existing.description.ar) || '');
    results.push({ _id:item._id, slug:item.slug || null, status: ok ? 'updated' : 'mismatch', matched: res.matchedCount, modified: res.modifiedCount, beforeWords: item.beforeFr ? item.beforeFr.split(/\s+/).filter(Boolean).length : 0, afterWords: item.afterWords, preservedAr: ((after.description && after.description.ar) || '') === ((existing.description && existing.description.ar) || '') });
    if(ok) updated++; else errors++;
  } catch(e){
    results.push({ _id:item._id, status:'error', error:String(e && e.message || e) });
    errors++;
  }
}

// post verification
const verifyDocs = await col.find({ _id: { $in: ids } }, { projection: { _id:1, description:1 } }).toArray();
const verify = verifyDocs.map(d => {
  const fr = (d.description && d.description.fr) || '';
  const words = fr.trim() ? fr.trim().split(/\s+/).length : 0;
  return { _id:String(d._id), words, inRange: words>=200 && words<=300 };
});
const outOfRange = verify.filter(v=>!v.inRange);

const summary = { total: plan.length, updated, errors, skipped, outOfRange: outOfRange.length, backupDir, reviewDir: path.resolve(reviewDir) };
fs.writeFileSync(path.join(backupDir,'apply-results.json'), JSON.stringify({summary, results, outOfRange}, null, 2));

// rollback script data
fs.writeFileSync(path.join(backupDir,'rollback.json'), JSON.stringify(beforeDocs, null, 2));

console.log(JSON.stringify(summary));
await mongoose.disconnect();
