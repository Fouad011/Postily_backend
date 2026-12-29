import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import { MongoClient } from 'mongodb';
const MONGOD = 'C:/Program Files/MongoDB/Server/9.0/bin/mongod.exe';
const PORT = 27099;
let proc = null;
let dbDir = '';
export async function startTestDb() {
    dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'postily-test-'));
    proc = spawn(MONGOD, [
        '--dbpath', dbDir,
        '--port', String(PORT),
        '--bind_ip', '127.0.0.1',
        '--quiet',
        '--noauth',
    ], { stdio: 'ignore' });
    const uri = `mongodb://127.0.0.1:${PORT}/postily_test`;
    const client = new MongoClient(`mongodb://127.0.0.1:${PORT}/admin`, { serverSelectionTimeoutMS: 2000 });
    let ready = false;
    for (let i = 0; i < 60; i++) {
        try {
            await client.connect();
            ready = true;
            break;
        }
        catch {
            await new Promise((r) => setTimeout(r, 250));
        }
    }
    if (!ready)
        throw new Error('mongod failed to start');
    await client.close();
    await mongoose.connect(uri);
    const { User, WalletTransaction, PaymentRequest, JobApplication, AdminSetting, AiSystemPrompt } = await import('../models/index.js');
    await Promise.all([
        User.syncIndexes(),
        WalletTransaction.syncIndexes(),
        PaymentRequest.syncIndexes(),
        JobApplication.syncIndexes(),
        AdminSetting.syncIndexes(),
        AiSystemPrompt.syncIndexes(),
    ]);
    return uri;
}
export async function stopTestDb() {
    await mongoose.disconnect();
    if (proc) {
        const p = proc;
        proc = null;
        await new Promise((resolve) => {
            p.once('exit', () => resolve());
            p.kill('SIGTERM');
            setTimeout(() => { try {
                p.kill('SIGKILL');
            }
            catch { } resolve(); }, 3000);
        });
    }
    if (dbDir) {
        try {
            fs.rmSync(dbDir, { recursive: true, force: true });
        }
        catch { }
    }
}
export async function clearTestDb() {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
}
export async function seedActiveAiPrompts() {
    const { AiSystemPrompt } = await import('../models/index.js');
    await AiSystemPrompt.deleteMany({});
    for (const service_key of ['cv_processing', 'cv_extraction', 'job_matching', 'email_generation']) {
        await AiSystemPrompt.create({
            service_key,
            system_prompt: `Test prompt ${service_key} sans données personnelles.`,
            version: 1,
            is_active: true,
        });
    }
}
