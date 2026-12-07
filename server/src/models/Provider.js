import mongoose from 'mongoose';
import {
  STATUS,
  CATEGORY_VALUES,
  DOCUMENT_KIND_VALUES,
  REQUIRED_DOCUMENT_KINDS,
  EDITABLE_STATUSES,
} from '../config/constants.js';

const { Schema } = mongoose;

const fileFields = {
  storedName: { type: String, required: true },
  originalName: { type: String, required: true, maxlength: 255 },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  uploadedAt: { type: Date, default: Date.now },
};

const photoSchema = new Schema(fileFields);
const documentSchema = new Schema({
  ...fileFields,
  kind: { type: String, enum: DOCUMENT_KIND_VALUES, required: true },
});

const historySchema = new Schema(
  {
    status: { type: String, enum: Object.values(STATUS), required: true },
    note: { type: String, maxlength: 500 },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const providerSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

    // Copied from User so the admin list can search/sort without a $lookup.
    // Kept in sync in the profile update path.
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true },

    phone: { type: String, trim: true },
    headline: { type: String, trim: true, maxlength: 100 },
    bio: { type: String, trim: true, maxlength: 1000 },

    categories: { type: [{ type: String, enum: CATEGORY_VALUES }], default: [] },
    skills: { type: [{ type: String, trim: true, maxlength: 40 }], default: [] },
    experienceYears: { type: Number, min: 0, max: 60 },
    hourlyRate: { type: Number, min: 0, max: 100000 },

    location: {
      addressLine: { type: String, trim: true, maxlength: 200 },
      city: { type: String, trim: true, maxlength: 60 },
      state: { type: String, trim: true, maxlength: 60 },
      pincode: { type: String, trim: true },
      serviceRadiusKm: { type: Number, min: 1, max: 100, default: 10 },
    },

    photo: photoSchema,
    documents: { type: [documentSchema], default: [] },

    status: { type: String, enum: Object.values(STATUS), default: STATUS.DRAFT, index: true },
    rejectionReason: { type: String, maxlength: 500 },
    submittedAt: Date,
    reviewedAt: Date,
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    history: { type: [historySchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        if (ret._id) {
          ret.id = ret._id.toString();
          delete ret._id;
        }
        delete ret.__v;
        // The on-disk filename is an implementation detail; clients go
        // through /api/files/:providerId/:fileId instead.
        if (ret.photo) delete ret.photo.storedName;
        for (const d of ret.documents || []) delete d.storedName;
        return ret;
      },
    },
  },
);

providerSchema.index({ status: 1, submittedAt: -1 });
providerSchema.index({ 'location.city': 1 });
providerSchema.index({ categories: 1 });
providerSchema.index({ fullName: 1 });
// Admin list: filter by status, sort by newest / submitted.
providerSchema.index({ status: 1, createdAt: -1 });
providerSchema.index({ createdAt: -1 });
providerSchema.index({ reviewedAt: 1, submittedAt: 1 });

providerSchema.virtual('isEditable').get(function isEditable() {
  return EDITABLE_STATUSES.includes(this.status);
});

// What's still missing before the provider can hit "submit". The client shows
// the same list as a checklist, so keep the keys human-readable.
providerSchema.methods.completion = function completion() {
  const loc = this.location || {};
  const docKinds = new Set((this.documents || []).map((d) => d.kind));

  const checks = [
    { key: 'phone', label: 'Phone number', ok: Boolean(this.phone) },
    { key: 'bio', label: 'Short bio', ok: Boolean(this.bio && this.bio.length >= 30) },
    { key: 'photo', label: 'Profile photo', ok: Boolean(this.photo) },
    { key: 'categories', label: 'At least one service category', ok: this.categories.length > 0 },
    { key: 'skills', label: 'At least one skill', ok: this.skills.length > 0 },
    { key: 'experience', label: 'Years of experience', ok: typeof this.experienceYears === 'number' },
    {
      key: 'location',
      label: 'Service location',
      ok: Boolean(loc.addressLine && loc.city && loc.state && loc.pincode),
    },
    ...REQUIRED_DOCUMENT_KINDS.map((kind) => ({
      key: `doc:${kind}`,
      label: kind === 'id_proof' ? 'Government ID' : 'Address proof',
      ok: docKinds.has(kind),
    })),
  ];

  const done = checks.filter((c) => c.ok).length;
  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter((c) => !c.ok).map(({ key, label }) => ({ key, label })),
    ready: done === checks.length,
  };
};

providerSchema.methods.findFile = function findFile(fileId) {
  if (this.photo && this.photo._id.equals(fileId)) return this.photo;
  return this.documents.id(fileId) || null;
};

const Provider = mongoose.model('Provider', providerSchema);
export default Provider;
