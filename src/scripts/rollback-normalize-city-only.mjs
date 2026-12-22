import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const Dir = "C:\\space\\github\\Postily\\server\\backups\\normalize-city-only-20261221-1142";
const rollback = JSON.parse(fs.readFileSync(path.join(Dir, "rollback.json"), "utf8"));

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;

let announcements = 0;
for (const doc of rollback.announcements) {
  const res = await db.collection("announcements").updateOne(
    { _id: new mongoose.Types.ObjectId(String(doc._id)) },
    { $set: { "description.fr": doc.description.fr, "description.ar": doc.description.ar } }
  );
  if (res.matchedCount) announcements++;
}

let cities = 0;
for (const doc of rollback.cities) {
  const res = await db.collection("cityregions").updateOne({ _id: new mongoose.Types.ObjectId(String(doc._id)) }, { $set: { cityName: doc.cityName, regionName: doc.regionName } });
  if (res.matchedCount) cities++;
}

console.log(JSON.stringify({ announcements, cities }));
await mongoose.disconnect();
