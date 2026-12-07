import mongoose from 'mongoose';

// One row per signed-in device. The refresh token itself is never stored,
// only its SHA-256. Every refresh rotates it; the previous hashes are kept
// for a while so that a replayed (stolen) token can be recognised and the
// whole session killed.
const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true },
    previousHashes: { type: [String], default: [] },
    ip: String,
    userAgent: String,
    lastUsedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    revokedAt: Date,
    revokedReason: String,
  },
  { timestamps: true },
);

// Mongo cleans up expired sessions on its own.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

sessionSchema.methods.isActive = function isActive() {
  return !this.revokedAt && this.expiresAt > new Date();
};

export default mongoose.model('Session', sessionSchema);
