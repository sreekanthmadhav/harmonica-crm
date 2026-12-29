import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ROLE_KEYS, GRANT_KEYS } from '../config/roles.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLE_KEYS, default: 'sales', index: true },
    // Extra permissions on top of the role, switched on by an admin or director (see GRANTS in config/roles.js).
    grants: [{ type: String, enum: GRANT_KEYS }],
    // Who switched extra permissions on or off, and when.
    grantLog: [{ _id: false, at: Date, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, added: [String], removed: [String] }],
    title: String,
    phone: String,
    territory: String,
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Companies this user works for. Empty = all companies.
    companies: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Company' }],
    active: { type: Boolean, default: true },
    avatarColor: { type: String, default: '#CC0000' },
    targets: {
      monthlyRevenue: { type: Number, default: 0 },
      monthlyDeals: { type: Number, default: 0 },
    },
    lastLoginAt: Date,
    // Last time the person used the CRM (updated at most every few minutes), for the Team check page.
    lastSeenAt: Date,
  },
  { timestamps: true },
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 10);
};
userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
