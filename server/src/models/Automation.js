import mongoose from 'mongoose';
import { CHANNELS } from '../config/pipeline.js';
import { ObjectId, baseOptions } from './common.js';

export const TRIGGER_EVENTS = [
  'lead.created',
  'lead.status_changed',
  'deal.created',
  'deal.stage_changed',
  'deal.won',
  'deal.lost',
  'subscription.renewal_due',
];

const stepSchema = new mongoose.Schema({
  delayMinutes: { type: Number, default: 0, min: 0 },
  action: { type: String, enum: ['send_message', 'create_task'], default: 'send_message' },
  channel: { type: String, enum: CHANNELS, default: 'email' },
  subject: String,
  body: { type: String, required: true },
});

const automationSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    name: { type: String, required: true },
    description: String,
    active: { type: Boolean, default: true },
    trigger: {
      event: { type: String, enum: TRIGGER_EVENTS, required: true },
      // Simple equality conditions on the record, e.g. { status: 'qualified', source: 'website' }
      conditions: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    steps: [stepSchema],
    stopOnReply: { type: Boolean, default: true },
    stats: {
      triggered: { type: Number, default: 0 },
      sent: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
    createdBy: { type: ObjectId, ref: 'User' },
  },
  baseOptions,
);

export default mongoose.model('Automation', automationSchema);
