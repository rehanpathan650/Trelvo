import { test, expect } from '@playwright/test';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@trelvo.local';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

test('provider applies, verifies email, submits; admin approves', async ({ page, request }) => {
  test.skip(!ADMIN_PASSWORD, 'Set E2E_ADMIN_PASSWORD to run the end-to-end test');

  const email = `e2e.${Date.now()}@test.dev`;
  const name = 'Kavya Nair';

  // 1. Register
  await page.goto('/register');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Lantern-Orbit-7731');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/app$/);

  // 2. Confirm email through the dev mailbox
  const mailbox = await request.get(`/api/dev/mailbox?to=${encodeURIComponent(email)}`);
  const { items } = await mailbox.json();
  const link = new URL(items.at(-1).link);
  await page.goto(link.pathname + link.search);
  await expect(page.getByText('Your email is confirmed')).toBeVisible();

  // 3. Profile: basics
  await page.goto('/app/profile');
  await page
    .locator('input[type="file"]')
    .first()
    .setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByText('Replace photo')).toBeVisible();
  await page.getByLabel('Mobile number').fill('9876543210');
  await page.getByLabel('Headline').fill('Home salon professional');
  await page.getByLabel('About you').fill('Eight years of salon work, now doing home visits across Kochi.');
  await page.getByRole('button', { name: /Save & continue/ }).click();

  // 4. Services
  await page.getByRole('button', { name: 'Salon for women' }).click();
  await page.getByLabel('Skills').fill('Bridal makeup');
  await page.getByLabel('Skills').press('Enter');
  await page.getByRole('button', { name: 'Increase' }).click();
  await page.getByRole('button', { name: /Save & continue/ }).click();

  // 5. Location
  await page.getByLabel('Street address').fill('14 Marine Drive');
  await page.getByLabel('City').fill('Kochi');
  await page.getByLabel('State').selectOption({ label: 'Kerala' });
  await page.getByLabel('PIN code').fill('682031');
  await page.getByRole('button', { name: /Save & continue/ }).click();

  // 6. Documents: ID proof and address proof
  const inputs = page.locator('input[type="file"]');
  await inputs.nth(0).setInputFiles({ name: 'aadhaar.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(page.getByText('aadhaar.pdf')).toBeVisible();
  await inputs.nth(1).setInputFiles({ name: 'bill.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByText('bill.png')).toBeVisible();
  await page.getByRole('button', { name: /Continue/ }).click();

  // 7. Review and submit
  await page.getByRole('button', { name: /Submit for review/ }).click();
  await expect(page.getByText('In review').first()).toBeVisible();

  // 8. Admin approves
  await page.goto('/app/settings');
  await page.getByRole('button', { name: 'Sign out', exact: true }).first().click();
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(ADMIN_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto(`/admin/providers?search=${encodeURIComponent(email)}`);
  await page
    .getByRole('link', { name: new RegExp(name) })
    .first()
    .click();
  await page
    .getByRole('button', { name: /^Approve/ })
    .first()
    .click();
  const dialog = page.getByRole('dialog');
  if (await dialog.isVisible().catch(() => false)) {
    await dialog.getByRole('button', { name: /Approve/ }).click();
  }
  await expect(page.getByText('Approved').first()).toBeVisible();
});
