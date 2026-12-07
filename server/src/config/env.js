import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

// Resolve paths from the server folder, not from wherever node was started.
export const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

// "true"/"false" strings from .env -> real booleans. z.coerce.boolean() turns
// the string "false" into true, which is exactly the bug you don't want here.
const bool = (fallback) =>
  z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? fallback : v === 'true'));

const PLACEHOLDERS = ['replace-me', 'change-me', 'changeme', 'secret', 'password', 'example'];

// Long and not obviously a placeholder. Not a real entropy test, but it stops
// the classic "JWT_SECRET=secret" deploy.
const strongSecret = (name) =>
  z
    .string({ error: `${name} is required` })
    .min(32, `${name} must be at least 32 characters`)
    .refine((v) => new Set(v).size >= 12, `${name} looks too repetitive`)
    .refine(
      (v) => !PLACEHOLDERS.some((p) => v.toLowerCase().includes(p)),
      `${name} still contains a placeholder value`,
    );

const isProd = process.env.NODE_ENV === 'production';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),

  JWT_SECRET: strongSecret('JWT_SECRET'),
  DATA_ENCRYPTION_KEY: strongSecret('DATA_ENCRYPTION_KEY'),
  ACCESS_TOKEN_TTL_MIN: z.coerce.number().int().min(1).max(60).default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),

  // Comma separated, e.g. "https://trelvo.app,https://www.trelvo.app"
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  APP_URL: z.string().url().default('http://localhost:5173'),
  COOKIE_SECURE: bool(isProd),
  // Only for running the production build over plain http on localhost
  // (docker compose demo). Never set this on a real deployment.
  ALLOW_INSECURE_COOKIES: bool(false),
  COOKIE_SAMESITE: z.enum(['strict', 'lax', 'none']).default('strict'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),

  STORAGE_DRIVER: z.enum(['local', 's3', 'gridfs']).default('local'),
  UPLOAD_DIR: z.string().default('uploads'),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().max(25).default(4),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ENDPOINT: z.string().url().optional(),

  // Shared rate-limit counters when running several API processes.
  REDIS_URL: z
    .string()
    .url()
    .optional()
    .or(z.literal('').transform(() => undefined)),
  // Worker processes for `npm run start:cluster`. 0 = one per CPU core.
  WEB_CONCURRENCY: z.coerce.number().int().min(0).max(64).default(0),

  CLAMAV_HOST: z.string().optional(),
  CLAMAV_PORT: z.coerce.number().int().positive().default(3310),

  ENABLE_API_DOCS: bool(!isProd),
  // Exposes GET /api/dev/mailbox so end-to-end tests can read verification
  // links without a real inbox. Refused in production.
  ENABLE_DEV_MAILBOX: bool(false),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).optional(),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_SECURE: bool(false),
  SMTP_USER: z.string().optional(),
  // Gmail shows app passwords in groups of four; the spaces are not part of it.
  SMTP_PASS: z
    .string()
    .optional()
    .transform((v) => (v ? v.replace(/\s+/g, '') : v)),
  // Defaults to "Trelvo <SMTP_USER>". Gmail rewrites any other From anyway.
  MAIL_FROM: z.string().optional(),
  SUPPORT_EMAIL: z.string().email().default('support@trelvo.local'),
});

const parsed = schema.safeParse(process.env);

function fail(lines) {
  console.error('\nInvalid environment configuration:');
  for (const line of lines) console.error(`  - ${line}`);
  console.error('\nCopy .env.example to .env and fill in the blanks.\n');
  process.exit(1);
}

if (!parsed.success) {
  fail(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
}

const env = parsed.data;
const problems = [];

if (env.COOKIE_SAMESITE === 'none' && !env.COOKIE_SECURE) {
  problems.push('COOKIE_SAMESITE=none requires COOKIE_SECURE=true (browsers drop the cookie otherwise)');
}
if (env.NODE_ENV === 'production' && !env.COOKIE_SECURE) {
  if (env.ALLOW_INSECURE_COOKIES) {
    console.warn('WARNING: cookies are not marked Secure. Fine for a localhost demo, never for a real deployment.');
  } else {
    problems.push(
      'COOKIE_SECURE must be true in production (or set ALLOW_INSECURE_COOKIES=true for a localhost-only demo)',
    );
  }
}
if (env.NODE_ENV === 'production' && env.ENABLE_DEV_MAILBOX) {
  problems.push('ENABLE_DEV_MAILBOX must not be turned on in production');
}
if (env.JWT_SECRET === env.DATA_ENCRYPTION_KEY) {
  problems.push('JWT_SECRET and DATA_ENCRYPTION_KEY must be different');
}
if (env.STORAGE_DRIVER === 's3' && (!env.S3_BUCKET || !env.S3_REGION)) {
  problems.push('STORAGE_DRIVER=s3 needs S3_BUCKET and S3_REGION');
}
if (env.SMTP_HOST && Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASS)) {
  problems.push('SMTP_USER and SMTP_PASS must be set together');
}
if (env.SMTP_HOST && env.SMTP_SECURE && env.SMTP_PORT === 587) {
  problems.push('Port 587 uses STARTTLS: set SMTP_SECURE=false (or use port 465 with SMTP_SECURE=true)');
}
if (env.NODE_ENV === 'production' && !(env.SMTP_HOST && env.SMTP_USER)) {
  console.warn('WARNING: SMTP is not configured, so no email will be delivered.');
}
if (problems.length) fail(problems);

const mailEnabled = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

export default Object.freeze({
  ...env,
  isProd: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  clientOrigins: env.CLIENT_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  maxFileBytes: Math.round(env.MAX_FILE_SIZE_MB * 1024 * 1024),
  mailEnabled,
  MAIL_FROM: env.MAIL_FROM || (env.SMTP_USER ? `Trelvo <${env.SMTP_USER}>` : 'Trelvo <no-reply@trelvo.local>'),
});
