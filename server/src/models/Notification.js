import mongoose from 'mongoose';
import { ObjectId } from './common.js';

/**
 * An alert for one person inside the CRM (the bell at the top), also emailed to them.
 * kinds: handoff (a call was handed to you), handoff_late (a call you asked for, or must make, is late),
 * escalation (a call in your team was missed: the customer may be lost), handoff_done.
 */
const notificationSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, required: true },
    title: { type: String, required: true },
    body: String,
    link: String,
    severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
    activity: { type: ObjectId, ref: 'Activity' },
    lead: { type: ObjectId, ref: 'Lead' },
    deal: { type: ObjectId, ref: 'Deal' },
    from: { type: ObjectId, ref: 'User' },
    readAt: Date,
    emailedAt: Date,
  },
  { timestamps: true },
);
notificationSchema.index({ user: 1, readAt: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
