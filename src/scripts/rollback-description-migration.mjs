import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
const backupDir = process.argv[2];
if(!backupDir) throw new Error('Usage: node rollback-description-migration.mjs <migration-backup-dir>');
const rollback = JSON.parse(fs.readFileSync(path.resolve(backupDir,'rollback.json'),'utf8'));
await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const col = db.collection('announcements');
let restored=0, errors=0; const results=[];
for(const doc of rollback){
  const _id = new mongoose.Types.ObjectId(String(doc._id));
  const res = await col.updateOne({ _id }, { $set: { description: doc.description } });
  results.push({ _id:String(doc._id), matched:res.matchedCount, modified:res.modifiedCount });
  if(res.matchedCount) restored++; else errors++;
}
fs.writeFileSync(path.join(path.resolve(backupDir),'rollback-results.json'), JSON.stringify({restored,errors,results}, null, 2));
console.log(JSON.stringify({restored,errors,total:rollback.length}));
await mongoose.disconnect();
