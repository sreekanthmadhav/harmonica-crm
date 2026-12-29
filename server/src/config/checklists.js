/**
 * What "done" means at each pipeline stage, per company (Company.key → stage key → items).
 * Shown as a checklist on the deal. A stage the deal has passed turns green when every item is
 * ticked, amber when something was left out. Items marked `auto` are ticked by the CRM itself
 * (for example sending an email with an attachment while the deal is at Proposal).
 * Edit the wording freely; keep the keys, because ticks are stored by key.
 */
const quote = { key: 'quote', label: 'Quote built in the CRM (products and quantities)' };
const proposalSent = { key: 'sent', label: 'Proposal emailed with the PDF attached', auto: 'email_attachment' };
const received = { key: 'received', label: 'Customer confirmed they received it' };
const terms = { key: 'terms', label: 'Price, payment and delivery terms agreed' };
const po = { key: 'po', label: 'PO, LOI or signed order received' };

export const STAGE_CHECKLISTS = {
  harmonica: {
    discovery: [
      { key: 'need', label: 'Problem and use case confirmed (energy, temperature, vibration, other)' },
      { key: 'decision_maker', label: 'Decision maker and technical contact identified' },
      { key: 'quantity', label: 'Rough quantity estimated (meters, sensors, sites)' },
      { key: 'next_meeting', label: 'Site survey date fixed' },
    ],
    site_survey: [
      { key: 'visited', label: 'Site visited, panels and photos captured' },
      { key: 'sld', label: 'SLD or load list collected' },
      { key: 'points', label: 'Metering points and quantities counted' },
      { key: 'report', label: 'Survey summary shared with the customer' },
    ],
    pilot: [
      { key: 'scope', label: 'Pilot scope and success criteria agreed' },
      { key: 'installed', label: 'Pilot devices installed' },
      { key: 'live', label: 'Dashboard live for the customer' },
      { key: 'review', label: 'Pilot review meeting done' },
    ],
    proposal: [quote, proposalSent, received],
    negotiation: [terms, po],
  },
  kabani: {
    enquiry: [{ key: 'need', label: 'Idea and goal understood' }, { key: 'contact', label: 'Founder or product owner reached' }],
    discovery_call: [{ key: 'requirement', label: 'Requirements captured' }, { key: 'budget', label: 'Budget and timeline known' }],
    nda: [{ key: 'nda', label: 'NDA signed by both sides' }],
    feasibility: [{ key: 'scope', label: 'Scope and milestones written' }, { key: 'risks', label: 'Technical risks reviewed' }],
    proposal: [quote, proposalSent, received],
    negotiation: [terms, po],
  },
  oneiq: {
    new: [{ key: 'need', label: 'Headcount, pay cycle and product need known' }],
    needs_call: [{ key: 'called', label: 'First call done' }, { key: 'demo_date', label: 'Demo date fixed' }],
    demo: [{ key: 'demo', label: 'Demo done' }, { key: 'fit', label: 'Product and device fit confirmed' }],
    pilot: [{ key: 'setup', label: 'Trial account or device set up' }, { key: 'review', label: 'Trial review done' }],
    quote: [quote, proposalSent, received],
    decision: [terms, po],
  },
  eventribe: {
    lead: [{ key: 'event', label: 'Event name and date known' }],
    contacted: [{ key: 'called', label: 'Organiser called' }, { key: 'fit', label: 'Ticketing needs understood' }],
    page_draft: [{ key: 'page', label: 'Event page drafted' }, { key: 'payout', label: 'Payout details collected' }],
    published: [{ key: 'live', label: 'Event page published' }, { key: 'shared', label: 'Link shared by the organiser' }],
    selling: [{ key: 'first_sale', label: 'First registrations in' }],
    event_day: [{ key: 'checkin', label: 'Check-in set up for the door' }],
  },
};

/** Fill in missing stage checklists on a company's pipeline. Returns the new pipeline, or null if nothing changed. */
export function withChecklists(company) {
  const lists = STAGE_CHECKLISTS[company?.key];
  if (!lists || !company.pipeline?.length) return null;
  let changed = false;
  const pipeline = company.pipeline.map((s) => {
    const stage = s.toObject ? s.toObject() : { ...s };
    if (!stage.checklist?.length && lists[stage.key]) {
      stage.checklist = lists[stage.key];
      changed = true;
    }
    return stage;
  });
  return changed ? pipeline : null;
}
