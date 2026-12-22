import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const Dir = "C:\\space\\github\\Postily\\server\\backups\\normalize-org-select-20261221-1930";
const rollback = JSON.parse(fs.readFileSync(path.join(Dir, "rollback.json"), "utf8"));

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;

let organizations = 0;
for (const item of rollback.organizations) {
  const res = await db.collection("organizations").updateOne({ _id: new mongoose.Types.ObjectId(item._id) }, { $set: { name: item.before } });
  if (res.matchedCount) organizations++;
}

let descriptions = 0;
for (const item of rollback.descriptions) {
  const res = await db.collection("announcements").updateOne(
    { _id: new mongoose.Types.ObjectId(item._id) },
    { $set: { "description.fr": item.description.fr, "description.ar": item.description.ar } }
  );
  if (res.matchedCount) descriptions++;
}

console.log(JSON.stringify({ organizations, descriptions }));
await mongoose.disconnect();
