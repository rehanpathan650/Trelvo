import mongoose from 'mongoose';

// Email verification and password reset links. Only the hash is stored, and
// a token is dead the moment it's used.
const oneTimeTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['verify_email', 'reset_password'], required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
  usedAt: Date,
  createdAt: { type: Date, default: Date.now },
});

oneTimeTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('OneTimeToken', oneTimeTokenSchema);
