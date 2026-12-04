import mongoose from 'mongoose';
import { Account, Contact, Deal, Activity, Lead } from '../models/index.js';
import { events } from './events.js';

/**
 * Customer care: makes sure no customer is missed and returning customers are
 * recognised and treated better.
 *
 *  - refreshRelationship(account): works out the account's tier from won deals
 *    across every company in the group (prospect, new customer, repeat, group
 *    customer, key account) and whether it has gone dormant.
 *  - recognizeReturning(lead): when a lead comes in, looks for an earlier
 *    customer with the same email, phone or company name; if found, flags the
 *    lead, raises its score and books a call within 2 hours.
 *
 * Thresholds are kept here so they are easy to change.
 */
export const CARE = {
  keyAccountValue: 1_000_000, // ₹10 lakh won in total
  keyAccountDeals: 3,
  dormantDays: 90,
  returningCallHours: 2,
  returningMinScore: 75,
};

const DAY = 86_400_000;
const digits = (v) => String(v || '').replace(/\D/g, '').slice(-10);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function tierFor({ wonDeals, lifetimeValue, firms }) {
  if (!wonDeals) return 'prospect';
  if (wonDeals >= CARE.keyAccountDeals || lifetimeValue >= CARE.keyAccountValue) return 'key_account';
  if (firms >= 2) return 'group';
  if (wonDeals >= 2) return 'repeat';
  return 'new_customer';
}

export async function refreshRelationship(accountId) {
  const id = new mongoose.Types.ObjectId(String(accountId?._id || accountId));
  const [won] = await Deal.aggregate([
    { $match: { account: id, stage: 'won' } },
    { $group: { _id: null, wonDeals: { $sum: 1 }, lifetimeValue: { $sum: '$firstYearValue' }, firms: { $addToSet: '$firm' }, firstWonAt: { $min: '$wonAt' }, lastWonAt: { $max: '$wonAt' } } },
  ]);
  const lastActivity = await Activity.findOne({ account: id }).sort('-updatedAt').select('updatedAt completedAt');
  const touches = [lastActivity?.completedAt, lastActivity?.updatedAt, won?.lastWonAt].filter(Boolean).map((d) => new Date(d).getTime());
  const lastTouchAt = touches.length ? new Date(Math.max(...touches)) : undefined;
  const firms = (won?.firms || []).filter(Boolean);
  const relationship = {
    tier: tierFor({ wonDeals: won?.wonDeals || 0, lifetimeValue: won?.lifetimeValue || 0, firms: firms.length }),
    dormant: Boolean(won?.wonDeals) && (!lastTouchAt || Date.now() - lastTouchAt.getTime() > CARE.dormantDays * DAY),
    wonDeals: won?.wonDeals || 0,
    lifetimeValue: Math.round(won?.lifetimeValue || 0),
    firms,
    firstWonAt: won?.firstWonAt,
    lastWonAt: won?.lastWonAt,
    lastTouchAt,
    refreshedAt: new Date(),
  };
  await Account.updateOne({ _id: id }, { $set: { relationship, ...(relationship.wonDeals ? { type: 'customer' } : {}) } });
  return relationship;
}

/** Recompute every account (start-up and every few hours from the worker). */
export async function refreshAllRelationships() {
  const ids = await Account.find().distinct('_id');
  for (const id of ids) await refreshRelationship(id);
  return ids.length;
}

/** Find an existing account for an incoming lead: same email or phone on a contact, an earlier converted lead, or the same company name. */
export async function findExistingAccount(lead) {
  const or = [];
  if (lead.email) or.push({ email: String(lead.email).toLowerCase() });
  for (const p of [lead.phone, lead.whatsapp].map(digits).filter((d) => d.length === 10)) {
    or.push({ phone: new RegExp(`${p}$`) }, { whatsapp: new RegExp(`${p}$`) });
  }
  if (or.length) {
    const contact = await Contact.findOne({ $or: or, account: { $exists: true } }).sort('-updatedAt');
    if (contact?.account) return Account.findById(contact.account);
    const earlier = await Lead.findOne({ _id: { $ne: lead._id }, $or: or, convertedAccount: { $exists: true } }).sort('-convertedAt');
    if (earlier?.convertedAccount) return Account.findById(earlier.convertedAccount);
  }
  if (lead.company && lead.company.trim().length > 2) {
    return Account.findOne({ name: new RegExp(`^${escapeRegex(lead.company.trim())}$`, 'i') });
  }
  return null;
}

export async function recognizeReturning(lead) {
  if (lead.returningCustomer || lead.matchedAccount) return null;
  const account = await findExistingAccount(lead);
  if (!account) return null;
  const isCustomer = account.relationship?.wonDeals > 0 || account.type === 'customer';
  const update = { matchedAccount: account._id };
  if (isCustomer) {
    Object.assign(update, { returningCustomer: true, score: Math.max(lead.score || 0, CARE.returningMinScore) });
    if (!lead.nextFollowUpAt) update.nextFollowUpAt = new Date(Date.now() + CARE.returningCallHours * 3_600_000);
  }
  await Lead.updateOne({ _id: lead._id }, { $set: update, ...(isCustomer ? { $addToSet: { tags: 'returning-customer' } } : {}) });
  if (!isCustomer) return { account, returning: false };

  const who = [lead.firstName, lead.lastName].filter(Boolean).join(' ');
  const base = { firm: lead.firm, lead: lead._id, account: account._id, system: true, priority: 'high' };
  await Activity.create({
    ...base,
    type: 'call',
    subject: `Returning customer: call ${who}${lead.company ? ` (${lead.company})` : ''} within ${CARE.returningCallHours} hours`,
    notes: `${account.name} has bought from the group before (${account.relationship?.wonDeals || 1} won deal(s)). Check their history on the account page before calling.`,
    dueAt: new Date(Date.now() + CARE.returningCallHours * 3_600_000),
    owner: lead.owner,
  });
  if (account.owner && String(account.owner) !== String(lead.owner)) {
    await Activity.create({
      ...base,
      type: 'task',
      subject: `Your customer ${account.name} sent a new enquiry`,
      notes: `New enquiry from ${who}. The lead owner will call within ${CARE.returningCallHours} hours; share any context you have.`,
      dueAt: new Date(Date.now() + 24 * 3_600_000),
      owner: account.owner,
    });
  }
  return { account, returning: true };
}

export function registerCareListeners() {
  events.on('lead.created', ({ record }) => {
    recognizeReturning(record).catch((err) => console.error('care: returning-customer check failed', err.message));
  });
  for (const ev of ['deal.won', 'deal.lost', 'deal.stage_changed']) {
    events.on(ev, ({ record }) => {
      const account = record.account?._id || record.account;
      if (account) refreshRelationship(account).catch((err) => console.error('care: refresh failed', err.message));
    });
  }
}
