import { z } from 'zod';
import mongoose from 'mongoose';
import { CATEGORY_VALUES, DOCUMENT_KIND_VALUES, STATUS } from '../config/constants.js';

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);

// bcrypt only looks at the first 72 bytes, so anything longer would give a
// false sense of security. Count bytes, not characters (emoji are 4 bytes).
const password = z
  .string()
  .min(10, 'Use at least 10 characters')
  .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password is too long (72 bytes max)')
  .refine((v) => /[a-z]/i.test(v) && /\d/.test(v), 'Mix in at least one letter and one number');

const name = z
  .string()
  .trim()
  .min(2, 'Name is too short')
  .max(80, 'Name is too long')
  .regex(/^[\p{L}\p{M}' .-]+$/u, 'Name can only contain letters, spaces, dots, hyphens and apostrophes');

export const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id');

/* ---------------------------------- auth --------------------------------- */

const loginPassword = z.string().min(1, 'Password is required').max(200);
const token = z.string().trim().min(20).max(100);
const totpCode = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit code');

export const registerSchema = z.object({ name, email, password }).strict();

export const loginSchema = z.object({ email, password: loginPassword }).strict();

export const twoFactorLoginSchema = z.object({ challenge: z.string().min(10).max(1000), code: totpCode }).strict();

export const emailOnlySchema = z.object({ email }).strict();

export const tokenSchema = z.object({ token }).strict();

export const resetPasswordSchema = z.object({ token, password }).strict();

export const changePasswordSchema = z
  .object({ currentPassword: loginPassword, newPassword: password })
  .strict()
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: 'Pick a password you have not used here before',
    path: ['newPassword'],
  });

export const confirmPasswordSchema = z.object({ password: loginPassword }).strict();

export const totpSchema = z.object({ code: totpCode }).strict();

export const disableTwoFactorSchema = z.object({ password: loginPassword, code: totpCode }).strict();

export const contactSchema = z
  .object({
    name,
    email,
    topic: z.enum(['providers', 'partnerships', 'support', 'other']).default('other'),
    message: z.string().trim().min(20, 'Tell us a little more (20 characters or more)').max(2000),
    // Honeypot. Real people never see this field.
    website: z.string().max(200).optional(),
  })
  .strict();

/* -------------------------------- provider ------------------------------- */

const skill = z.string().trim().min(1).max(40);

export const profileUpdateSchema = z
  .object({
    fullName: name,
    phone: z
      .string()
      .trim()
      .regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    headline: z.string().trim().max(100),
    bio: z.string().trim().max(1000, 'Keep your bio under 1000 characters'),
    categories: z
      .array(z.enum(CATEGORY_VALUES))
      .max(5, 'Pick up to 5 categories')
      .transform((arr) => [...new Set(arr)]),
    skills: z
      .array(skill)
      .max(15, 'Up to 15 skills please')
      .transform((arr) => [...new Map(arr.map((s) => [s.toLowerCase(), s])).values()]),
    experienceYears: z.coerce.number().int().min(0).max(60),
    hourlyRate: z.coerce.number().int().min(0).max(100000).nullable(),
    location: z
      .object({
        addressLine: z.string().trim().max(200),
        city: z.string().trim().max(60),
        state: z.string().trim().max(60),
        pincode: z
          .string()
          .trim()
          .regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code'),
        serviceRadiusKm: z.coerce.number().int().min(1).max(100),
      })
      .partial()
      .strict(),
  })
  .partial()
  .strict();

export const documentUploadSchema = z.object({
  kind: z.enum(DOCUMENT_KIND_VALUES, { error: 'Pick what kind of document this is' }),
});

export const docParamSchema = z.object({ docId: objectId });

export const fileParamSchema = z.object({ providerId: objectId, fileId: objectId });

/* --------------------------------- admin --------------------------------- */

export const listProvidersSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional(),
  status: z.enum(Object.values(STATUS)).optional(),
  category: z.enum(CATEGORY_VALUES).optional(),
  city: z.string().trim().max(60).optional(),
  sort: z.enum(['newest', 'oldest', 'name', 'submitted']).default('newest'),
});

export const idParamSchema = z.object({ id: objectId });

export const pageSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const activitySchema = pageSchema.extend({
  action: z.string().trim().max(60).optional(),
});

export const reviewSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal(STATUS.APPROVED),
    remarks: z.string().trim().max(500).optional(),
  }),
  z.object({
    status: z.literal(STATUS.REJECTED),
    remarks: z
      .string({ error: 'Tell the provider why their application was rejected' })
      .trim()
      .min(10, 'Give the provider a bit more detail (at least 10 characters)')
      .max(500),
  }),
]);
