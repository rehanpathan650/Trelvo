import mongoose from 'mongoose';
import { AUDIT_ACTIONS } from '../config/constants.js';

// Append-only record of who did what. Nothing in the app updates or deletes these.
const auditLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  actorEmail: String,
  action: { type: String, enum: AUDIT_ACTIONS, required: true, index: true },
  targetType: String,
  targetId: mongoose.Schema.Types.ObjectId,
  summary: { type: String, maxlength: 300 },
  ip: String,
  userAgent: String,
  at: { type: Date, default: Date.now, index: true },
});

auditLogSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id?.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

auditLogSchema.index({ target: 1, at: -1 });

export default mongoose.model('AuditLog', auditLogSchema);
