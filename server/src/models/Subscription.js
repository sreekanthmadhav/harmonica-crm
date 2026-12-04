import mongoose from 'mongoose';
import { ObjectId, ownerField, baseOptions } from './common.js';

const subscriptionSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    account: { type: ObjectId, ref: 'Account', required: true, index: true },
    deal: { type: ObjectId, ref: 'Deal' },
    product: { type: ObjectId, ref: 'Product' },
    planName: { type: String, required: true },
    devices: { type: Number, default: 1 },
    mrr: { type: Number, default: 0 },
    billingCycle: { type: String, enum: ['monthly', 'quarterly', 'yearly'], default: 'yearly' },
    startDate: { type: Date, default: Date.now },
    renewalDate: { type: Date, index: true },
    status: { type: String, enum: ['trial', 'active', 'past_due', 'cancelled'], default: 'active', index: true },
    autoRenew: { type: Boolean, default: true },
    renewalNotifiedFor: Date,
    notes: String,
    owner: ownerField,
    createdBy: { type: ObjectId, ref: 'User' },
  },
  baseOptions,
);

subscriptionSchema.virtual('arr').get(function arr() {
  return (this.mrr || 0) * 12;
});

export default mongoose.model('Subscription', subscriptionSchema);
