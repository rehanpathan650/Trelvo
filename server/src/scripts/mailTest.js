// Sends one test email so you can confirm SMTP works before real users do.
//   npm run mail:test -- you@example.com
import env from '../config/env.js';
import nodemailer from 'nodemailer';

const to = process.argv[2];
if (!to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) {
  console.error('Usage: npm run mail:test -- you@example.com');
  process.exit(1);
}
if (!env.mailEnabled) {
  console.error('SMTP is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS in server/.env first.');
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT ?? (env.SMTP_SECURE ? 465 : 587),
  secure: env.SMTP_SECURE,
  requireTLS: !env.SMTP_SECURE,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

try {
  await transporter.verify();
  console.log(`Logged in to ${env.SMTP_HOST} as ${env.SMTP_USER}`);
  const info = await transporter.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: 'Trelvo test email',
    text: 'If you can read this, Trelvo can send email. Nothing else to do.',
    html: '<p>If you can read this, <strong>Trelvo can send email</strong>. Nothing else to do.</p>',
  });
  console.log(`Sent to ${to} (id ${info.messageId}). Check the inbox, and the spam folder the first time.`);
} catch (err) {
  console.error(`Failed: ${err.code || ''} ${err.message}`);
  if (err.code === 'EAUTH') {
    console.error('Gmail rejected the login. Use a 16-character App Password, not your normal password:');
    console.error('  https://myaccount.google.com/apppasswords  (needs 2-Step Verification turned on)');
  }
  process.exitCode = 1;
}
