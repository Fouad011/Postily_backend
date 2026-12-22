import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
async function main() {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outDir = path.resolve(process.cwd(), 'backups', `mongo-backup-${stamp}`);
    fs.mkdirSync(outDir, { recursive: true });
    await mongoose.connect(env.MONGODB_URI);
    const db = mongoose.connection.db;
    if (!db)
        throw new Error('No db');
    const collections = await db.listCollections().toArray();
    const manifest = { createdAt: new Date().toISOString(), db: db.databaseName, collections: [] };
    for (const c of collections) {
        const name = c.name;
        const docs = await db.collection(name).find({}).toArray();
        const file = path.join(outDir, `${name}.json`);
        fs.writeFileSync(file, JSON.stringify(docs, null, 2), 'utf8');
        manifest.collections.push({ name, count: docs.length, file: `${name}.json` });
        console.log(`exported ${name}: ${docs.length}`);
    }
    fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
    await mongoose.disconnect();
    console.log(`BACKUP_DIR=${outDir}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
