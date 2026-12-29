import { Account, Contact, Lead, Deal, Subscription, Company, Activity } from '../models/index.js';

const DAY = 86_400_000;
export const DORMANT_DAYS = 90;

const digits = (s) => String(s || '').replace(/[^\d]/g, '').slice(-10);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Does this enquiry come from someone we already know?
 * Looks across the whole group (any company), by email, phone, then company name.
 * Returns { account, reason } or null.
 */
export async function matchExistingCustomer({ email, phone, whatsapp, company }) {
  // Every lead now gets an account and contact when saved, so only accounts that have bought
  // (or are partners) count as "returning". Prospects are linked without the returning flag.
  const known = (acc) => acc && (acc.wonDeals > 0 || ['customer', 'partner', 'channel', 'churned'].includes(acc.type)) ? acc : null;
  const mail = String(email || '').toLowerCase().trim();
  if (mail) {
    for (const contact of await Contact.find({ email: mail, account: { $ne: null } }).limit(5)) {
      const acc = known(await Account.findById(contact.account));
      if (acc) return { account: acc, reason: `Email matches contact ${contact.firstName} ${contact.lastName || ''}`.trim() };
    }
    const acc = known(await Account.findOne({ email: mail }));
    if (acc) return { account: acc, reason: 'Email matches the account' };
  }
  for (const p of [phone, whatsapp].map(digits).filter((d) => d.length === 10)) {
    const rx = new RegExp(`${p}$`);
    for (const contact of await Contact.find({ $or: [{ phone: rx }, { whatsapp: rx }], account: { $ne: null } }).limit(5)) {
      const acc = known(await Account.findById(contact.account));
      if (acc) return { account: acc, reason: `Phone matches contact ${contact.firstName}` };
    }
  }
  if (company && company.trim().length > 2) {
    const acc = known(await Account.findOne({ name: new RegExp(`^${escape(company.trim())}$`, 'i') }));
    if (acc) return { account: acc, reason: 'Company name matches the account' };
  }
  return null;
}

/** An open lead for the same person in the same company. */
export async function findDuplicateLead({ firm, email, phone, _id }) {
  const or = [];
  if (email) or.push({ email: String(email).toLowerCase().trim() });
  const p = digits(phone);
  if (p.length === 10) or.push({ phone: new RegExp(`${p}$`) });
  if (!or.length) return null;
  return Lead.findOne({ firm, _id: { $ne: _id }, status: { $nin: ['converted', 'unqualified'] }, $or: or });
}

/** Tier rules: see TIERS in seed/profiles.js. Highest rule that applies wins. */
export function tierFor({ wonDeals, lifetimeValue, firms }) {
  if (!wonDeals) return 'prospect';
  if (lifetimeValue >= 1_000_000 || wonDeals >= 3) return 'key';
  if (firms >= 2) return 'group';
  if (wonDeals >= 2) return 'repeat';
  return 'customer';
}

/** Recompute lifetime value, tier and companies bought from for one account. */
export async function refreshAccountStats(accountId) {
  if (!accountId) return null;
  const won = await Deal.find({ account: accountId, stage: 'won' }).select('firstYearValue wonAt firm').lean();
  const firms = [...new Set(won.map((d) => String(d.firm)).filter((x) => x !== 'undefined'))];
  const dates = won.map((d) => d.wonAt).filter(Boolean).sort((a, b) => a - b);
  const stats = {
    wonDeals: won.length,
    lifetimeValue: won.reduce((a, d) => a + (d.firstYearValue || 0), 0),
    firmsBought: firms,
    firstPurchaseAt: dates[0],
    lastPurchaseAt: dates.at(-1),
  };
  stats.tier = tierFor({ ...stats, firms: firms.length });
  const last = await Activity.findOne({ account: accountId }).sort('-createdAt').select('createdAt').lean();
  stats.lastTouchAt = last?.createdAt;
  const lastContact = [last?.createdAt, stats.lastPurchaseAt].filter(Boolean).sort((a, b) => b - a)[0];
  stats.dormant = Boolean(stats.wonDeals && (!lastContact || Date.now() - new Date(lastContact) > DORMANT_DAYS * DAY));
  const acc = await Account.findById(accountId);
  if (!acc) return null;
  acc.set(stats);
  if (stats.wonDeals && acc.type === 'prospect') acc.type = 'customer';
  await acc.save();
  return acc;
}

/** Per-company relationship of an account with the group, plus cross-sell gaps. */
export async function relationship(accountId, companyIds) {
  const companies = await Company.find({ _id: { $in: companyIds } }).sort('sortOrder name').lean();
  const [deals, subs] = await Promise.all([
    Deal.find({ account: accountId, firm: { $in: companyIds } }).select('firm stage firstYearValue wonAt mrr name').lean(),
    Subscription.find({ account: accountId, firm: { $in: companyIds }, status: { $ne: 'cancelled' } }).select('firm mrr status renewalDate').lean(),
  ]);
  const rows = companies.map((c) => {
    const d = deals.filter((x) => String(x.firm) === String(c._id));
    const won = d.filter((x) => x.stage === 'won');
    const s = subs.filter((x) => String(x.firm) === String(c._id));
    const status = won.length ? (won.length > 1 ? 'repeat customer' : 'customer') : d.some((x) => !['won', 'lost'].includes(x.stage)) ? 'in pipeline' : d.length ? 'lost before' : 'not yet';
    return {
      company: { _id: c._id, name: c.name, shortName: c.shortName, brandColor: c.brandColor },
      status,
      wonDeals: won.length,
      wonValue: won.reduce((a, x) => a + (x.firstYearValue || 0), 0),
      lastWonAt: won.map((x) => x.wonAt).filter(Boolean).sort((a, b) => b - a)[0],
      openDeals: d.filter((x) => !['won', 'lost'].includes(x.stage)).length,
      openValue: d.filter((x) => !['won', 'lost'].includes(x.stage)).reduce((a, x) => a + (x.firstYearValue || 0), 0),
      mrr: s.reduce((a, x) => a + (x.mrr || 0), 0),
      nextRenewal: s.map((x) => x.renewalDate).filter(Boolean).sort((a, b) => a - b)[0],
    };
  });
  return { rows, crossSell: rows.filter((r) => r.status === 'not yet' && rows.some((x) => x.wonDeals)).map((r) => r.company) };
}

/** Recompute every customer's tier and dormant flag (on start, then every few hours). */
export async function refreshAllAccounts() {
  const ids = await Account.find({ $or: [{ wonDeals: { $gt: 0 } }, { _id: { $in: await Deal.distinct('account', { stage: 'won' }) } }] }).distinct('_id');
  for (const id of ids) await refreshAccountStats(id);
  return ids.length;
}

/**
 * One-off upgrade for databases written by an earlier build of this feature, which stored
 * returning-customer flags as returningCustomer/matchedAccount and stats under Account.relationship.
 */
export async function migrateLegacyCustomerFields() {
  const leads = await Lead.collection.updateMany(
    { returningCustomer: { $exists: true } },
    [{ $set: { returning: { $ifNull: ['$returning', '$returningCustomer'] }, existingAccount: { $ifNull: ['$existingAccount', '$matchedAccount'] } } }, { $unset: ['returningCustomer', 'matchedAccount'] }],
  );
  const accounts = await Account.collection.updateMany({ relationship: { $exists: true } }, { $unset: { relationship: '' } });
  await Account.collection.updateMany({ tier: { $exists: false } }, { $set: { tier: 'prospect', dormant: false } });
  return { leads: leads.modifiedCount, accounts: accounts.modifiedCount };
}
