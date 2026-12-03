import mongoose from 'mongoose';

export const { ObjectId } = mongoose.Schema.Types;

export const ownerField = { type: ObjectId, ref: 'User', index: true };

export const consentSchema = new mongoose.Schema(
  {
    email: { type: Boolean, default: true },
    whatsapp: { type: Boolean, default: false },
    sms: { type: Boolean, default: false },
  },
  { _id: false },
);

export const addressSchema = new mongoose.Schema(
  { line1: String, line2: String, city: String, state: String, country: { type: String, default: 'India' }, pincode: String },
  { _id: false },
);

export const baseOptions = {
  timestamps: true,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true },
};
