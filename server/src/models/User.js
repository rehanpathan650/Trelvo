import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ROLES, LOCKOUT } from '../config/constants.js';

export const BCRYPT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.PROVIDER, index: true },

    emailVerifiedAt: Date,
    passwordChangedAt: Date,

    failedLogins: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, select: false },
    lastLoginAt: Date,

    twoFactor: {
      enabled: { type: Boolean, default: false },
      // Encrypted with DATA_ENCRYPTION_KEY, never stored in the clear.
      secret: { type: String, select: false },
      pendingSecret: { type: String, select: false },
      // Last accepted time step, so a code can't be replayed inside its window.
      lastStep: { type: Number, default: -1, select: false },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        if (ret._id) {
          ret.id = ret._id.toString();
          delete ret._id;
        }
        delete ret.__v;
        delete ret.password;
        delete ret.failedLogins;
        delete ret.lockedUntil;
        ret.emailVerified = Boolean(ret.emailVerifiedAt);
        ret.twoFactorEnabled = Boolean(ret.twoFactor?.enabled);
        delete ret.twoFactor;
        return ret;
      },
    },
  },
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
  if (!this.isNew) this.passwordChangedAt = new Date();
  next();
});

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockedUntil && this.lockedUntil > Date.now());
};

userSchema.methods.registerFailedLogin = async function registerFailedLogin() {
  this.failedLogins = (this.failedLogins || 0) + 1;
  if (this.failedLogins >= LOCKOUT.MAX_ATTEMPTS) {
    this.lockedUntil = new Date(Date.now() + LOCKOUT.WINDOW_MS);
    this.failedLogins = 0;
  }
  await this.save({ validateBeforeSave: false });
};

userSchema.methods.registerSuccessfulLogin = async function registerSuccessfulLogin() {
  this.failedLogins = 0;
  this.lockedUntil = undefined;
  this.lastLoginAt = new Date();
  await this.save({ validateBeforeSave: false });
};

export default mongoose.model('User', userSchema);
