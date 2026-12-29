import mongoose from 'mongoose';
import { ObjectId, baseOptions } from './common.js';

/**
 * A file attached to an email (proposal PDF, datasheet, survey report). Stored in the database so
 * the CRM works the same on a PC and on serverless hosting. Kept small: MAX_ATTACHMENT_BYTES each.
 */
export const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;

const attachmentSchema = new mongoose.Schema(
  {
    firm: { type: ObjectId, ref: 'Company', index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, default: 'application/octet-stream' },
    size: Number,
    data: { type: Buffer, required: true, select: false },
    lead: { type: ObjectId, ref: 'Lead' },
    deal: { type: ObjectId, ref: 'Deal' },
    contact: { type: ObjectId, ref: 'Contact' },
    createdBy: { type: ObjectId, ref: 'User' },
  },
  baseOptions,
);

export default mongoose.model('Attachment', attachmentSchema);
