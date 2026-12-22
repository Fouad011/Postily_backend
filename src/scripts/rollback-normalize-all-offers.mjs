import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const Dir = "C:\\space\\github\\Postily\\server\\backups\\normalize-all-offers-20261221-1130";
const rollback = JSON.parse(fs.readFileSync(path.join(Dir, "rollback.json"), "utf8"));

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;

function toSet(doc) {
  const out = { ...doc };
  delete out._id;
  delete out.__v;
  delete out.createdAt;
  delete out.updatedAt;
  for (const k of ["organization", "cityRegion", "sector"]) {
    if (out[k]) out[k] = new mongoose.Types.ObjectId(String(out[k]));
  }
  for (const k of ["publicationDate", "deadlineDate", "examDate"]) {
    if (k in out) out[k] = out[k] ? new Date(out[k]) : null;
  }
  return out;
}

let announcements = 0;
for (const doc of rollback.announcements) {
  const res = await db.collection("announcements").updateOne({ _id: new mongoose.Types.ObjectId(String(doc._id)) }, { $set: toSet(doc) });
  if (res.matchedCount) announcements++;
}

let categories = 0;
for (const doc of rollback.categories) {
  const res = await db.collection("categories").updateOne({ _id: new mongoose.Types.ObjectId(String(doc._id)) }, { $set: { name: doc.name } });
  if (res.matchedCount) categories++;
}

let orgsDeleted = 0;
for (const id of rollback.createdOrgIds || []) {
  const res = await db.collection("organizations").deleteOne({ _id: new mongoose.Types.ObjectId(String(id)) });
  orgsDeleted += res.deletedCount;
}

console.log(JSON.stringify({ announcements, categories, orgsDeleted }));
await mongoose.disconnect();
