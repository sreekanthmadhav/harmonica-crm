import mongoose from 'mongoose';
import { CHANNELS } from '../config/pipeline.js';
import { ObjectId, baseOptions } from './common.js';

const messageSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    channel: { type: String, enum: CHANNELS, required: true },
    direction: { type: String, enum: ['outbound', 'inbound'], default: 'outbound' },
    to: String,
    // Who it came from, for inbound messages (email address or phone).
    from: String,
    attachments: [{ _id: false, attachment: { type: ObjectId, ref: 'Attachment' }, name: String, type: { type: String }, size: Number }],
    // Logged by hand: a reply pasted into the CRM, or a WhatsApp sent from the phone app.
    manual: { type: Boolean, default: false },
    subject: String,
    body: String,
    status: { type: String, enum: ['queued', 'sending', 'sent', 'delivered', 'failed', 'skipped', 'cancelled'], default: 'queued', index: true },
    scheduledAt: { type: Date, default: Date.now, index: true },
    sentAt: Date,
    error: String,
    provider: String,
    providerMessageId: String,
    simulated: { type: Boolean, default: false },
    automation: { type: ObjectId, ref: 'Automation' },
    stepIndex: Number,
    campaign: { type: ObjectId, ref: 'Campaign' },
    lead: { type: ObjectId, ref: 'Lead', index: true },
    contact: { type: ObjectId, ref: 'Contact', index: true },
    account: { type: ObjectId, ref: 'Account' },
    deal: { type: ObjectId, ref: 'Deal' },
    createdBy: { type: ObjectId, ref: 'User' },
  },
  baseOptions,
);

export default mongoose.model('Message', messageSchema);
