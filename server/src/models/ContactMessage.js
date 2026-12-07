import mongoose from 'mongoose';

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    email: { type: String, required: true, maxlength: 254 },
    topic: { type: String, enum: ['providers', 'partnerships', 'support', 'other'], default: 'other' },
    message: { type: String, required: true, maxlength: 2000 },
    ip: String,
    handled: { type: Boolean, default: false },
  },
  { timestamps: true },
);

contactMessageSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id?.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.ip;
    return ret;
  },
});

contactMessageSchema.index({ createdAt: -1 });

export default mongoose.model('ContactMessage', contactMessageSchema);
