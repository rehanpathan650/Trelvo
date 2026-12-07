// Records the browser scenes of the demo video, one .webm per scene, into
// docs/demo/clips. Run against a local API started with ENABLE_DEV_MAILBOX=true
// (and no SMTP, so no real email goes to the made-up demo address), plus the
// web app on :5173 and demo data from `npm run seed:demo`.
//   node scripts/record-demo.mjs [sceneNumbers...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = path.join(root, 'docs', 'demo', 'clips');
const tmp = path.join(out, '_raw');
const BASE = process.env.DEMO_BASE_URL || 'http://localhost:5173';
const W = 1600;
const H = 900;

const envFile = path.join(root, 'server', '.env');
const envText = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '';
const fromEnv = (k) => process.env[`E2E_${k}`] || envText.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1].trim();
const ADMIN = { email: fromEnv('ADMIN_EMAIL'), password: fromEnv('ADMIN_PASSWORD') };
const NEW = { name: 'Meena Iyer', email: `meena.iyer.${Date.now() % 100000}@example.com`, password: 'Lantern-Orbit-7731' };

fs.mkdirSync(tmp, { recursive: true });
const only = new Set(process.argv.slice(2).map((n) => n.padStart(2, '0')));
const wanted = (id) => only.size === 0 || only.has(id);

// Sample files to upload, made on the fly (same generator as the demo seed).
const { avatarPng, samplePdf } = await import(
  new URL('../../server/src/scripts/demoFiles.js', import.meta.url).href
);
const PHOTO = { name: 'meena.png', mimeType: 'image/png', buffer: avatarPng(4) };
const IDPDF = {
  name: 'aadhaar.pdf',
  mimeType: 'application/pdf',
  buffer: samplePdf('Government ID', ['Name: Meena Iyer', 'Demo upload']),
};
const BILL = {
  name: 'electricity-bill.pdf',
  mimeType: 'application/pdf',
  buffer: samplePdf('Address proof', ['Name: Meena Iyer', 'Demo upload']),
};

// A visible cursor: Playwright's video does not draw the real one.
const CURSOR = () => {
  const add = () => {
    if (document.getElementById('__demo_cursor')) return;
    const c = document.createElement('div');
    c.id = '__demo_cursor';
    c.style.cssText =
      'position:fixed;z-index:2147483647;left:-40px;top:-40px;width:22px;height:22px;pointer-events:none;' +
      'transition:transform .08s;transform:translate(-3px,-2px)';
    c.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 2l15 9-7 1.5L9 20z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    addEventListener('mousemove', (e) => {
      c.style.left = `${e.clientX}px`;
      c.style.top = `${e.clientY}px`;
    }, true);
    addEventListener('mousedown', () => (c.style.transform = 'translate(-3px,-2px) scale(.82)'), true);
    addEventListener('mouseup', () => (c.style.transform = 'translate(-3px,-2px)'), true);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', add);
  else add();
};

const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL || 'msedge' });

async function newContext(opts = {}) {
  const ctx = await browser.newContext({
    viewport: { width: W, height: H },
    recordVideo: { dir: tmp, size: { width: W, height: H } },
    colorScheme: 'light',
    ...opts,
  });
  await ctx.addInitScript(() => localStorage.setItem('trelvo-theme', 'light'));
  await ctx.addInitScript(CURSOR);
  return ctx;
}

const pause = (page, ms) => page.waitForTimeout(ms);
let mouse = { x: W / 2, y: H / 2 };

async function moveTo(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) return;
  const x = box.x + Math.min(box.width / 2, 60);
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y, { steps: 18 });
  mouse = { x, y };
  await pause(page, 150);
}
async function click(page, locator) {
  await moveTo(page, locator);
  await locator.click();
  await pause(page, 350);
}
async function type(page, locator, text, delay = 55) {
  await click(page, locator);
  await locator.pressSequentially(text, { delay });
  await pause(page, 250);
}
async function smoothScroll(page, total, step = 12, every = 16) {
  await page.mouse.move(W * 0.62, H * 0.55, { steps: 10 });
  for (let done = 0; done < Math.abs(total); done += step) {
    await page.mouse.wheel(0, Math.sign(total) * step);
    await pause(page, every);
  }
}
async function go(page, url) {
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await page.mouse.move(mouse.x, mouse.y);
  await pause(page, 700);
}
async function signIn(page, { email, password }, landing) {
  await go(page, '/login');
  await type(page, page.getByLabel('Email', { exact: true }), email, 30);
  await type(page, page.getByLabel('Password', { exact: true }), password, 30);
  await click(page, page.getByRole('button', { name: 'Sign in' }));
  await page.waitForURL(landing);
  await pause(page, 900);
}

// Each scene runs on its own page so it gets its own video file.
async function scene(ctx, id, fn) {
  if (!wanted(id)) return;
  const page = await ctx.newPage();
  const started = Date.now();
  try {
    await fn(page);
    await pause(page, 600);
  } catch (err) {
    console.error(`scene ${id} failed:`, err.message.split('\n')[0]);
    await page.screenshot({ path: path.join(out, `scene-${id}-error.png`) }).catch(() => {});
  }
  const video = page.video();
  await page.close();
  const file = path.join(out, `scene-${id}.webm`);
  await video.saveAs(file);
  await video.delete();
  console.log(`scene ${id}: ${((Date.now() - started) / 1000).toFixed(1)}s -> ${path.basename(file)}`);
}

// ---------- Provider journey ----------
const provider = await newContext();

await scene(provider, '01', async (page) => {
  await go(page, '/');
  await pause(page, 2500);
  await smoothScroll(page, 2600, 10, 18);
  await pause(page, 1200);
  await smoothScroll(page, -2600, 40, 10);
  await pause(page, 1500);
});

await scene(provider, '03', async (page) => {
  await go(page, '/register');
  await pause(page, 800);
  await type(page, page.getByLabel('Full name'), NEW.name);
  await type(page, page.getByLabel('Email', { exact: true }), NEW.email, 40);
  await type(page, page.getByLabel('Password', { exact: true }), NEW.password, 110);
  await pause(page, 900);
  await click(page, page.getByRole('checkbox'));
  await click(page, page.getByRole('button', { name: 'Create account' }));
  await page.waitForURL(/\/app$/);
  await pause(page, 1800);
  // Follow the verification link from the test mailbox, as the email would.
  const res = await page.request.get(`${BASE}/api/dev/mailbox?to=${encodeURIComponent(NEW.email)}`);
  const body = await res.json();
  const link = new URL((body.messages || body.items || body)[0].link);
  await go(page, link.pathname + link.search);
  await pause(page, 2200);
});

await scene(provider, '04', async (page) => {
  await go(page, '/app/profile');
  await pause(page, 800);
  await moveTo(page, page.getByText(/photo/i).first());
  await page.locator('input[type="file"]').first().setInputFiles(PHOTO);
  await page.getByText('Replace photo').waitFor();
  await pause(page, 700);
  await type(page, page.getByLabel('Mobile number'), '9876543210', 45);
  await type(page, page.getByLabel('Headline'), 'Home salon professional', 35);
  await type(page, page.getByLabel('About you'), 'Eight years of salon work, now doing home visits across Kochi.', 22);
  await click(page, page.getByRole('button', { name: /Save & continue/ }));
  await pause(page, 900);

  await click(page, page.getByRole('button', { name: 'Salon for women' }));
  await click(page, page.getByRole('button', { name: 'Massage and spa' }));
  for (const skill of ['Bridal makeup', 'Threading']) {
    await type(page, page.getByLabel('Skills'), skill, 45);
    await page.getByLabel('Skills').press('Enter');
  }
  for (let i = 0; i < 6; i += 1) await click(page, page.getByRole('button', { name: 'Increase' }));
  await click(page, page.getByRole('button', { name: /Save & continue/ }));
  await pause(page, 900);

  await type(page, page.getByLabel('Street address'), '14 Marine Drive', 35);
  await type(page, page.getByLabel('City'), 'Kochi', 50);
  await moveTo(page, page.getByLabel('State'));
  await page.getByLabel('State').selectOption({ label: 'Kerala' });
  await pause(page, 400);
  await type(page, page.getByLabel('PIN code'), '682031', 60);
  await click(page, page.getByRole('button', { name: /Save & continue/ }));
  await pause(page, 900);

  const inputs = page.locator('input[type="file"]');
  await moveTo(page, page.getByText('Government ID').first());
  await inputs.nth(0).setInputFiles(IDPDF);
  await page.getByText('aadhaar.pdf').waitFor();
  await pause(page, 900);
  await moveTo(page, page.getByText('Address proof').first());
  await inputs.nth(1).setInputFiles(BILL);
  await page.getByText('electricity-bill.pdf').waitFor();
  await pause(page, 1500);
});

await scene(provider, '06', async (page) => {
  await go(page, '/app/profile');
  // Jump to the review step through the step list.
  const review = page.getByRole('button', { name: /Review/ }).first();
  if (await review.isVisible().catch(() => false)) await click(page, review);
  else {
    for (let i = 0; i < 4; i += 1) {
      const next = page.getByRole('button', { name: /Save & continue|Continue/ }).first();
      if (!(await next.isVisible().catch(() => false))) break;
      await click(page, next);
    }
  }
  await pause(page, 1500);
  await smoothScroll(page, 700, 10, 16);
  await pause(page, 700);
  await click(page, page.getByRole('button', { name: /Submit for review/ }));
  await page.getByText('In review').first().waitFor();
  await pause(page, 2200);
  await go(page, '/app');
  await pause(page, 2500);
  await smoothScroll(page, 600, 10, 16);
  await pause(page, 1500);
  await go(page, '/app/status');
  await pause(page, 2000);
  await smoothScroll(page, 800, 10, 16);
  await pause(page, 2000);
});
await provider.close();

// ---------- Admin ----------
const admin = await newContext();

await scene(admin, '07', async (page) => {
  await signIn(page, ADMIN, /\/admin$/);
  await pause(page, 2500);
  await moveTo(page, page.getByText('Submissions').first());
  await pause(page, 1800);
  await moveTo(page, page.getByText('Review health').first());
  await pause(page, 1800);
  await smoothScroll(page, 650, 10, 18);
  await pause(page, 2500);
});

await scene(admin, '08', async (page) => {
  await go(page, '/admin/providers');
  await pause(page, 1500);
  const search = page.getByPlaceholder('Search name, email, phone or skill');
  await type(page, search, 'Hyderabad', 90);
  await pause(page, 1800);
  await click(page, page.getByLabel('Clear search'));
  await pause(page, 800);
  await click(page, page.getByRole('button', { name: 'In review', exact: true }));
  await pause(page, 1400);
  await moveTo(page, page.getByLabel('Filter by category'));
  await page.getByLabel('Filter by category').selectOption({ index: 1 });
  await pause(page, 1400);
  await page.getByLabel('Filter by category').selectOption({ index: 0 });
  await click(page, page.getByRole('button', { name: 'All', exact: true }));
  await type(page, page.getByPlaceholder('City'), 'Beng', 110);
  await pause(page, 1500);
  await page.getByPlaceholder('City').fill('');
  await pause(page, 900);
  const next = page.getByRole('button', { name: /next|2/i }).last();
  if (await next.isVisible().catch(() => false)) {
    await click(page, next);
    await pause(page, 1500);
  }
});

await scene(admin, '09', async (page) => {
  await go(page, `/admin/providers?search=${encodeURIComponent(NEW.name)}`);
  await click(page, page.getByRole('link', { name: new RegExp(NEW.name) }).first());
  await pause(page, 2000);
  await click(page, page.getByRole('button', { name: /Government ID/ }).first());
  await pause(page, 3200);
  await page.keyboard.press('Escape');
  await pause(page, 900);
  await click(page, page.getByRole('button', { name: /^Reject/ }).first());
  const dialog = page.getByRole('dialog');
  await type(page, dialog.getByLabel('Rejection remarks'), 'Please upload a clearer, full photo of your Aadhaar card.', 32);
  await pause(page, 700);
  await click(page, dialog.getByRole('button', { name: /Reject application/ }));
  await pause(page, 2600);
  // Approve someone waiting in the queue.
  await go(page, '/admin/providers?status=pending');
  await click(page, page.locator('a[href^="/admin/providers/"]').first());
  await pause(page, 1500);
  await click(page, page.getByRole('button', { name: /^Approve/ }).first());
  const confirm = page.getByRole('dialog');
  if (await confirm.isVisible().catch(() => false)) await click(page, confirm.getByRole('button', { name: /Approve/ }));
  await pause(page, 2000);
  await go(page, '/admin/activity');
  await pause(page, 2500);
});

await scene(admin, '10', async (page) => {
  await page.goto('http://localhost:5000/api/docs/', { waitUntil: 'networkidle' });
  await pause(page, 2000);
  await smoothScroll(page, 1400, 12, 18);
  await pause(page, 1500);
  const op = page.locator('.opblock-summary').first();
  if (await op.isVisible().catch(() => false)) {
    await smoothScroll(page, -1400, 40, 10);
    await click(page, op);
    await pause(page, 2500);
  }
});

await scene(admin, '11', async (page) => {
  await go(page, '/admin');
  if (page.url().includes('/login')) await signIn(page, ADMIN, /\/admin$/);
  await pause(page, 1200);
  await click(page, page.getByLabel(/Switch to (dark|light) theme/).first());
  await pause(page, 2500);
  await go(page, '/admin/providers');
  await pause(page, 2000);
  await click(page, page.getByLabel(/Switch to (dark|light) theme/).first());
  await pause(page, 1200);
  for (const w of [1200, 900, 600, 390]) {
    await page.setViewportSize({ width: w, height: H });
    await pause(page, 900);
  }
  await pause(page, 1500);
  await page.setViewportSize({ width: W, height: H });
  await pause(page, 800);
});
await admin.close();

// ---------- Code walkthrough (GitHub code view) ----------
const REPO = 'https://github.com/rehanpathan650/Trelvo';
async function codeFile(page, file, { scroll = 600, hold = 2500 } = {}) {
  await page.goto(`${REPO}/blob/main/${file}`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  await page.locator('#highlighted-line-menu-positioner, [data-testid="code-lines-container"], textarea').first()
    .waitFor({ timeout: 15000 }).catch(() => {});
  await pause(page, hold);
  if (scroll) await smoothScroll(page, scroll, 8, 22);
  await pause(page, hold);
}
async function tree(page, dir, hold = 2200) {
  await page.goto(`${REPO}/tree/main/${dir}`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  await pause(page, hold);
}

const reader = await newContext({ viewport: { width: W, height: H } });
await scene(reader, '02', async (page) => {
  await page.goto(REPO, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  await pause(page, 2500);
  await tree(page, 'server/src', 3000);
  await tree(page, 'server/src/controllers', 2500);
  await tree(page, 'client/src', 3000);
  await tree(page, 'client/src/pages', 2500);
  await tree(page, 'client/src/components/ui', 2500);
});
await scene(reader, '05', async (page) => {
  await codeFile(page, 'server/src/middleware/upload.js', { scroll: 400, hold: 3000 });
  await codeFile(page, 'server/src/lib/fileSignature.js', { scroll: 500, hold: 3000 });
  await codeFile(page, 'server/src/routes/file.routes.js', { scroll: 0, hold: 3500 });
});
await scene(reader, '10', async (page) => {
  await codeFile(page, 'server/src/routes/auth.routes.js', { scroll: 300, hold: 2500 });
  await codeFile(page, 'server/src/middleware/auth.js', { scroll: 500, hold: 2500 });
  await codeFile(page, 'server/src/middleware/error.js', { scroll: 300, hold: 2500 });
});
await reader.close();

const visitor = await newContext();
await scene(visitor, '12', async (page) => {
  await go(page, '/');
  await pause(page, 3000);
  await page.goto('https://github.com/rehanpathan650/Trelvo', { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
  await pause(page, 2500);
  await smoothScroll(page, 900, 10, 18);
  await pause(page, 2500);
});
await visitor.close();
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
