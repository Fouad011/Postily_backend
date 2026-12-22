import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const Dir = "C:\\space\\github\\Postily\\server\\backups\\normalize-all-offers-20261221-1130";
const plan = JSON.parse(fs.readFileSync(path.join(Dir, "migration-plan.json"), "utf8"));
const categoryUpdates = JSON.parse(fs.readFileSync(path.join(Dir, "category-updates.json"), "utf8"));
const orgTemplates = JSON.parse(fs.readFileSync(path.join(Dir, "created-organizations.json"), "utf8"));

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const announcements = db.collection("announcements");
const categories = db.collection("categories");
const organizations = db.collection("organizations");

const beforeAnnouncements = await announcements.find({ _id: { $in: plan.map((x) => new mongoose.Types.ObjectId(x._id)) } }).toArray();
const beforeCategories = await categories.find({ _id: { $in: categoryUpdates.map((x) => new mongoose.Types.ObjectId(x._id)) } }).toArray();

const createdOrgs = [];
const orgMap = new Map();
for (const t of orgTemplates) {
  const existing = await organizations.findOne({ slug: t.slug });
  const _id = existing ? existing._id : new mongoose.Types.ObjectId();
  if (!existing) {
    const now = new Date();
    await organizations.insertOne({
      _id,
      name: t.name,
      slug: t.slug,
      type: t.type,
      logo: "",
      website: "",
      city: t.city,
      featured: false,
      description: { fr: "", ar: "" },
      createdAt: now,
      updatedAt: now,
      __v: 0,
    });
    createdOrgs.push({ _id: String(_id), template: t });
  }
  orgMap.set(t.placeholder, String(_id));
}

function toSet(after) {
  const out = { ...after };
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

function wc(html) {
  const text = String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-zA-Z#0-9]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text ? text.split(" ").length : 0;
}

const results = [];
let updated = 0;
let errors = 0;
for (const item of plan) {
  const _id = new mongoose.Types.ObjectId(item._id);
  const after = { ...item.after };
  if (orgMap.has(after.organization)) after.organization = orgMap.get(after.organization);
  try {
    const res = await announcements.updateOne({ _id }, { $set: toSet(after) });
    const doc = await announcements.findOne({ _id });
    const fr = doc?.description?.fr || "";
    const ar = doc?.description?.ar || "";
    const ok =
      res.matchedCount === 1 &&
      String(doc.organization) === String(after.organization) &&
      String(doc.cityRegion) === String(after.cityRegion) &&
      String(doc.sector) === String(after.sector) &&
      fr === after.description.fr &&
      ar === after.description.ar &&
      wc(fr) >= 200 && wc(fr) <= 300 &&
      wc(ar) >= 200 && wc(ar) <= 300 &&
      (fr.match(/<h3/gi) || []).length === 6 &&
      (ar.match(/<h3/gi) || []).length === 6 &&
      !/<h2/i.test(fr) && !/<h2/i.test(ar);
    results.push({ _id: item._id, slug: item.slug, status: ok ? "updated" : "mismatch", frWords: wc(fr), arWords: wc(ar) });
    if (ok) updated++; else errors++;
  } catch (e) {
    results.push({ _id: item._id, slug: item.slug, status: "error", error: String(e?.message || e) });
    errors++;
  }
}

let categoriesUpdated = 0;
for (const c of categoryUpdates) {
  const res = await categories.updateOne({ _id: new mongoose.Types.ObjectId(c._id) }, { $set: { name: c.after } });
  if (res.matchedCount === 1) categoriesUpdated++;
}

const backupDir = path.join(Dir, "db-backup-before-apply");
fs.mkdirSync(backupDir, { recursive: true });
fs.writeFileSync(path.join(backupDir, "announcements.json"), JSON.stringify(beforeAnnouncements, null, 2));
fs.writeFileSync(path.join(backupDir, "categories.json"), JSON.stringify(beforeCategories, null, 2));
fs.writeFileSync(path.join(Dir, "apply-results.json"), JSON.stringify({ updated, errors, categoriesUpdated, createdOrgs, results }, null, 2));
fs.writeFileSync(path.join(Dir, "rollback.json"), JSON.stringify({ announcements: beforeAnnouncements, categories: beforeCategories, createdOrgIds: createdOrgs.map((x) => x._id) }, null, 2));

console.log(JSON.stringify({ total: plan.length, updated, errors, categoriesUpdated: categoriesUpdated, categoryTotal: categoryUpdates.length, createdOrgs: createdOrgs.length, backupDir: Dir }));
await mongoose.disconnect();
