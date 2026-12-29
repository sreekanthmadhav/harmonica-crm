import { Router } from 'express';
import { Account, Contact, Product, Activity, Subscription } from '../models/index.js';
import { makeCrudRouter } from './crud.js';
import { authorize, scopeFilter } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound } from '../utils/httpError.js';
import { relationship } from '../services/customers.js';

const ownerPop = { path: 'owner', select: 'name avatarColor' };

export const accounts = makeCrudRouter({
  Model: Account,
  resource: 'accounts',
  kind: 'account',
  companyScoped: false,
  populate: [ownerPop],
  searchFields: ['name', 'industry', 'address.city', 'email', 'gstin'],
  filterFields: ['type', 'industry', 'owner', 'health', 'tags', 'tier'],
});

export const contacts = makeCrudRouter({
  Model: Contact,
  resource: 'contacts',
  kind: 'contact',
  companyScoped: false,
  populate: [ownerPop, { path: 'account', select: 'name' }],
  searchFields: ['firstName', 'lastName', 'email', 'phone', 'title'],
  filterFields: ['account', 'owner', 'decisionRole', 'persona'],
});

export const products = makeCrudRouter({
  Model: Product,
  resource: 'products',
  ownerScoped: false,
  defaultSort: 'type name',
  searchFields: ['name', 'sku', 'category', 'description'],
  filterFields: ['type', 'active', 'billingCycle', 'category'],
});

export const activities = makeCrudRouter({
  Model: Activity,
  resource: 'activities',
  defaultSort: 'done dueAt -createdAt',
  populate: [
    ownerPop,
    { path: 'requestedBy', select: 'name avatarColor title role' },
    { path: 'lead', select: 'firstName lastName company' },
    { path: 'deal', select: 'name' },
    { path: 'account', select: 'name' },
    { path: 'contact', select: 'firstName lastName' },
  ],
  searchFields: ['subject', 'notes'],
  filterFields: ['type', 'done', 'owner', 'lead', 'deal', 'account', 'contact', 'priority'],
  extraFilter: (req) => {
    // Four lists that never overlap: Overdue (before now), Today (now to the end of the user's day),
    // Upcoming (after today), Done. tzOffset is the browser's getTimezoneOffset() in minutes.
    const f = {};
    const now = new Date();
    const offset = Number(req.query.tzOffset ?? -330) * 60_000;
    const local = new Date(now.getTime() - offset);
    const endOfToday = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 23, 59, 59, 999) + offset);
    // Calls I handed to someone else and that are still waiting.
    if (req.query.asked === 'me') Object.assign(f, { requestedBy: req.user._id, handoff: true, done: false, owner: { $ne: req.user._id } });
    if (req.query.due === 'overdue') Object.assign(f, { done: false, dueAt: { $lt: now } });
    if (req.query.due === 'today') Object.assign(f, { done: false, dueAt: { $gte: now, $lte: endOfToday } });
    if (req.query.due === 'upcoming') Object.assign(f, { done: false, $or: [{ dueAt: { $gt: endOfToday } }, { dueAt: null }] });
    return f;
  },
});

export const subscriptions = makeCrudRouter({
  Model: Subscription,
  resource: 'subscriptions',
  kind: 'subscription',
  defaultSort: 'renewalDate',
  populate: [ownerPop, { path: 'account', select: 'name' }, { path: 'product', select: 'name sku' }],
  searchFields: ['planName', 'notes'],
  filterFields: ['status', 'account', 'owner', 'billingCycle'],
  extraFilter: (req) => {
    if (!req.query.renewingWithin) return {};
    const days = Number(req.query.renewingWithin);
    return { renewalDate: { $lte: new Date(Date.now() + days * 86_400_000) }, status: { $ne: 'cancelled' } };
  },
});

export default Router;

/** The account's relationship with every company in the group, and what it has not bought yet. */
accounts.get(
  '/:id/relationship',
  authorize('accounts', 'read'),
  asyncHandler(async (req, res) => {
    const acc = await Account.findOne({ _id: req.params.id, ...(await scopeFilter(req.user)) })
      .select('name tier dormant lastTouchAt lifetimeValue wonDeals firstPurchaseAt lastPurchaseAt firmsBought');
    if (!acc) throw notFound('Account not found');
    res.json({ account: acc, ...(await relationship(acc._id, req.companyIds)) });
  }),
);
