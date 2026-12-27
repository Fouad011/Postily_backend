import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import jwt from 'jsonwebtoken';
import { AdminUser, User } from '../models/index.js';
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
