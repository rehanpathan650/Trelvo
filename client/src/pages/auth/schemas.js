import { z } from 'zod';

// Mirrors the server rules so people see problems before submitting. The
// server still validates everything.
export const email = z.string().trim().min(1, 'Enter your email').email('Enter a valid email address');

export const newPassword = z
  .string()
  .min(10, 'Use at least 10 characters')
  .refine((v) => new TextEncoder().encode(v).length <= 72, 'That password is too long')
  .refine((v) => /[a-z]/i.test(v) && /\d/.test(v), 'Mix in at least one letter and one number');

export const name = z
  .string()
  .trim()
  .min(2, 'Enter your full name')
  .max(80, 'That name is too long')
  .regex(/^[\p{L}\p{M}' .-]+$/u, 'Use letters, spaces, dots, hyphens or apostrophes');

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') });

export const registerSchema = z.object({
  name,
  email,
  password: newPassword,
  terms: z.literal(true, { error: 'Please accept the terms to continue' }),
});

export const codeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

// 0-4, for the strength meter.
export function passwordScore(pw = '') {
  let score = 0;
  if (pw.length >= 10) score += 1;
  if (pw.length >= 14) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^a-z0-9]/i.test(pw)) score += 1;
  return score;
}
