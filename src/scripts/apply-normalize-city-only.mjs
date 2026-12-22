import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const Dir = "C:\\space\\github\\Postily\\server\\backups\\normalize-city-only-20261221-1142";
const plan = JSON.parse(fs.readFileSync(path.join(Dir, "migration-plan.json"), "utf8"));
const cityUpdates = JSON.parse(fs.readFileSync(path.join(Dir, "city-updates.json"), "utf8"));

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const announcements = db.collection("announcements");
const cities = db.collection("cityregions");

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

const beforeAnnouncements = await announcements.find({ _id: { $in: plan.map((x) => new mongoose.Types.ObjectId(x._id)) } }, { projection: { _id: 1, description: 1 } }).toArray();
const beforeCities = await cities.find({ _id: { $in: cityUpdates.map((x) => new mongoose.Types.ObjectId(x._id)) } }, { projection: { _id: 1, cityName: 1, regionName: 1 } }).toArray();

let updated = 0;
let errors = 0;
const results = [];
for (const item of plan) {
  const _id = new mongoose.Types.ObjectId(item._id);
  try {
    const res = await announcements.updateOne({ _id }, { $set: { "description.fr": item.after.description.fr, "description.ar": item.after.description.ar } });
    const doc = await announcements.findOne({ _id }, { projection: { description: 1 } });
    const fr = doc?.description?.fr || "";
    const ar = doc?.description?.ar || "";
    const frLocationClean = !/Lieu\s*:[^.<]*\(/.test(decode(fr));
    const arLocationClean = !/المكان\s*:[^.<]*\(/.test(decode(ar));
    const ok = res.matchedCount === 1 && fr === item.after.description.fr && ar === item.after.description.ar &&
      wc(fr) >= 200 && wc(fr) <= 300 && wc(ar) >= 200 && wc(ar) <= 300 &&
      (fr.match(/<h3/gi) || []).length === 6 && (ar.match(/<h3/gi) || []).length === 6 &&
      frLocationClean && arLocationClean;
    results.push({ _id: item._id, slug: item.slug, status: ok ? "updated" : "mismatch", frWords: wc(fr), arWords: wc(ar), frLocationClean, arLocationClean });
    if (ok) updated++; else errors++;
  } catch (e) {
    results.push({ _id: item._id, slug: item.slug, status: "error", error: String(e?.message || e) });
    errors++;
  }
}

let citiesUpdated = 0;
for (const c of cityUpdates) {
  const res = await cities.updateOne({ _id: new mongoose.Types.ObjectId(c._id) }, { $set: c.after });
  if (res.matchedCount) citiesUpdated++;
}

fs.writeFileSync(path.join(Dir, "apply-results.json"), JSON.stringify({ updated, errors, citiesUpdated, cityTotal: cityUpdates.length, results }, null, 2));
fs.writeFileSync(path.join(Dir, "rollback.json"), JSON.stringify({ announcements: beforeAnnouncements, cities: beforeCities }, null, 2));
console.log(JSON.stringify({ total: plan.length, updated, errors, citiesUpdated, cityTotal: cityUpdates.length }));
await mongoose.disconnect();
