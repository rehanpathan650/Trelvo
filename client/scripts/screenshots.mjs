// Captures the submission screenshots into docs/screenshots.
// Needs the API and web app running locally with demo data:
//   (server) npm run seed:admin && npm run seed:demo && npm run dev
//   (client) npm run dev
//   (client) npm run screenshots
// Uses Edge by default (E2E_CHANNEL to change). Reads the admin login from
// server/.env, or E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = path.join(root, 'docs', 'screenshots');
const BASE = process.env.SCREENSHOT_BASE_URL || 'http://localhost:5173';

const envFile = path.join(root, 'server', '.env');
const fromEnv = (key) => {
  if (process.env[`E2E_${key}`]) return process.env[`E2E_${key}`];
  const text = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '';
  return text.match(new RegExp(`^${key}=(.*)$`, 'm'))?.[1].trim();
};
const ADMIN = { email: fromEnv('ADMIN_EMAIL'), password: fromEnv('ADMIN_PASSWORD') };
const PROVIDER = { email: 'ravi.kumar@demo.trelvo.local', password: 'demo-pass-2026' };

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL || 'msedge' });

async function session({ theme = 'light', width = 1440, height = 1000, mobile = false } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: theme,
    reducedMotion: 'reduce',
  });
  await context.addInitScript((t) => localStorage.setItem('trelvo-theme', t), theme);
  return context.newPage();
}

async function shot(page, url, name, { full = false } = {}) {
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  // Scroll the whole page so every scroll-triggered fade-in has run, then
  // return to the top and let the last animations settle.
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: full });
  console.log('saved', `${name}.png`);
}

async function signIn(page, { email, password }, landing) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(landing);
}

// Public pages
let page = await session();
await shot(page, '/', '01-landing', { full: true });
await shot(page, '/how-it-works', '02-how-it-works');
await shot(page, '/categories', '03-categories');
await shot(page, '/register', '04-register');
await shot(page, '/login', '05-login');
await page.context().close();

// Service provider
page = await session();
await signIn(page, PROVIDER, /\/app/);
await shot(page, '/app', '06-provider-overview');
await shot(page, '/app/profile', '07-provider-onboarding');
await shot(page, '/app/status', '08-provider-status');
await shot(page, '/app/settings', '09-provider-settings');
await page.context().close();

// Admin
if (!ADMIN.email || !ADMIN.password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env');
page = await session();
await signIn(page, ADMIN, /\/admin$/);
await shot(page, '/admin', '10-admin-dashboard');
await shot(page, '/admin/providers', '11-admin-providers');
const firstRow = page.locator('a[href^="/admin/providers/"]').first();
const detail = await firstRow.getAttribute('href');
await shot(page, detail, '12-admin-provider-detail');
await shot(page, '/admin/activity', '13-admin-activity');
await page.context().close();

// Dark mode
page = await session({ theme: 'dark' });
await shot(page, '/', '14-dark-landing');
await signIn(page, ADMIN, /\/admin$/);
await shot(page, '/admin', '15-dark-admin-dashboard');
await page.context().close();

// Mobile
page = await session({ width: 390, height: 844, mobile: true });
await shot(page, '/', '16-mobile-landing');
await signIn(page, PROVIDER, /\/app/);
await shot(page, '/app', '17-mobile-provider');
await page.context().close();

await browser.close();
