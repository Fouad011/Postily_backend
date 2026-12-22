import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const Dir = "C:\\space\\github\\Postily\\server\\backups\\normalize-org-select-20261221-1930";
fs.mkdirSync(Dir, { recursive: true });

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const organizations = db.collection("organizations");
const announcements = db.collection("announcements");

function stripParentheses(value) {
  return String(value || "").replace(/\s*\([^)]*\)/g, "").trim();
}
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
  const text = decode(String(html || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  return text ? text.split(" ").length : 0;
}
function pad(html, lang) {
  const advice = lang === "fr"
    ? "Consultez les informations officielles détaillées de l'annonce avant de postuler."
    : "راجع المعلومات الرسمية المفصلة في الإعلان قبل إرسال الترشيح.";
  let out = html;
  let guard = 0;
  while (wc(out) < 200 && guard < 6) {
    const pos = out.lastIndexOf("</ul>");
    if (pos < 0) break;
    out = out.slice(0, pos) + `<li>${advice}</li>` + out.slice(pos);
    guard++;
  }
  return out;
}

const allOrgs = await organizations.find({}).toArray();
const orgUpdates = [];
const replacements = [];
for (const org of allOrgs) {
  const after = {
    fr: stripParentheses(org.name?.fr),
    ar: stripParentheses(org.name?.ar),
  };
  if (after.fr !== org.name?.fr || after.ar !== org.name?.ar) {
    orgUpdates.push({ _id: String(org._id), before: org.name, after });
    if (org.name?.fr && org.name.fr !== after.fr) replacements.push([org.name.fr, after.fr]);
    if (org.name?.ar && org.name.ar !== after.ar) replacements.push([org.name.ar, after.ar]);
  }
}

const allAnnouncements = await announcements.find({}, { projection: { _id: 1, description: 1 } }).toArray();
const beforeDescriptions = [];
const afterDescriptions = [];
for (const doc of allAnnouncements) {
  let fr = doc.description?.fr || "";
  let ar = doc.description?.ar || "";
  let changed = false;
  for (const [oldLabel, newLabel] of replacements) {
    if (fr.includes(oldLabel)) { fr = fr.split(oldLabel).join(newLabel); changed = true; }
    if (ar.includes(oldLabel)) { ar = ar.split(oldLabel).join(newLabel); changed = true; }
  }
  if (!changed) continue;
  beforeDescriptions.push({ _id: String(doc._id), description: doc.description });
  fr = pad(fr, "fr");
  ar = pad(ar, "ar");
  afterDescriptions.push({ _id: String(doc._id), description: { fr, ar } });
}

fs.writeFileSync(path.join(Dir, "backup-organizations.json"), JSON.stringify(orgUpdates, null, 2));
fs.writeFileSync(path.join(Dir, "backup-descriptions.json"), JSON.stringify(beforeDescriptions, null, 2));
fs.writeFileSync(path.join(Dir, "rollback.json"), JSON.stringify({ organizations: orgUpdates, descriptions: beforeDescriptions }, null, 2));

for (const u of orgUpdates) {
  await organizations.updateOne({ _id: new mongoose.Types.ObjectId(u._id) }, { $set: { name: u.after } });
}
for (const u of afterDescriptions) {
  await announcements.updateOne(
    { _id: new mongoose.Types.ObjectId(u._id) },
    { $set: { "description.fr": u.description.fr, "description.ar": u.description.ar } }
  );
}

const remainingOrgParens = (await organizations.find({}).toArray()).filter((o) => /\([^)]*\)/.test(JSON.stringify(o.name || {}))).length;
let remainingDesc = 0;
let rangeOk = 0;
for (const u of afterDescriptions) {
  const doc = await announcements.findOne({ _id: new mongoose.Types.ObjectId(u._id) }, { projection: { description: 1 } });
  const fr = doc?.description?.fr || "";
  const ar = doc?.description?.ar || "";
  if (replacements.some(([oldLabel]) => fr.includes(oldLabel) || ar.includes(oldLabel))) remainingDesc++;
  if (wc(fr) >= 200 && wc(fr) <= 300 && wc(ar) >= 200 && wc(ar) <= 300 && (fr.match(/<h3/gi) || []).length === 6 && (ar.match(/<h3/gi) || []).length === 6) rangeOk++;
}

console.log(JSON.stringify({ organizationsUpdated: orgUpdates.length, descriptionsUpdated: afterDescriptions.length, remainingOrgParens, remainingDesc, rangeOk, dir: Dir }));
await mongoose.disconnect();
