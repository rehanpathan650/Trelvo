import nodemailer from 'nodemailer';
import env from '../config/env.js';
import logger from '../lib/logger.js';
import { escapeHtml } from '../lib/helpers.js';
import { runInBackground } from '../lib/background.js';

let transporter = null;
if (env.mailEnabled) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? (env.SMTP_SECURE ? 465 : 587),
    secure: env.SMTP_SECURE,
    // Never fall back to plain text on port 587.
    requireTLS: !env.SMTP_SECURE,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    // Reuse a few connections instead of a TLS handshake per email.
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
    tls: { minVersion: 'TLSv1.2' },
  });
}

export const mailStatus = {
  driver: transporter ? 'smtp' : 'outbox',
  ready: !transporter,
  lastError: null,
  sent: 0,
  failed: 0,
};

// Checks the SMTP login once at startup so a bad password shows up in the
// logs right away instead of on the first signup.
export async function initMail() {
  if (!transporter) {
    if (!env.isTest) logger.info('[mail] SMTP not configured, emails go to the in-memory outbox');
    return mailStatus;
  }
  try {
    await transporter.verify();
    mailStatus.ready = true;
    logger.info(`[mail] SMTP ready (${env.SMTP_HOST} as ${env.SMTP_USER})`);
  } catch (err) {
    mailStatus.ready = false;
    mailStatus.lastError = err.code || err.message;
    logger.error('[mail] SMTP login failed. Check SMTP_USER / SMTP_PASS (Gmail needs an App Password).', {
      reason: err.code,
      response: err.response,
    });
  }
  return mailStatus;
}

export function closeMail() {
  transporter?.close();
}

// Without SMTP, mail lands here instead. Tests read it; in development the
// links are also printed to the console so the flows can be tried locally.
export const outbox = [];

const first = (name = '') => escapeHtml(name.split(' ')[0] || 'there');

function layout({ heading, body, cta, preheader = '' }) {
  const button = cta
    ? `<tr><td style="padding:28px 0 0">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:10px;background:#3b4fd8">
    <a href="${escapeHtml(cta.href)}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px">${escapeHtml(cta.label)}</a>
  </td></tr></table>
</td></tr>
<tr><td style="padding:20px 0 0;font-size:13px;line-height:1.5;color:#6b7280">Button not working? Paste this link into your browser:<br/><a href="${escapeHtml(cta.href)}" style="color:#3b4fd8;word-break:break-all">${escapeHtml(cta.href)}</a></td></tr>`
    : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="color-scheme" content="light"/><meta name="supported-color-schemes" content="light"/><title>Trelvo</title></head>
<body style="margin:0;padding:0;background:#f5f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0f1115;-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f8"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 20px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="width:28px;height:28px;background:#3b4fd8;border-radius:8px;color:#ffffff;font-weight:700;font-size:16px;text-align:center;line-height:28px">T</td>
    <td style="padding-left:10px;font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#0f1115">trelvo</td>
  </tr></table>
</td></tr>
<tr><td style="background:#ffffff;border:1px solid #e4e7ec;border-radius:14px;padding:36px 32px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
  <tr><td style="font-size:22px;font-weight:650;line-height:1.3;letter-spacing:-0.01em;color:#0f1115">${heading}</td></tr>
  <tr><td style="padding-top:12px;font-size:16px;line-height:1.6;color:#374151">${body}</td></tr>
  ${button}
  </table>
</td></tr>
<tr><td style="padding:20px 4px 0;font-size:12px;line-height:1.5;color:#9ca3af">You're receiving this because of activity on your Trelvo account. We never ask for your password by email.</td></tr>
</table>
</td></tr></table></body></html>`;
}

// HTML to a readable plain-text part. Mail clients and spam filters both
// prefer messages that carry one.
function toText(html) {
  return html
    .replace(/<div style="display:none[^>]*>[\s\S]*?<\/div>/i, '')
    .replace(/<(style|title)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|tr|div|h\d)>/gi, '\n')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, '$2: $1')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*/g, '\n\n')
    .trim();
}

const RETRY_DELAYS_MS = [2_000, 10_000, 60_000];
// Errors that will not fix themselves (bad address, bad login).
const isPermanent = (err) => err.responseCode >= 500 || err.code === 'EAUTH' || err.code === 'EENVELOPE';

// unref: a pending retry never keeps the process from shutting down.
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms).unref());

async function deliver(message) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      await transporter.sendMail(message);
      mailStatus.sent += 1;
      mailStatus.ready = true;
      mailStatus.lastError = null;
      return;
    } catch (err) {
      mailStatus.lastError = err.code || err.message;
      if (isPermanent(err) || attempt >= RETRY_DELAYS_MS.length) {
        mailStatus.failed += 1;
        logger.error(`[mail] gave up on "${message.subject}"`, { reason: err.code, response: err.response });
        return;
      }
      logger.warn(`[mail] "${message.subject}" failed, retrying`, { reason: err.code, attempt: attempt + 1 });
      await sleep(RETRY_DELAYS_MS[attempt]);
    }
  }
}

function send({ to, subject, html, link }) {
  if (!transporter || env.ENABLE_DEV_MAILBOX) {
    outbox.push({ to, subject, html, link, at: new Date() });
    if (outbox.length > 50) outbox.shift();
  }
  if (!transporter) {
    if (!env.isTest) logger.info(`[mail] "${subject}" for ${to}${link ? ` -> ${link}` : ''}`);
    return Promise.resolve();
  }
  // Queued in the background: a slow or flaky SMTP server must never hold up
  // or break the request that triggered the email. On serverless hosts the
  // runner keeps the function alive until delivery (and retries) finish.
  runInBackground(deliver({
    from: env.MAIL_FROM,
    ...(env.SUPPORT_EMAIL.endsWith('.local') ? {} : { replyTo: env.SUPPORT_EMAIL }),
    to,
    subject,
    html,
    text: toText(html),
    headers: { 'X-Auto-Response-Suppress': 'All', 'Auto-Submitted': 'auto-generated' },
  }));
  return Promise.resolve();
}

const url = (p) => `${env.APP_URL.replace(/\/$/, '')}${p}`;

export const mail = {
  verifyEmail(user, token) {
    const link = url(`/verify-email?token=${encodeURIComponent(token)}`);
    return send({
      to: user.email,
      subject: 'Confirm your email for Trelvo',
      link,
      html: layout({
        heading: `Hi ${first(user.name)}, confirm your email`,
        body: 'Click the button below to confirm this address. The link works once and expires in 24 hours.',
        cta: { href: link, label: 'Confirm email' },
        preheader: 'Confirm your email to finish setting up Trelvo.',
      }),
    });
  },

  resetPassword(user, token) {
    const link = url(`/reset-password?token=${encodeURIComponent(token)}`);
    return send({
      to: user.email,
      subject: 'Reset your Trelvo password',
      link,
      html: layout({
        heading: 'Reset your password',
        body: "Someone (hopefully you) asked to reset the password on this account. The link works once and expires in 30 minutes. If it wasn't you, ignore this email and nothing changes.",
        cta: { href: link, label: 'Choose a new password' },
        preheader: 'Your password reset link, valid for 30 minutes.',
      }),
    });
  },

  passwordChanged(user) {
    return send({
      to: user.email,
      subject: 'Your Trelvo password was changed',
      html: layout({
        heading: 'Password changed',
        body: `Hi ${first(user.name)}, the password on your account was just changed and other devices were signed out. If this wasn't you, reset your password right away and contact ${escapeHtml(env.SUPPORT_EMAIL)}.`,
      }),
    });
  },

  applicationSubmitted(provider) {
    return send({
      to: provider.email,
      subject: 'We received your application',
      html: layout({
        heading: `Thanks, ${first(provider.fullName)}`,
        body: 'Your profile is in the review queue. Reviews usually take under 48 hours, and you can keep editing while you wait.',
        cta: { href: url('/app'), label: 'Open your dashboard' },
      }),
    });
  },

  applicationApproved(provider) {
    return send({
      to: provider.email,
      subject: "You're approved on Trelvo",
      html: layout({
        heading: 'You are live',
        body: `Good news, ${first(provider.fullName)}. Your documents checked out and your profile is approved. Customers in ${escapeHtml(provider.location?.city || 'your area')} can now find you.`,
        cta: { href: url('/app'), label: 'Open your dashboard' },
      }),
    });
  },

  applicationRejected(provider, reason) {
    return send({
      to: provider.email,
      subject: 'Your Trelvo application needs changes',
      html: layout({
        heading: 'A few things to fix',
        body: `We couldn't approve your profile yet. Here's what the reviewer said:<br/><br/>
<div style="padding:12px 16px;border-left:3px solid #3b4fd8;background:#f5f6f8">${escapeHtml(reason)}</div>
<br/>Update your profile and resubmit whenever you're ready.`,
        cta: { href: url('/app/profile'), label: 'Edit your profile' },
      }),
    });
  },
};
