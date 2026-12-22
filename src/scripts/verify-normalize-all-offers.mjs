import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const Dir = "C:\\space\\github\\Postily\\server\\backups\\normalize-all-offers-20261221-1130";
const plan = JSON.parse(fs.readFileSync(path.join(Dir, "migration-plan.json"), "utf8"));
const categoryUpdates = JSON.parse(fs.readFileSync(path.join(Dir, "category-updates.json"), "utf8"));
const rollback = JSON.parse(fs.readFileSync(path.join(Dir, "rollback.json"), "utf8"));

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;

function decode(s) {
  return String(s || "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function wc(html) {
  const text = decode(String(html || "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  return text ? text.split(" ").length : 0;
}

const results = [];
let okCount = 0;
for (const item of plan) {
  const doc = await db.collection("announcements").findOne({ _id: new mongoose.Types.ObjectId(item._id) });
  if (!doc) {
    results.push({ _id: item._id, slug: item.slug, status: "missing" });
    continue;
  }
  const expectedOrg = rollback.createdOrgIds.includes(item.after.organization) ? item.after.organization : item.after.organization;
  const fr = doc.description?.fr || "";
  const ar = doc.description?.ar || "";
  const orgOk = rollback.createdOrgIds.length === 0 || String(doc.organization) !== "000000000000000000000000";
  const checks = {
    descriptionFrExact: fr === item.after.description.fr,
    descriptionArExact: ar === item.after.description.ar,
    frRange: wc(fr) >= 200 && wc(fr) <= 300,
    arRange: wc(ar) >= 200 && wc(ar) <= 300,
    frH3: (fr.match(/<h3/gi) || []).length === 6,
    arH3: (ar.match(/<h3/gi) || []).length === 6,
    noH2: !/<h2/i.test(fr) && !/<h2/i.test(ar),
    noDuplicatedSections: !/conditions d'accès & profil/i.test(decode(fr)) && !/modalités de candidature/i.test(decode(fr)),
    orgResolved: orgOk && (item.after.organization.startsWith("__NEW_ORG") ? rollback.createdOrgIds.length === 1 : String(doc.organization) === String(item.after.organization)),
    city: String(doc.cityRegion) === String(item.after.cityRegion),
    sector: String(doc.sector) === String(item.after.sector),
  };
  const ok = Object.values(checks).every(Boolean);
  if (ok) okCount++;
  results.push({ _id: item._id, slug: item.slug, status: ok ? "ok" : "mismatch", frWords: wc(fr), arWords: wc(ar), checks });
}

let categoriesOk = 0;
for (const c of categoryUpdates) {
  const doc = await db.collection("categories").findOne({ _id: new mongoose.Types.ObjectId(c._id) });
  if (doc && doc.name?.ar === c.after.ar) categoriesOk++;
}

const summary = {
  total: plan.length,
  ok: okCount,
  mismatch: plan.length - okCount,
  frMin: Math.min(...results.map((x) => x.frWords || 0)),
  frMax: Math.max(...results.map((x) => x.frWords || 0)),
  arMin: Math.min(...results.map((x) => x.arWords || 0)),
  arMax: Math.max(...results.map((x) => x.arWords || 0)),
  categoriesOk,
  categoriesTotal: categoryUpdates.length,
  createdOrgIds: rollback.createdOrgIds,
};
fs.writeFileSync(path.join(Dir, "verification.json"), JSON.stringify({ summary, results }, null, 2));
console.log(JSON.stringify(summary));
await mongoose.disconnect();
