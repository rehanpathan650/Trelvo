# Trelvo

Trelvo is a service provider onboarding portal built on the MERN stack. Home service professionals (electricians, cleaners, salon staff, tutors and so on) create an account, build a profile, upload verification documents and submit it for review. Admins review each application, open the documents, and either approve it or send it back with written remarks.

The name doesn't describe the product on purpose. It's short, easy to say in most languages, and not tied to one trade or city.

- **Frontend:** React 18, Vite 8, Tailwind CSS 3 with design tokens, Framer Motion, GSAP ScrollTrigger, TanStack Query, React Hook Form + Zod
- **Backend:** Node 20+, Express 4, MongoDB with Mongoose 8, Zod 4, JWT access tokens with rotating refresh sessions
- **Tooling:** node:test + Supertest + mongodb-memory-server, Vitest + Testing Library, Playwright, ESLint 9, Prettier, Docker


## Live demo

| | |
|---|---|
| **App** | https://trelvo-nu.vercel.app |
| **API** | https://trelvo-api.vercel.app (health: [/api/health](https://trelvo-api.vercel.app/api/health), docs: [/api/docs](https://trelvo-api.vercel.app/api/docs)) |
| **Repository** | https://github.com/rehanpathan650/Trelvo |

Test accounts on the live demo:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@trelvo.local` | shared in the submission email |
| Provider (approved, with documents) | `ravi.kumar@demo.trelvo.local` | `demo-pass-2026` |

Or register a new provider with your own email to see the verification and status emails.

![Admin dashboard](docs/screenshots/10-admin-dashboard.png)

---

## Contents

1. [Features](#features)
2. [Screenshots](#screenshots)
3. [Quick start (local)](#quick-start-local)
4. [Deployment (Vercel + MongoDB Atlas)](#deployment-vercel--mongodb-atlas)
5. [Docker](#docker)
6. [Environment variables](#environment-variables)
7. [Tests and checks](#tests-and-checks)
8. [API reference](#api-reference)
9. [Security](#security)
10. [Design system](#design-system)
11. [Project structure](#project-structure)
12. [Known gaps and next steps](#known-gaps-and-next-steps)

---

## Features

**Providers**

- Register, log in, log out, log out of every device
- Email verification (required before submitting), password reset by email, change password
- Five-step profile wizard: about you and photo, services and skills, service area, documents, review and submit
- Up to 5 categories and 15 skills, experience, optional hourly rate, address and service radius
- Profile photo and verification documents (ID proof, address proof, certificates) with upload progress
- Live completion checklist and application status with a full history timeline
- Editing is allowed while the application is a draft, in review, or sent back; locked after approval
- Settings: account details, password, signed-in devices (revoke any), delete account

**Admins**

- Dashboard with totals by status, top categories, a 14-day submissions chart, average review time and the pending queue
- Provider list with search (name, email, phone, skills, city), filters (status, category, city), sorting and pagination
- Provider detail with every field, a document viewer for images and PDFs, approve, or reject with required remarks
- Activity log of every admin action (sign-ins, application views, document views, decisions, security changes)
- Inbox for messages sent through the public contact form
- Optional TOTP two-step verification (Google Authenticator, 1Password, Authy and others)
- Admin accounts can only be created with the seed script, never through sign-up

**Public site**

Home, How it works, Categories, FAQ, About, Contact (with a honeypot field), Privacy, Terms and Security pages.

**Across the app:** light and dark themes, responsive down to 360px, keyboard and screen reader support, lazy-loaded routes, an enter-only page transition, and emails for verification, password reset, submission, approval and rejection.

---

## Screenshots

All 17 are in [docs/screenshots](docs/screenshots). Regenerate them with `npm run screenshots` in `client/` while the app runs locally with demo data.

| | |
|---|---|
| **Landing page**<br><img src="docs/screenshots/01-landing.png" width="420"> | **Register**<br><img src="docs/screenshots/04-register.png" width="420"> |
| **Profile wizard**<br><img src="docs/screenshots/07-provider-onboarding.png" width="420"> | **Provider overview**<br><img src="docs/screenshots/06-provider-overview.png" width="420"> |
| **Application status**<br><img src="docs/screenshots/08-provider-status.png" width="420"> | **Admin dashboard**<br><img src="docs/screenshots/10-admin-dashboard.png" width="420"> |
| **Providers list with search and filters**<br><img src="docs/screenshots/11-admin-providers.png" width="420"> | **Provider detail with documents**<br><img src="docs/screenshots/12-admin-provider-detail.png" width="420"> |
| **Activity log**<br><img src="docs/screenshots/13-admin-activity.png" width="420"> | **Dark mode**<br><img src="docs/screenshots/15-dark-admin-dashboard.png" width="420"> |
| **Mobile landing**<br><img src="docs/screenshots/16-mobile-landing.png" width="420"> | **Mobile provider overview**<br><img src="docs/screenshots/17-mobile-provider.png" width="420"> |

## Quick start (local)

Requirements: Node 20.11+ and MongoDB 6+ (local install, Docker, or Atlas).

```powershell
# 1. API
cd server
npm install
copy .env.example .env
```

Open `server/.env` and set at least:

- `JWT_SECRET` and `DATA_ENCRYPTION_KEY`: two **different** random values. Generate each with
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
  The server refuses to start with short, repetitive or placeholder secrets.
- `MONGO_URI` if your database isn't at `mongodb://127.0.0.1:27017/trelvo`
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters, a letter and a number)

```powershell
npm run seed:admin      # creates the admin account
npm run seed:demo       # optional: 18 demo providers, password demo-pass-2026
npm run dev             # http://localhost:5000, API docs at /api/docs
```

```powershell
# 2. Web app (second terminal)
cd client
npm install
npm run dev             # http://localhost:5173
```

The Vite dev server proxies `/api` to the API, so the app and the API share one origin and the cookies can stay `SameSite=Strict`.

**Email.** Without SMTP login details, emails aren't sent: the verification and reset links are printed in the API console (and kept in the dev mailbox), so every flow still works locally. To send real email through Gmail:

1. Turn on 2-Step Verification for the Google account, then create an App Password at https://myaccount.google.com/apppasswords.
2. In `server/.env` set `SMTP_USER` to the Gmail address and `SMTP_PASS` to the 16-character App Password (spaces are fine). `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465` and `SMTP_SECURE=true` are already filled in.
3. Check it: `npm run mail:test -- you@example.com` (from `server/`). The API also logs `[mail] SMTP ready` at startup, and `/api/health` reports `"mail": "up"`.

Emails are sent in the background over a pooled TLS connection, with a plain-text part and up to three retries on temporary failures. Gmail allows about 500 messages a day; for more, point the same `SMTP_*` settings at a transactional provider (Brevo, Postmark, SES).

---

## Deployment (Vercel + MongoDB Atlas)

The live demo runs on two Vercel projects that share one MongoDB Atlas database:

- **`trelvo`** (repo root, [vercel.json](vercel.json)): builds the React app and serves the API from the same address through [api/index.js](api/index.js). Same origin means `SameSite=strict` cookies work and visitors' real IPs reach the rate limiter.
- **`trelvo-api`** (`server/`, [server/vercel.json](server/vercel.json)): the API on its own, for direct API access and the Swagger docs.

Things that are different on serverless:

- **Uploads** are stored in MongoDB (GridFS, `STORAGE_DRIVER=gridfs`), because a function's disk is temporary.
- **Uploads are capped at 4 MB**, under Vercel's 4.5 MB request limit.
- **Emails** are handed to Vercel's `waitUntil` so they finish sending, retries included, after the response.

To deploy your own copy:

1. Create a free MongoDB Atlas cluster, a database user, and allow access from `0.0.0.0/0`.
2. `vercel link` in the repo root (and in `server/` for the standalone API).
3. Set these production variables in each project:
   - `NODE_ENV=production`
   - `MONGO_URI`
   - two different random values for `JWT_SECRET` and `DATA_ENCRYPTION_KEY`
   - `COOKIE_SECURE=true`
   - `TRUST_PROXY=1`
   - `STORAGE_DRIVER=gridfs`
   - `MAX_FILE_SIZE_MB=4`
   - `APP_URL` and `CLIENT_ORIGIN` (the app's URL)
   - the `SMTP_*` values
4. `vercel deploy --prod`.
5. Seed the admin and demo data from your machine against Atlas:
   - `NODE_ENV=development STORAGE_DRIVER=gridfs MONGO_URI=<atlas uri> npm run seed:admin`
   - the same with `seed:demo`

## Docker

```powershell
copy server\.env.example server\.env   # then set the secrets and admin details
docker compose up --build
docker compose exec api npm run seed:admin
```

Open http://localhost:8080. nginx serves the built app and proxies `/api` to the API container. MongoDB data and uploads live in named volumes.

- The API image runs as the non-root `node` user, with a read-only root filesystem, `no-new-privileges`, tini as PID 1 and a health check.
- The web image is `nginx-unprivileged` with security headers and a strict CSP.
- The compose file serves plain http on localhost, so it sets `ALLOW_INSECURE_COOKIES=true`. **On a real deployment** put TLS in front, set `COOKIE_SECURE=true` and remove that flag. The API refuses to start in production with insecure cookies unless that flag is set.
- Virus scanning: `docker compose --profile scan up --build` also starts ClamAV. Set `CLAMAV_HOST=clamav` for the API.

### Scaling

The API keeps nothing in memory that matters between requests: sessions are in MongoDB, rate-limit counters in Redis, uploads on a shared volume (or S3). So it scales by running more copies.

- **Docker:** compose starts 2 API containers plus Redis by default. `docker compose up --build --scale api=4` runs four; nginx re-resolves the service name every 10 seconds, spreads requests across them and retries a failed copy once.
- **One machine without Docker:** `npm run start:cluster` starts one worker per CPU core (or `WEB_CONCURRENCY`) and replaces any that crash. Set `REDIS_URL` so the workers share rate limits.
- **Database:** indexes cover the admin list's filters and sorts, the dashboard's aggregates are cached for 15 seconds per process (cleared when an admin reviews), and each process keeps a pool of 20 connections.
- **Email** is queued in the background so a slow mail server never slows a request.
- **Frontend:** every route is a lazy-loaded chunk, and hashed assets are cached for a year by nginx.

---

## Environment variables

### server/.env

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | `production` turns on HSTS, JSON logs, and stricter checks |
| `PORT` | `5000` | |
| `MONGO_URI` | required | |
| `JWT_SECRET` | required | 32+ chars, no placeholders. Signs access tokens |
| `DATA_ENCRYPTION_KEY` | required | 32+ chars, different from `JWT_SECRET`. Encrypts TOTP secrets (AES-256-GCM) |
| `ACCESS_TOKEN_TTL_MIN` | `15` | Access token lifetime |
| `REFRESH_TOKEN_TTL_DAYS` | `30` | Session lifetime; refresh tokens rotate on every use |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Comma separated CORS and CSRF allow-list |
| `APP_URL` | `http://localhost:5173` | Used to build links in emails |
| `COOKIE_SECURE` | `true` in production | Must be `true` in production |
| `COOKIE_SAMESITE` | `strict` | `none` requires `COOKIE_SECURE=true` |
| `ALLOW_INSECURE_COOKIES` | `false` | Localhost demo only (docker compose) |
| `TRUST_PROXY` | `0` | Number of proxies in front (1 behind nginx) |
| `STORAGE_DRIVER` | `local` | `local` or `s3` |
| `UPLOAD_DIR` | `uploads` | Local driver. Resolved relative to `server/` |
| `MAX_FILE_SIZE_MB` | `5` | Per file, max 25 |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT` | | S3 driver. Run `npm install @aws-sdk/client-s3` too |
| `CLAMAV_HOST`, `CLAMAV_PORT` | empty, `3310` | Scan every upload with clamd before storing it |
| `ENABLE_API_DOCS` | `true` outside production | Swagger UI at `/api/docs` |
| `ENABLE_DEV_MAILBOX` | `false` | Exposes `GET /api/dev/mailbox` for the e2e test. Refused in production |
| `LOG_LEVEL` | `info` in production, `debug` otherwise | `error`, `warn`, `info`, `debug` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | | Gmail defaults are prefilled; mail is only sent once `SMTP_USER` and `SMTP_PASS` are set |
| `MAIL_FROM` | `Trelvo <SMTP_USER>` | Sender shown to recipients |
| `REDIS_URL` | | Shared rate-limit counters across API processes |
| `WEB_CONCURRENCY` | `0` | Workers for `npm run start:cluster` (0 = one per CPU core) |
| `MAIL_FROM`, `SUPPORT_EMAIL` | | |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | | Read by `npm run seed:admin` only |

### client/.env

| Variable | Default | Notes |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | Leave as is unless the API lives on another origin |
| `VITE_DEV_API_TARGET` | `http://localhost:5000` | Where the dev proxy sends `/api` |

---

## Tests and checks

```powershell
cd server
npm test              # 31 API integration tests on an in-memory MongoDB
npm run lint

cd ../client
npm test              # Vitest + Testing Library form tests
npm run lint
npm run build
```

The backend tests cover registration, login, lockout after failed attempts, NoSQL injection, CSRF (missing header and foreign origin), refresh token rotation and reuse detection, logout and session revocation, cross-user session access, email verification gating, single-use verification and reset tokens, password change, admin TOTP (setup, encrypted at rest, replay refused), role checks re-read from the database, file type spoofing, cross-user file access, file response headers, the submit, approve and reject flow, the audit log, account deletion, pagination caps, regex escaping, the contact honeypot, body size limits and security headers.

### End-to-end test

One Playwright test walks the whole happy path: register, confirm the email, fill every wizard step, upload a photo and documents, submit, then sign in as admin and approve.

1. Set `ENABLE_DEV_MAILBOX=true` in `server/.env` and start the API and the web app.
2. Install a browser once: `npx playwright install chromium`, or use an installed one with `E2E_CHANNEL=msedge` or `chrome`.
3. Run it:

```powershell
cd client
$env:E2E_ADMIN_PASSWORD = "<your admin password>"
npm run test:e2e
```

---

## API reference

Base URL `/api`. Every `POST`, `PATCH` and `DELETE` must send `X-Requested-With: XMLHttpRequest`. Full schemas are in Swagger at `/api/docs`, and `docs/Trelvo.postman_collection.json` has every request ready to run.

| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | public | Liveness and database status |
| GET | `/meta` | public | Categories, document kinds, upload limits |
| POST | `/contact` | public | Contact form (honeypot, 5 per hour per IP) |
| POST | `/auth/register` | public | Create a provider account and start a session |
| POST | `/auth/login` | public | Password sign-in; may answer `twoFactorRequired` |
| POST | `/auth/login/2fa` | public | Finish sign-in with a TOTP code |
| POST | `/auth/refresh` | cookie | Rotate the refresh token, issue a new access token |
| POST | `/auth/logout` | cookie | Revoke this session |
| POST | `/auth/logout-all` | signed in | Revoke every session |
| GET | `/auth/me` | signed in | Current user |
| POST | `/auth/verify-email` | public | Confirm email with the emailed token |
| POST | `/auth/verify-email/resend` | signed in | Send a new verification email |
| POST | `/auth/forgot-password` | public | Email a reset link (same answer for any email) |
| POST | `/auth/reset-password` | public | Set a new password, revoke all sessions |
| GET | `/account/sessions` | signed in | List signed-in devices |
| DELETE | `/account/sessions/:id` | signed in | Sign out one device |
| POST | `/account/password` | signed in | Change password, sign out other devices |
| DELETE | `/account` | provider | Delete account, profile and files |
| POST | `/account/2fa/setup` | admin | Start TOTP setup (secret and QR code) |
| POST | `/account/2fa/enable` | admin | Confirm setup with a code |
| POST | `/account/2fa/disable` | admin | Turn TOTP off (password and code) |
| GET | `/providers/me` | provider | Own profile and completion checklist |
| PATCH | `/providers/me` | provider | Update profile fields |
| POST | `/providers/me/photo` | provider | Upload or replace the photo |
| POST | `/providers/me/documents` | provider | Upload a document |
| DELETE | `/providers/me/documents/:docId` | provider | Remove a document |
| POST | `/providers/me/submit` | provider | Submit for review (verified email required) |
| GET | `/files/:providerId/:fileId` | owner or admin | Stream a stored file |
| GET | `/admin/stats` | admin | Dashboard numbers |
| GET | `/admin/providers` | admin | Search, filter, sort, paginate |
| GET | `/admin/providers/:id` | admin | Full application |
| PATCH | `/admin/providers/:id/status` | admin | Approve, or reject with remarks |
| GET | `/admin/activity` | admin | Audit log |
| GET | `/admin/messages` | admin | Contact form messages |

Errors always look like `{ "success": false, "message": "...", "code"?: "...", "details"?: [{ "field", "message" }] }`.

---

## Security

**Sessions**

- Short-lived access JWT (15 minutes) in an `httpOnly` cookie scoped to `/api`. The refresh token is an opaque random value in a separate `httpOnly` cookie scoped to `/api/auth`.
- Each sign-in creates a `Session` row that stores only the SHA-256 of the refresh token. Every refresh rotates it. If an old token is presented again, the whole session is revoked, since that means a copy exists somewhere else.
- Every request re-reads the session and the user, so revoking a device, logging out, or changing someone's role takes effect immediately.
- Users can list their devices and sign any of them out. Changing a password signs out every other device; resetting one signs out all of them.

**Accounts**

- bcrypt with 12 rounds. Passwords need 10+ characters with a letter and a number, and are capped at 72 **bytes** (bcrypt ignores anything after that).
- Five failed attempts lock the account for 15 minutes. Unknown emails and locked accounts take the same time to answer as a real check, so timing doesn't reveal which accounts exist. Forgot-password gives the same response for every email.
- Email verification is required before an application can be submitted. Verification and reset tokens are random, stored only as hashes, single-use (consumed atomically) and expire (24 hours and 30 minutes).
- Optional TOTP for admins (RFC 6238, ±30 seconds of drift, replay of a used code refused). The secret is encrypted at rest with AES-256-GCM.
- Admins exist only through `npm run seed:admin`. Sign-up can only create providers.

**Authorization and input**

- Role checks use the database row, never a token claim. Reading another provider's file returns 404, the same as a file that doesn't exist, so ids can't be probed.
- Every body, query and route parameter goes through a strict Zod schema; unknown keys are rejected, which also blocks mass assignment (for example sending `status: "approved"`).
- `express-mongo-sanitize` strips `$` and `.` operators, `hpp` blocks parameter pollution, search input is regex-escaped, and page sizes are capped at 50.
- JSON bodies are limited to 50 KB. Everything put into an email is HTML-escaped.

**Uploads**

- Files are held in memory and identified by their **magic bytes**; the declared type and extension are ignored. Only JPG, PNG, WEBP and PDF are accepted, up to 4 MB (`MAX_FILE_SIZE_MB`).
- Optional ClamAV scan before storage. Files get random 128-bit names, live outside any static folder (or in a private S3 bucket), and are only streamed through an authenticated route with `X-Content-Type-Options: nosniff`, `Content-Disposition` and a sandboxing CSP.
- Every time an admin opens a document it's written to the audit log.

**HTTP and infrastructure**

- Helmet with a `default-src 'none'` CSP on the API, HSTS in production, `Referrer-Policy: no-referrer`. nginx adds a strict CSP for the app (no inline scripts; the theme script is a file for that reason), `X-Frame-Options` and a Permissions Policy. Fonts are self-hosted.
- CORS allow-list with credentials. CSRF defense in layers: `SameSite=Strict` cookies, a required custom header on every state-changing request, and an `Origin` allow-list check.
- Rate limits: 600 requests per 15 minutes per IP overall, 20 failed auth attempts per 15 minutes, 5 password-reset or verification emails per hour, 5 contact messages per hour, 60 uploads per hour.
- Environment validated at startup: weak or placeholder secrets, reused secrets, or insecure cookies in production stop the server from starting.
- Structured logs with request ids; anything that looks like a password, token, secret, cookie or code is redacted before it's written.
- Graceful shutdown on SIGTERM and SIGINT, a health check endpoint, non-root containers, exact dependency versions (`save-exact`), and `npm audit` reporting 0 known vulnerabilities at the time of writing.

---

## Design system

No orange anywhere. The accent is a cobalt indigo, with cool neutrals. All tokens are CSS variables (`client/src/styles/index.css`) consumed through Tailwind, so light and dark themes swap in one place.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| paper | `#F7F8FA` | `#0A0C10` | Page background |
| surface | `#FFFFFF` | `#11141A` | Cards, inputs |
| sunken | `#EFF1F5` | `#181C24` | Wells, table headers |
| ink | `#0E1116` | `#E8EBF1` | Primary text |
| muted | `#545D6C` | `#9CA5B4` | Secondary text (AA on surface) |
| subtle | `#808998` | `#707989` | Placeholders, icons |
| line | `#E2E5EB` | `#252A35` | Borders |
| accent | `#3B4FD8` | `#8A99FF` | Primary actions, links, focus |
| accent-soft | `#ECEFFD` | `#1C2142` | Selected states |
| info | `#0E7490` | `#5EC8E2` | "In review" |
| ok | `#047857` | `#34D399` | Success, approved |
| warn | `#926400` | `#EAC454` | Warnings |
| bad | `#BE2440` | `#FF7A8C` | Errors, rejected |

**Type:** Geist for everything, Geist Mono for codes and counters, both self-hosted. Scale 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 / 48 / 60 px. Body text is 16px with a 1.6 line height; headings tighten tracking as they grow. Spacing follows an 8px grid, and controls are at least 44px tall.

**Components** (`client/src/components/ui`): Button, Input, PasswordInput, Select, Textarea, Checkbox, RadioGroup, Switch, Tabs, Accordion, Modal, Drawer, Tooltip, Badge, StatusBadge, Avatar, Card, Table, Pagination, Skeleton, EmptyState, ProgressRing, FileDrop (with upload progress), TagInput, and toasts through Sonner.

**Motion:** GSAP ScrollTrigger drives the marketing pages (headline reveal, the scroll-linked progress rail on "How it works"). Framer Motion handles UI state: modals, drawers, tabs, accordions and the enter-only page transition. Everything respects `prefers-reduced-motion`.

---

## Project structure

```
.
├── client/                     React app
│   ├── e2e/                    Playwright happy path
│   ├── public/                 favicon, theme bootstrap script
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/         SiteLayout (marketing), AppShell (dashboard), PageHeader + breadcrumbs
│   │   │   ├── motion/         Reveal, SplitHeadline, CountUp, PageTransition
│   │   │   └── ui/             component library
│   │   ├── context/            Auth and Theme providers
│   │   ├── hooks/              TanStack Query hooks, protected file loader
│   │   ├── lib/                API client (refresh handling), utilities
│   │   ├── pages/
│   │   │   ├── marketing/      Home, How it works, Categories, FAQ, About, Contact, Legal
│   │   │   ├── auth/           Login (with 2FA), Register, Forgot, Reset, Verify
│   │   │   ├── provider/       Overview, profile wizard, status
│   │   │   ├── admin/          Dashboard, Providers, Provider detail, Activity, Messages
│   │   │   └── account/        Settings (shared)
│   │   ├── routes/             route guards
│   │   └── test/               Vitest setup and form tests
│   ├── nginx.conf
│   └── Dockerfile
├── server/                     Express API
│   ├── src/
│   │   ├── config/             env validation, constants, database
│   │   ├── controllers/        auth, account, provider, admin, file, contact
│   │   ├── docs/openapi.yaml   Swagger spec
│   │   ├── lib/                logger, errors, crypto (AES-GCM), TOTP, file signatures
│   │   ├── middleware/         auth, security (CSRF, rate limits, request ids), upload, validation, errors
│   │   ├── models/             User, Provider, Session, OneTimeToken, AuditLog, ContactMessage
│   │   ├── routes/
│   │   ├── scripts/            seedAdmin, seedDemo
│   │   ├── services/           sessions, one-time tokens, email, storage (local/S3), virus scan, audit
│   │   └── validators/         Zod schemas
│   ├── tests/                  API integration tests
│   └── Dockerfile
├── docs/
│   ├── Trelvo.postman_collection.json
│   └── screenshots/
└── docker-compose.yml
```

---

## Known gaps and next steps

- **Google sign-in** (a bonus item) isn't implemented.
- **Email retries** run inside the API process (on Vercel, inside `waitUntil`). A durable queue such as BullMQ would survive restarts.
- The **S3 storage driver** and **ClamAV scanning** are written but were not exercised against a real bucket or clamd.
- **2FA recovery codes** aren't implemented. An admin who loses their authenticator re-runs `npm run seed:admin`, which resets the password, clears two-step verification and revokes every session.
- **Redis-backed rate limiting** (for several API instances) works in code but was not run against a real Redis server. On Vercel each function instance keeps its own counts.
- The **Docker images** were written but not built in this environment.
