import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs/promises';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

let mongo;
let app;
let mongoose;
let User;
let outbox;
let totp;
let uploadDir;

// A 1x1 PNG, a tiny PDF, and a "PNG" that is really a shell script.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
const FAKE_PNG = Buffer.from('#!/bin/sh\necho pwned > /tmp/owned\n');

const XHR = { 'X-Requested-With': 'XMLHttpRequest' };
const PASSWORD = 'correct-horse-42';
const ADMIN_PASSWORD = 'admin-password-2026';

before(async () => {
  mongo = await MongoMemoryServer.create();
  uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'trelvo-test-'));

  Object.assign(process.env, {
    NODE_ENV: 'test',
    MONGO_URI: mongo.getUri(),
    JWT_SECRET: 'Kq8vZ2mN4pR7tW1xY5bC9dF3gH6jL0aE-test-only',
    DATA_ENCRYPTION_KEY: 'Ua3Ib7Oc1Pd5Qe9Rf2Sg6Th0Ui4Vj8Wk-test-only',
    UPLOAD_DIR: uploadDir,
    ENABLE_API_DOCS: 'false',
    CLIENT_ORIGIN: 'http://localhost:5173',
    SMTP_HOST: '',
    CLAMAV_HOST: '',
  });

  mongoose = (await import('mongoose')).default;
  const { createApp } = await import('../src/app.js');
  User = (await import('../src/models/User.js')).default;
  ({ outbox } = await import('../src/services/email.service.js'));
  totp = await import('../src/lib/totp.js');

  await mongoose.connect(mongo.getUri());
  app = createApp();
});

after(async () => {
  await mongoose?.disconnect();
  await mongo?.stop();
  await fs.rm(uploadDir, { recursive: true, force: true });
});

/* --------------------------------- helpers -------------------------------- */

const agent = () => request.agent(app);
const uniqueEmail = (prefix = 'p') => `${prefix}${Date.now()}${Math.random().toString(16).slice(2, 7)}@test.dev`;

const cookie = (res, name) =>
  (res.headers['set-cookie'] || []).find((c) => c.startsWith(`${name}=`) && !c.startsWith(`${name}=;`));
const cookieValue = (res, name) =>
  cookie(res, name)
    ?.split(';')[0]
    .slice(name.length + 1);

const lastMailTo = (email) => [...outbox].reverse().find((m) => m.to === email);
const tokenFrom = (mail) => new URL(mail.link).searchParams.get('token');

async function registerProvider({ verify = true, email = uniqueEmail() } = {}) {
  const a = agent();
  const res = await a.post('/api/auth/register').set(XHR).send({ name: 'Test Provider', email, password: PASSWORD });
  assert.equal(res.status, 201, res.text);
  if (verify) {
    const v = await a
      .post('/api/auth/verify-email')
      .set(XHR)
      .send({ token: tokenFrom(lastMailTo(email)) });
    assert.equal(v.status, 200, v.text);
  }
  return { agent: a, email, res };
}

async function createAdmin() {
  const email = uniqueEmail('admin');
  await User.create({ name: 'Admin', email, password: ADMIN_PASSWORD, role: 'admin', emailVerifiedAt: new Date() });
  return email;
}

async function loginAdmin() {
  const email = await createAdmin();
  const a = agent();
  const res = await a.post('/api/auth/login').set(XHR).send({ email, password: ADMIN_PASSWORD });
  assert.equal(res.status, 200, res.text);
  return a;
}

async function completeProfile(a) {
  let res = await a
    .patch('/api/providers/me')
    .set(XHR)
    .send({
      phone: '9876543210',
      bio: 'Ten years fixing pipes across the city, licensed and insured.',
      categories: ['plumbing'],
      skills: ['Leak repair'],
      experienceYears: 10,
      location: { addressLine: '12 MG Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
    });
  assert.equal(res.status, 200, res.text);

  res = await a.post('/api/providers/me/photo').set(XHR).attach('photo', PNG, 'me.png');
  assert.equal(res.status, 201, res.text);
  res = await a
    .post('/api/providers/me/documents')
    .set(XHR)
    .field('kind', 'id_proof')
    .attach('document', PDF, 'aadhaar.pdf');
  assert.equal(res.status, 201, res.text);
  res = await a
    .post('/api/providers/me/documents')
    .set(XHR)
    .field('kind', 'address_proof')
    .attach('document', PNG, 'bill.png');
  assert.equal(res.status, 201, res.text);
  return res.body;
}

/* ---------------------------------- auth ---------------------------------- */

describe('auth', () => {
  test('register sets httpOnly cookies, scopes the refresh cookie, hides secrets', async () => {
    const { res } = await registerProvider({ verify: false });
    const access = cookie(res, 'trelvo_at');
    const refresh = cookie(res, 'trelvo_rt');
    assert.match(access, /HttpOnly/i);
    assert.match(access, /SameSite=Strict/i);
    assert.match(access, /Path=\/api/);
    assert.match(refresh, /Path=\/api\/auth/);
    assert.equal(res.body.user.password, undefined);
    assert.equal(res.body.user.twoFactor, undefined);
    assert.equal(res.body.user.emailVerified, false);
  });

  test('cannot self-register as admin', async () => {
    const res = await agent()
      .post('/api/auth/register')
      .set(XHR)
      .send({ name: 'Sneaky', email: uniqueEmail(), password: PASSWORD, role: 'admin' });
    assert.equal(res.status, 400);
  });

  test('rejects weak passwords and passwords over 72 bytes', async () => {
    const short = await agent()
      .post('/api/auth/register')
      .set(XHR)
      .send({ name: 'Weak', email: uniqueEmail(), password: 'abc1' });
    assert.equal(short.status, 400);
    // 19 emoji = 76 bytes but only 38 UTF-16 units.
    const long = await agent()
      .post('/api/auth/register')
      .set(XHR)
      .send({ name: 'Long', email: uniqueEmail(), password: `a1${'🔒'.repeat(19)}` });
    assert.equal(long.status, 400);
  });

  test('wrong password and unknown email give the same answer', async () => {
    const { email } = await registerProvider({ verify: false });
    const wrong = await agent().post('/api/auth/login').set(XHR).send({ email, password: 'wrong-password-1' });
    const unknown = await agent()
      .post('/api/auth/login')
      .set(XHR)
      .send({ email: uniqueEmail(), password: 'wrong-password-1' });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.message, unknown.body.message);
  });

  test('locks the account after repeated failures', async () => {
    const { email } = await registerProvider({ verify: false });
    for (let i = 0; i < 5; i += 1) {
      await agent().post('/api/auth/login').set(XHR).send({ email, password: 'wrong-password-1' });
    }
    const res = await agent().post('/api/auth/login').set(XHR).send({ email, password: PASSWORD });
    assert.equal(res.status, 429);
  });

  test('NoSQL operator injection in login is rejected', async () => {
    const res = await agent()
      .post('/api/auth/login')
      .set(XHR)
      .send({ email: { $gt: '' }, password: { $gt: '' } });
    assert.equal(res.status, 400);
  });

  test('CSRF: missing header or foreign Origin is refused', async () => {
    const noHeader = await agent().post('/api/auth/login').send({ email: 'a@b.co', password: 'x' });
    assert.equal(noHeader.status, 403);
    const foreign = await agent()
      .post('/api/auth/login')
      .set(XHR)
      .set('Origin', 'https://evil.example')
      .send({ email: 'a@b.co', password: 'x' });
    assert.equal(foreign.status, 403);
  });

  test('refresh rotates the token, and replaying an old one kills the session', async () => {
    const { agent: a, res } = await registerProvider({ verify: false });
    const original = cookieValue(res, 'trelvo_rt');

    const first = await a.post('/api/auth/refresh').set(XHR);
    assert.equal(first.status, 200);
    const rotated = cookieValue(first, 'trelvo_rt');
    assert.ok(rotated && rotated !== original);

    // An attacker replays the original token.
    const replay = await request(app).post('/api/auth/refresh').set(XHR).set('Cookie', `trelvo_rt=${original}`);
    assert.equal(replay.status, 401);

    // The legitimate holder is now signed out too.
    const after = await request(app).post('/api/auth/refresh').set(XHR).set('Cookie', `trelvo_rt=${rotated}`);
    assert.equal(after.status, 401);
    assert.equal((await a.get('/api/auth/me')).status, 401);
  });

  test('a garbage refresh cookie is just a 401', async () => {
    const res = await request(app).post('/api/auth/refresh').set(XHR).set('Cookie', 'trelvo_rt=not.a.token');
    assert.equal(res.status, 401);
  });

  test('logout revokes the session server side', async () => {
    const { agent: a, res } = await registerProvider({ verify: false });
    const access = cookieValue(res, 'trelvo_at');
    assert.equal((await a.post('/api/auth/logout').set(XHR)).status, 200);
    // Even a stolen copy of the still-unexpired access token stops working.
    const reuse = await request(app).get('/api/auth/me').set('Cookie', `trelvo_at=${access}`);
    assert.equal(reuse.status, 401);
  });

  test('logout-all and session revocation', async () => {
    const { agent: phone, email } = await registerProvider({ verify: false });
    const laptop = agent();
    await laptop.post('/api/auth/login').set(XHR).send({ email, password: PASSWORD });

    const list = await laptop.get('/api/account/sessions');
    assert.equal(list.body.sessions.length, 2);
    const other = list.body.sessions.find((s) => !s.current);
    assert.equal((await laptop.delete(`/api/account/sessions/${other.id}`).set(XHR)).status, 200);
    assert.equal((await phone.get('/api/auth/me')).status, 401);

    assert.equal((await laptop.post('/api/auth/logout-all').set(XHR)).status, 200);
    assert.equal((await laptop.get('/api/auth/me')).status, 401);
  });

  test("cannot revoke another user's session", async () => {
    const { agent: a } = await registerProvider({ verify: false });
    const { agent: b } = await registerProvider({ verify: false });
    const theirs = (await b.get('/api/account/sessions')).body.sessions[0].id;
    assert.equal((await a.delete(`/api/account/sessions/${theirs}`).set(XHR)).status, 404);
    assert.equal((await b.get('/api/auth/me')).status, 200);
  });
});

/* ------------------------- verification and resets ------------------------- */

describe('email verification and password reset', () => {
  test('submitting requires a verified email, and links are single-use', async () => {
    const { agent: a, email } = await registerProvider({ verify: false });
    await completeProfile(a);

    const blocked = await a.post('/api/providers/me/submit').set(XHR);
    assert.equal(blocked.status, 403);
    assert.equal(blocked.body.code, 'email_unverified');

    const token = tokenFrom(lastMailTo(email));
    assert.equal((await a.post('/api/auth/verify-email').set(XHR).send({ token })).status, 200);
    assert.equal((await a.post('/api/auth/verify-email').set(XHR).send({ token })).status, 400);

    assert.equal((await a.post('/api/providers/me/submit').set(XHR)).status, 200);
  });

  test('forgot password does not reveal whether an account exists', async () => {
    const unknown = await agent().post('/api/auth/forgot-password').set(XHR).send({ email: uniqueEmail() });
    const { email } = await registerProvider({ verify: false });
    const known = await agent().post('/api/auth/forgot-password').set(XHR).send({ email });
    assert.equal(unknown.status, 200);
    assert.equal(known.status, 200);
    assert.equal(unknown.body.message, known.body.message);
  });

  test('reset password works once and signs out every session', async () => {
    const { agent: a, email } = await registerProvider({ verify: false });
    await agent().post('/api/auth/forgot-password').set(XHR).send({ email });
    const token = tokenFrom(lastMailTo(email));
    const fresh = 'brand-new-pass-77';

    assert.equal(
      (await agent().post('/api/auth/reset-password').set(XHR).send({ token, password: fresh })).status,
      200,
    );
    assert.equal(
      (await agent().post('/api/auth/reset-password').set(XHR).send({ token, password: 'another-pass-88' })).status,
      400,
    );
    assert.equal((await a.get('/api/auth/me')).status, 401);

    const old = await agent().post('/api/auth/login').set(XHR).send({ email, password: PASSWORD });
    assert.equal(old.status, 401);
    const ok = await agent().post('/api/auth/login').set(XHR).send({ email, password: fresh });
    assert.equal(ok.status, 200);
  });

  test('change password keeps this device and signs out the others', async () => {
    const { agent: here, email } = await registerProvider({ verify: false });
    const there = agent();
    await there.post('/api/auth/login').set(XHR).send({ email, password: PASSWORD });

    const wrong = await here
      .post('/api/account/password')
      .set(XHR)
      .send({ currentPassword: 'nope-nope-1', newPassword: 'next-pass-123' });
    assert.equal(wrong.status, 400);

    const res = await here
      .post('/api/account/password')
      .set(XHR)
      .send({ currentPassword: PASSWORD, newPassword: 'next-pass-123' });
    assert.equal(res.status, 200);
    assert.equal((await here.get('/api/auth/me')).status, 200);
    assert.equal((await there.get('/api/auth/me')).status, 401);
  });
});

/* -------------------------------- two factor ------------------------------- */

describe('admin two-factor sign-in', () => {
  test('setup, login with a code, replay is refused, providers cannot enable it', async () => {
    const email = await createAdmin();
    const a = agent();
    await a.post('/api/auth/login').set(XHR).send({ email, password: ADMIN_PASSWORD });

    const setup = await a.post('/api/account/2fa/setup').set(XHR);
    assert.equal(setup.status, 200);
    assert.match(setup.body.qr, /^data:image\/png;base64,/);
    const { secret } = setup.body;

    const bad = await a.post('/api/account/2fa/enable').set(XHR).send({ code: '000000' });
    assert.equal(bad.status, 400);
    const enableStep = totp.currentStep();
    const enabled = await a
      .post('/api/account/2fa/enable')
      .set(XHR)
      .send({ code: totp.codeAt(secret, enableStep) });
    assert.equal(enabled.status, 200, enabled.text);
    assert.equal(enabled.body.user.twoFactorEnabled, true);

    const stored = await User.findOne({ email }).select('+twoFactor.secret').lean();
    assert.notEqual(stored.twoFactor.secret, secret, 'secret must be encrypted at rest');

    const step1 = await agent().post('/api/auth/login').set(XHR).send({ email, password: ADMIN_PASSWORD });
    assert.equal(step1.body.twoFactorRequired, true);
    assert.equal(cookie(step1, 'trelvo_at'), undefined, 'no session before the code');

    // Same code that enabled 2FA: already used, must be refused.
    const replay = await agent()
      .post('/api/auth/login/2fa')
      .set(XHR)
      .send({ challenge: step1.body.challenge, code: totp.codeAt(secret, enableStep) });
    assert.equal(replay.status, 401);

    const b = agent();
    const step2 = await b
      .post('/api/auth/login/2fa')
      .set(XHR)
      .send({ challenge: step1.body.challenge, code: totp.codeAt(secret, enableStep + 1) });
    assert.equal(step2.status, 200, step2.text);
    assert.equal((await b.get('/api/admin/stats')).status, 200);

    const { agent: provider } = await registerProvider({ verify: false });
    assert.equal((await provider.post('/api/account/2fa/setup').set(XHR)).status, 403);
  });
});

/* --------------------------- provider onboarding --------------------------- */

describe('provider onboarding', () => {
  test('cannot submit an incomplete profile', async () => {
    const { agent: a } = await registerProvider();
    const res = await a.post('/api/providers/me/submit').set(XHR);
    assert.equal(res.status, 400);
    assert.ok(res.body.details.length > 0);
  });

  test('rejects unknown fields (no mass assignment)', async () => {
    const { agent: a } = await registerProvider();
    const res = await a.patch('/api/providers/me').set(XHR).send({ status: 'approved' });
    assert.equal(res.status, 400);
  });

  test('rejects files whose bytes do not match an allowed type', async () => {
    const { agent: a } = await registerProvider();
    const res = await a
      .post('/api/providers/me/photo')
      .set(XHR)
      .attach('photo', FAKE_PNG, { filename: 'cat.png', contentType: 'image/png' });
    assert.equal(res.status, 400);
    const pdfAsPhoto = await a.post('/api/providers/me/photo').set(XHR).attach('photo', PDF, 'photo.png');
    assert.equal(pdfAsPhoto.status, 400);
  });

  test('submit, approve, lose edit rights, audit trail recorded', async () => {
    const { agent: a } = await registerProvider();
    await completeProfile(a);

    const submitted = await a.post('/api/providers/me/submit').set(XHR);
    assert.equal(submitted.status, 200);
    assert.equal(submitted.body.provider.status, 'pending');

    const admin = await loginAdmin();
    const id = submitted.body.provider.id;
    const approved = await admin.patch(`/api/admin/providers/${id}/status`).set(XHR).send({ status: 'approved' });
    assert.equal(approved.status, 200, approved.text);
    assert.equal(approved.body.provider.status, 'approved');

    const again = await admin.patch(`/api/admin/providers/${id}/status`).set(XHR).send({ status: 'approved' });
    assert.equal(again.status, 409);

    assert.equal((await a.patch('/api/providers/me').set(XHR).send({ headline: 'changed' })).status, 409);

    // Audit writes are fire-and-forget; give them a moment.
    await new Promise((r) => setTimeout(r, 50));
    const activity = await admin.get('/api/admin/activity').query({ action: 'application.approved' });
    assert.equal(activity.status, 200);
    assert.ok(activity.body.items.some((i) => i.targetId === id));
  });

  test('rejection needs remarks and reopens editing', async () => {
    const { agent: a } = await registerProvider();
    await completeProfile(a);
    const { body } = await a.post('/api/providers/me/submit').set(XHR);
    const admin = await loginAdmin();

    const noReason = await admin
      .patch(`/api/admin/providers/${body.provider.id}/status`)
      .set(XHR)
      .send({ status: 'rejected' });
    assert.equal(noReason.status, 400);

    const rejected = await admin
      .patch(`/api/admin/providers/${body.provider.id}/status`)
      .set(XHR)
      .send({ status: 'rejected', remarks: 'Address proof is older than three months.' });
    assert.equal(rejected.status, 200);

    const me = await a.get('/api/providers/me');
    assert.equal(me.body.provider.status, 'rejected');
    assert.equal(me.body.provider.rejectionReason, 'Address proof is older than three months.');
    assert.equal((await a.patch('/api/providers/me').set(XHR).send({ headline: 'Fixed it' })).status, 200);
  });

  test('delete account needs the password and removes everything', async () => {
    const { agent: a, email } = await registerProvider();
    await completeProfile(a);
    assert.equal((await a.delete('/api/account').set(XHR).send({ password: 'wrong-pass-123' })).status, 400);
    assert.equal((await a.delete('/api/account').set(XHR).send({ password: PASSWORD })).status, 200);
    assert.equal(await User.exists({ email }), null);
    assert.equal((await a.get('/api/auth/me')).status, 401);
  });
});

/* ------------------------------ access control ----------------------------- */

describe('access control', () => {
  test('anonymous and provider users cannot reach admin routes', async () => {
    assert.equal((await agent().get('/api/admin/stats')).status, 401);
    const { agent: a } = await registerProvider();
    assert.equal((await a.get('/api/admin/providers')).status, 403);
    assert.equal((await a.get('/api/admin/activity')).status, 403);
  });

  test('role is re-read from the database on every request', async () => {
    const { agent: a, email } = await registerProvider();
    await User.updateOne({ email }, { role: 'admin' });
    assert.equal((await a.get('/api/admin/stats')).status, 200);
    await User.updateOne({ email }, { role: 'provider' });
    assert.equal((await a.get('/api/admin/stats')).status, 403);
  });

  test("providers cannot read each other's files; admins can, with safe headers", async () => {
    const { agent: owner } = await registerProvider();
    const body = await completeProfile(owner);
    const providerId = body.provider.id;
    const fileId = body.provider.documents[0]._id;

    assert.equal((await owner.get(`/api/files/${providerId}/${fileId}`)).status, 200);

    const { agent: stranger } = await registerProvider();
    assert.equal((await stranger.get(`/api/files/${providerId}/${fileId}`)).status, 404);

    const admin = await loginAdmin();
    const res = await admin.get(`/api/files/${providerId}/${fileId}`);
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'application/pdf');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.match(res.headers['content-disposition'], /^inline;/);
    assert.match(res.headers['content-security-policy'], /sandbox/);
    assert.equal(body.provider.documents[0].storedName, undefined);
  });

  test('admin list: search, filter, pagination caps, regex is escaped', async () => {
    const admin = await loginAdmin();
    const res = await admin.get('/api/admin/providers').query({ limit: 2, page: 1, search: 'Test', sort: 'name' });
    assert.equal(res.status, 200);
    assert.ok(res.body.items.length <= 2);
    assert.ok(res.body.pagination.total >= res.body.items.length);

    assert.equal((await admin.get('/api/admin/providers').query({ limit: 5000 })).status, 400);
    assert.equal((await admin.get('/api/admin/providers').query({ search: '.*(' })).status, 200);
    assert.equal((await admin.get('/api/admin/providers').query({ 'status[$ne]': 'x' })).status, 400);
  });

  test('stats endpoint returns a 14 day timeline', async () => {
    const admin = await loginAdmin();
    const res = await admin.get('/api/admin/stats');
    assert.equal(res.status, 200);
    assert.equal(res.body.stats.timeline.length, 14);
    assert.ok(res.body.stats.total > 0);
  });
});

/* --------------------------------- public ---------------------------------- */

describe('public endpoints', () => {
  test('contact form stores real messages and silently drops honeypot hits', async () => {
    const admin = await loginAdmin();
    const before = (await admin.get('/api/admin/messages')).body.pagination.total;

    const message = {
      name: 'Asha Rao',
      email: 'asha@example.com',
      topic: 'support',
      message: 'I would like to know how long reviews take.',
    };
    assert.equal((await agent().post('/api/contact').set(XHR).send(message)).status, 202);
    assert.equal(
      (
        await agent()
          .post('/api/contact')
          .set(XHR)
          .send({ ...message, website: 'http://spam.example' })
      ).status,
      202,
    );

    const afterTotal = (await admin.get('/api/admin/messages')).body.pagination.total;
    assert.equal(afterTotal, before + 1);
  });

  test('health check and security headers', async () => {
    const res = await agent().get('/api/health');
    assert.equal(res.status, 200);
    assert.ok(res.headers['x-request-id']);
    assert.equal(res.headers['x-powered-by'], undefined);
    assert.match(res.headers['content-security-policy'], /default-src 'none'/);
  });

  test('oversized JSON bodies are refused', async () => {
    const res = await agent()
      .post('/api/contact')
      .set(XHR)
      .send({ message: 'x'.repeat(60_000) });
    assert.equal(res.status, 413);
  });

  test('API responses are not cacheable and lock down browser features', async () => {
    const res = await agent().get('/api/health');
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.match(res.headers['permissions-policy'], /camera=()/);
    assert.equal(res.body.mail, 'outbox');
    // Public lookup data may be cached.
    assert.match((await agent().get('/api/meta')).headers['cache-control'], /public/);
  });

  test('form-encoded and text bodies are refused on state-changing routes', async () => {
    const asText = await agent()
      .post('/api/auth/login')
      .set(XHR)
      .set('Content-Type', 'text/plain')
      .send('{"email":"a@b.co","password":"x"}');
    assert.equal(asText.status, 415);

    const asForm = await agent()
      .post('/api/contact')
      .set(XHR)
      .type('form')
      .send({ name: 'Ann', email: 'a@b.co', message: 'hello there' });
    assert.equal(asForm.status, 415);
  });
});
