import OneTimeToken from '../models/OneTimeToken.js';
import { randomToken, sha256 } from '../lib/crypto.js';

// Issuing a new token of a type kills any older unused ones of that type.
export async function issueToken(userId, { type, ttlMs }) {
  await OneTimeToken.deleteMany({ user: userId, type, usedAt: null });
  const raw = randomToken();
  await OneTimeToken.create({ user: userId, type, tokenHash: sha256(raw), expiresAt: new Date(Date.now() + ttlMs) });
  return raw;
}

// Atomically marks the token as used, so two parallel requests can't both win.
export async function consumeToken(raw, type) {
  if (typeof raw !== 'string' || raw.length < 20 || raw.length > 100) return null;
  return OneTimeToken.findOneAndUpdate(
    { tokenHash: sha256(raw), type, usedAt: null, expiresAt: { $gt: new Date() } },
    { usedAt: new Date() },
    { new: true },
  );
}
