import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import jwt from 'jsonwebtoken';
import { AdminUser, User, Announcement, Organization, Category, CityRegion, JobApplication, UserCv } from '../models/index.js';
import { env } from '../config/env.js';
import { createApp } from '../app.js';
import { startTestDb, stopTestDb, clearTestDb } from './testDb.js';

let server: Server;
let baseUrl = '';
let adminToken = '';
let editorToken = '';
let userToken = '';
let unchangedPasswordToken = '';

before(async () => {
  await startTestDb();
  server = await new Promise<Server>((resolve) => {
    const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await stopTestDb();
});

async function call(path: string, opts: { method?: string; token?: string } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: opts.method || 'GET',
    headers: opts.token ? { Authorization: `Bearer ${opts.token}` } : {},
  });
  return res.status;
}

test('every /api/admin/* route requires admin-panel authentication and role', async () => {
  await clearTestDb();
  const admin = await AdminUser.create({ name: 'Admin', email: 'rbac-admin@test.ma', passwordHash: 'x', role: 'admin', mustChangePassword: false });
  const editor = await AdminUser.create({ name: 'Editor', email: 'rbac-editor@test.ma', passwordHash: 'x', role: 'editor', mustChangePassword: false });
  const unchanged = await AdminUser.create({ name: 'New', email: 'rbac-new@test.ma', passwordHash: 'x', role: 'admin', mustChangePassword: true });
  const user = await User.create({ name: 'Seeker', email: 'rbac-seeker@test.ma', passwordHash: 'x' });

  adminToken = jwt.sign({ sub: String(admin._id), role: 'admin' }, env.JWT_SECRET);
  editorToken = jwt.sign({ sub: String(editor._id), role: 'editor' }, env.JWT_SECRET);
  unchangedPasswordToken = jwt.sign({ sub: String(unchanged._id), role: 'admin' }, env.JWT_SECRET);
  userToken = jwt.sign({ sub: String(user._id) }, env.JWT_SECRET);

  const routes = [
    { path: '/api/admin/dashboard/overview', method: 'GET' },
    { path: '/api/admin/announcements', method: 'GET' },
    { path: '/api/admin/settings', method: 'GET' },
    { path: '/api/admin/settings/ai/status', method: 'GET' },
    { path: '/api/admin/payments/requests', method: 'GET' },
    { path: '/api/admin/files/receipts/nonexistent.pdf', method: 'GET' },
    { path: '/api/admin/users', method: 'GET' },
    { path: '/api/admin/clients', method: 'GET' },
    { path: '/api/admin/clients/000000000000000000000000', method: 'GET' },
    { path: '/api/admin/ads/adsense-stats', method: 'GET' },
  ];

  for (const route of routes) {
    assert.equal(await call(route.path, { method: route.method }), 401, `${route.path} without token`);
    assert.equal(await call(route.path, { method: route.method, token: userToken }), 401, `${route.path} with seeker token`);
    assert.equal(await call(route.path, { method: route.method, token: unchangedPasswordToken }), 403, `${route.path} with unchanged password`);
  }

  const adminOnly = [
    '/api/admin/settings',
    '/api/admin/settings/ai/status',
    '/api/admin/payments/requests',
    '/api/admin/users',
    '/api/admin/clients',
    '/api/admin/clients/000000000000000000000000',
    '/api/admin/ads/adsense-stats',
  ];
  for (const path of adminOnly) {
    assert.equal(await call(path, { token: editorToken }), 403, `${path} with editor role`);
  }

  assert.notEqual(await call('/api/admin/dashboard/overview', { token: editorToken }), 401);
  assert.notEqual(await call('/api/admin/dashboard/overview', { token: editorToken }), 403);
  assert.notEqual(await call('/api/admin/settings', { token: adminToken }), 401);
  assert.notEqual(await call('/api/admin/settings', { token: adminToken }), 403);
});

test('admin client detail returns client profile and candidature scores', async () => {
  await clearTestDb();
  const admin = await AdminUser.create({ name: 'Admin', email: 'detail-admin@test.ma', passwordHash: 'x', role: 'admin', mustChangePassword: false });
  const token = jwt.sign({ sub: String(admin._id), role: 'admin' }, env.JWT_SECRET);

  const user = await User.create({ name: 'Client Score', email: 'score@test.ma', passwordHash: 'x', walletBalanceCents: 2500 });
  const cat = await Category.create({ name: { fr: 'IT', ar: 'IT' }, slug: 'it-detail' });
  const org = await Organization.create({ name: { fr: 'Atlas', ar: 'Atlas' }, slug: 'atlas-detail', type: 'private_company' });
  const reg = await CityRegion.create({ cityName: { fr: 'Casablanca', ar: 'الدار البيضاء' }, regionName: { fr: 'Casa', ar: 'الدار البيضاء' }, slug: 'casa-detail', regionCode: '06' });
  const makeAnn = (slug: string, title: string) => Announcement.create({
    title: { fr: title, ar: 'اختبار' }, slug, type: 'job', status: 'published', isActive: true,
    organization: org._id, sector: cat._id, cityRegion: reg._id,
    description: { fr: 'Description', ar: 'وصف' }, applicationEmail: 'hr@test.ma',
  });
  const ann1 = await makeAnn('poste-test-detail-1', 'Poste Test 1');
  const ann2 = await makeAnn('poste-test-detail-2', 'Poste Test 2');

  await UserCv.create({
    user: user._id, processingStatus: 'ready', isActive: true, version: 1,
    originalPdf: { name: 'cv.pdf', url: 'cv.pdf', storagePath: 'cv.pdf', mimeType: 'application/pdf', size: 100, uploadedAt: new Date() },
  });

  await JobApplication.create({ user: user._id, announcement: ann2._id, status: 'SENT', mode: 'semi_auto', matchScore: 80, applicationPriceCents: 200, analysisFeeCents: 50 });
  await JobApplication.create({ user: user._id, announcement: ann1._id, status: 'FAILED', mode: 'auto', matchScore: 60, applicationPriceCents: 200, analysisFeeCents: 50, failureReason: 'Erreur envoi' });

  const res = await fetch(`${baseUrl}/api/admin/clients/${user._id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(res.status, 200);
  const body = await res.json() as {
    client: { name: string; walletBalanceCents: number; lastActivityAt: string; lastCvAnalysisAt: string | null };
    stats: { total: number; successRate: number; avgMatchScore: number; avgMatchScoreSent: number; maxMatchScore: number; totalChargedCents: number; counts: Record<string, number> };
    applications: { announcementTitle: string; matchScore: number }[];
    activity: { label: string; kind: string; at: string }[];
    activityCount: number;
  };
  assert.equal(body.client.name, 'Client Score');
  assert.equal(body.client.walletBalanceCents, 2500);
  assert.ok(body.client.lastActivityAt);
  assert.ok(body.client.lastCvAnalysisAt);
  assert.ok(body.activity.some((e) => e.kind === 'account' && e.label === 'Inscription'));
  assert.ok(body.activity.some((e) => e.kind === 'cv_upload' && e.label === 'CV téléversé'));
  assert.ok(body.activity.some((e) => e.kind === 'cv_analysis' && e.label === 'CV analysé'));
  assert.ok(body.activity.every((e) => Boolean(e.at)));
  assert.ok(body.activityCount >= 5);
  assert.equal(body.stats.total, 2);
  assert.equal(body.stats.counts.SENT, 1);
  assert.equal(body.stats.counts.FAILED, 1);
  assert.equal(body.stats.successRate, 50);
  assert.equal(body.stats.avgMatchScore, 70);
  assert.equal(body.stats.avgMatchScoreSent, 80);
  assert.equal(body.stats.maxMatchScore, 80);
  assert.equal(body.applications.length, 2);
  assert.deepEqual(body.applications.map((a) => a.announcementTitle).sort(), ['Poste Test 1', 'Poste Test 2']);

  const listRes = await fetch(`${baseUrl}/api/admin/clients`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(listRes.status, 200);
  const list = await listRes.json() as { clients: { _id: string; active: boolean; lastActivityAt: string; activityCount: number }[] };
  const row = list.clients.find((c) => c._id === String(user._id));
  assert.ok(row);
  assert.equal(row.active, true);
  assert.ok(row.lastActivityAt);
  assert.equal(row.activityCount, body.activityCount);

  const missing = await fetch(`${baseUrl}/api/admin/clients/000000000000000000000000`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(missing.status, 404);
});
