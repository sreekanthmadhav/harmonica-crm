import mongoose from 'mongoose';
import { CHANNELS } from '../config/pipeline.js';
import { ObjectId, ownerField, baseOptions } from './common.js';

const campaignSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', index: true },
    name: { type: String, required: true },
    type: {
      type: String,
      enum: ['email_blast', 'whatsapp_broadcast', 'social_post', 'event', 'webinar', 'expo', 'content', 'paid_ads'],
      default: 'email_blast',
    },
    channel: { type: String, enum: [...CHANNELS, 'offline', 'multi'], default: 'email' },
    status: { type: String, enum: ['draft', 'scheduled', 'running', 'completed', 'paused'], default: 'draft', index: true },
    objective: String,
    startDate: Date,
    endDate: Date,
    budget: { type: Number, default: 0 },
    spend: { type: Number, default: 0 },
    audience: {
      industries: [String],
      leadStatuses: [String],
      tags: [String],
    },
    content: { subject: String, body: String, mediaUrl: String },
    metrics: {
      sent: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      opened: { type: Number, default: 0 },
      clicked: { type: Number, default: 0 },
      replied: { type: Number, default: 0 },
      leads: { type: Number, default: 0 },
    },
    owner: ownerField,
    createdBy: { type: ObjectId, ref: 'User' },
  },
  baseOptions,
);

export default mongoose.model('Campaign', campaignSchema);
