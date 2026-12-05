/**
 * How each company in the group actually sells and delivers. This drives the CRM, not just the docs:
 *   terms        what a lead / deal / account is called in that business
 *   pipeline     open sales stages (Won and Lost are added automatically)
 *   delivery     what happens after a deal is won, tracked on the deal ("after-sale track")
 *   leadSources  where enquiries come from
 *   industries   the "industry" list for leads and accounts (for Kabani: the domain of the idea)
 *   useCases     the "interested in" chips
 *   fields       company-specific fields on leads and deals, stored in `details`
 *
 * Built from the CEO's brief (Dec 2026). Field and stage keys are stored on records: rename labels
 * freely, keep keys. Bump SETUP_VERSION and add a stage/persona map when keys change, so existing
 * databases are upgraded at start-up (seed/companies.js syncCompanies).
 */
export const SETUP_VERSION = 2;

const opt = (...labels) => labels;

export const SETUP = {
  kabani: {
    terms: { lead: 'Enquiry', leads: 'Enquiries', deal: 'Project', deals: 'Projects', account: 'Client' },
    pipeline: [
      { key: 'enquiry', label: 'Idea received', probability: 10 },
      { key: 'discovery_call', label: 'Discovery call', probability: 20 },
      { key: 'nda', label: 'NDA signed', probability: 30 },
      { key: 'feasibility', label: 'Feasibility & scoping', probability: 45 },
      { key: 'proposal', label: 'Proposal sent', probability: 60 },
      { key: 'negotiation', label: 'Negotiation', probability: 80 },
    ],
    stageMap: { requirement_call: 'discovery_call', scoping: 'feasibility' },
    delivery: [
      { key: 'kickoff', label: 'Kick-off & requirement freeze' },
      { key: 'design', label: 'Design: electronics, mechanical, firmware, software' },
      { key: 'prototype', label: 'Prototype build' },
      { key: 'validation', label: 'Testing & validation' },
      { key: 'pilot', label: 'Pilot batch' },
      { key: 'handover', label: 'Production handover' },
      { key: 'support', label: 'Support & next version' },
    ],
    leadSources: ['website', 'referral', 'linkedin', 'incubator', 'startup_event', 'college', 'expo', 'whatsapp', 'partner', 'existing_customer', 'other'],
    industries: ['IoT & connected devices', 'Robotics & automation', 'MedTech & healthcare devices', 'Software & apps', 'Consumer electronics', 'Industrial equipment', 'Agritech', 'EV & energy', 'Other'],
    useCases: ['Product design', 'Electronics & PCB design', 'Embedded firmware', 'Mechanical & enclosure design', 'App & cloud software', 'Prototyping', 'Pilot batch', 'Production-ready design (DFM)', 'Certification support'],
    fields: {
      lead: [
        { key: 'clientType', label: 'Who is asking', type: 'select', options: opt('Startup', 'Individual innovator', 'MSME', 'Large company / corporate R&D', 'Academic / research institution', 'Incubator programme') },
        { key: 'ideaStage', label: 'Where the idea is today', type: 'select', options: opt('Just an idea', 'Sketches / concept', 'Proof of concept', 'Working prototype', 'Ready for production') },
        { key: 'budgetRange', label: 'Budget range', type: 'select', options: opt('Under ₹2 lakh', '₹2–10 lakh', '₹10–25 lakh', '₹25 lakh – 1 crore', 'Above ₹1 crore', 'Not sure yet') },
        { key: 'fundingStatus', label: 'Funding', type: 'select', options: opt('Self-funded', 'Grant / incubator funding', 'Angel / VC funded', 'Company budget approved', 'Looking for funding') },
        { key: 'targetDate', label: 'Date that matters (demo, launch, investor)', type: 'date' },
        { key: 'targetVolume', label: 'Expected volume (units a year)', type: 'number' },
        { key: 'ipOwnership', label: 'IP expectation', type: 'select', options: opt('Client owns all IP', 'Shared IP', 'Licence model', 'To discuss') },
        { key: 'regulatory', label: 'Certification path', type: 'select', options: opt('None', 'Medical device', 'Wireless / EMC', 'Automotive', 'Other') },
        { key: 'ndaRequired', label: 'NDA', type: 'checkbox', checkboxLabel: 'NDA needed before sharing details' },
      ],
      deal: [
        { key: 'phase', label: 'Phase being sold', type: 'select', options: opt('Feasibility study', 'Prototype', 'Pilot batch', 'Production design', 'Sustaining engineering') },
        { key: 'engagement', label: 'Commercial model', type: 'select', options: opt('Fixed-price phase', 'Milestone-based', 'Time & material', 'Retainer') },
        { key: 'milestones', label: 'Milestones', type: 'number' },
        { key: 'advancePct', label: 'Advance (%)', type: 'number' },
        { key: 'ipOwnership', label: 'IP agreed', type: 'select', options: opt('Client owns all IP', 'Shared IP', 'Licence model', 'To discuss') },
        { key: 'nextPhaseValue', label: 'Likely next-phase value (₹)', type: 'number', hint: 'So the next phase is planned as a repeat sale' },
      ],
    },
  },

  harmonica: {
    terms: { lead: 'Lead', leads: 'Leads', deal: 'Deal', deals: 'Deals', account: 'Account' },
    // Pipeline and use cases stay as they are (the CEO is happy with Harmonica).
    delivery: [
      { key: 'installation', label: 'Hardware installation' },
      { key: 'commissioning', label: 'Commissioning: data live' },
      { key: 'training', label: 'Training & alert set-up' },
      { key: 'first_review', label: 'First monthly review' },
      { key: 'expansion', label: 'Expansion: more machines or sites' },
      { key: 'renewal', label: 'Renewal' },
    ],
    leadSources: ['website', 'whatsapp', 'linkedin', 'facebook', 'instagram', 'referral', 'expo', 'cold_call', 'email_campaign', 'partner', 'energy_auditor', 'existing_customer', 'other'],
    industries: ['Manufacturing', 'Cold storage', 'Hospitals & healthcare', 'Campus & institutions', 'Utilities & transformers', 'Water & pumping', 'Commercial buildings', 'Retail & malls', 'Hospitality', 'Energy auditors & ESCOs', 'Religious & community', 'Other'],
    // Harmonica's connected load and device count are built-in fields on leads and deals.
    builtInFields: ['connectedLoadKw', 'estimatedDevices', 'sites', 'devices'],
    fields: {
      lead: [
        { key: 'monthlyBill', label: 'Monthly electricity bill (₹)', type: 'number' },
        { key: 'contractDemandKva', label: 'Contract demand (kVA)', type: 'number' },
        { key: 'criticalMachines', label: 'Machines that stop work if they fail', type: 'text' },
        { key: 'connectivity', label: 'Connectivity at the panel', type: 'select', options: opt('Mobile (4G)', 'Wi-Fi', 'Ethernet', 'Not sure') },
      ],
      deal: [
        { key: 'pilotScope', label: 'Pilot scope', type: 'text', hint: 'e.g. 1 panel + 2 compressors' },
        { key: 'successCriteria', label: 'Pilot success criteria', type: 'text' },
      ],
    },
  },

  oneiq: {
    terms: { lead: 'Lead', leads: 'Leads', deal: 'Subscription deal', deals: 'Subscription deals', account: 'Customer' },
    pipeline: [
      { key: 'new', label: 'New enquiry', probability: 10 },
      { key: 'needs_call', label: 'Needs call', probability: 20 },
      { key: 'demo', label: 'Demo done', probability: 40 },
      { key: 'pilot', label: 'Trial / device pilot', probability: 60 },
      { key: 'quote', label: 'Quote sent', probability: 75 },
      { key: 'decision', label: 'Decision pending', probability: 85 },
    ],
    stageMap: { demo_booked: 'needs_call', demo_done: 'demo', trial: 'pilot', proposal: 'quote' },
    delivery: [
      { key: 'setup', label: 'Account set-up & employee import' },
      { key: 'device', label: 'Device installed & staff enrolled' },
      { key: 'first_payroll', label: 'First payroll run' },
      { key: 'projects', label: 'Projects & automated stand-ups live (HR + projects)' },
      { key: 'adoption', label: '30-day adoption check' },
      { key: 'renewal', label: 'Renewal' },
    ],
    leadSources: ['website', 'referral', 'whatsapp', 'linkedin', 'incubator', 'industry_association', 'field_visit', 'partner', 'existing_customer', 'other'],
    industries: ['Manufacturing & fabrication', 'Sheet metal & machining', 'Textiles & garments', 'Construction & contractors', 'Startups & tech teams', 'Incubators & research foundations', 'Education & institutions', 'Retail & services', 'Healthcare', 'Other'],
    useCases: ['Attendance', 'Daily-wage payroll', 'Weekly-wage payroll', 'Monthly payroll', 'Leave & overtime', 'Projects & Kanban', 'Automated stand-ups', 'Billing', 'Fingerprint device', 'RFID device', 'Fingerprint + RFID device'],
    fields: {
      lead: [
        { key: 'track', label: 'Product', type: 'select', options: opt('HR & payroll (MSME)', 'HR + projects (startups & teams)', 'Custom') },
        { key: 'employees', label: 'Employees', type: 'number' },
        { key: 'wageCycle', label: 'How staff are paid', type: 'multi', options: opt('Daily', 'Weekly', 'Monthly') },
        { key: 'shifts', label: 'Shifts a day', type: 'number' },
        { key: 'locations', label: 'Locations', type: 'number' },
        { key: 'currentMethod', label: 'Attendance today', type: 'select', options: opt('Paper register', 'Excel', 'Other software', 'Biometric without software', 'Nothing formal') },
        { key: 'device', label: 'Device needed', type: 'select', options: opt('Fingerprint', 'RFID card', 'Fingerprint + RFID (combined)', 'No device (mobile / manual)') },
        { key: 'deviceCount', label: 'Devices', type: 'number' },
        { key: 'projectTeams', label: 'Project teams (HR + projects)', type: 'number' },
      ],
      deal: [
        { key: 'track', label: 'Product', type: 'select', options: opt('HR & payroll (MSME)', 'HR + projects (startups & teams)', 'Custom') },
        { key: 'employees', label: 'Employees on the plan', type: 'number' },
        { key: 'device', label: 'Device', type: 'select', options: opt('Fingerprint', 'RFID card', 'Fingerprint + RFID (combined)', 'No device (mobile / manual)') },
        { key: 'deviceCount', label: 'Devices', type: 'number' },
        { key: 'goLiveDate', label: 'Go-live (first payroll) date', type: 'date' },
        { key: 'renewalDate', label: 'Renewal date', type: 'date' },
      ],
    },
  },

  eventribe: {
    terms: { lead: 'Organiser lead', leads: 'Organiser leads', deal: 'Event', deals: 'Events', account: 'Organiser' },
    pipeline: [
      { key: 'lead', label: 'New organiser', probability: 10 },
      { key: 'contacted', label: 'Contacted', probability: 20 },
      { key: 'page_draft', label: 'Event page drafted', probability: 40 },
      { key: 'published', label: 'Event published', probability: 60 },
      { key: 'selling', label: 'Registrations open', probability: 75 },
      { key: 'event_day', label: 'Event day: check-in', probability: 90 },
    ],
    // Won = the event happened and the organiser was paid out.
    stageMap: { onboarding: 'contacted', first_event: 'published', repeat: 'selling' },
    delivery: [
      { key: 'payout', label: 'Payout settled' },
      { key: 'report', label: 'Attendee report & feedback shared' },
      { key: 'next_event', label: 'Next event planned' },
    ],
    leadSources: ['self_signup', 'attendee_to_organiser', 'instagram', 'whatsapp', 'referral', 'college', 'community', 'venue_partner', 'linkedin', 'website', 'existing_customer', 'other'],
    industries: ['Workshops & classes', 'Tech & startup meetups', 'College fests & clubs', 'Fitness & wellness', 'Music & arts', 'Corporate & training', 'Conferences', 'Community & social', 'Retreats & travel', 'Other'],
    useCases: ['Event page', 'Registrations', 'Online payments', 'QR tickets', 'Check-in at the door', 'Attendee list & count', 'Free event', 'Paid tickets', 'Listed for discovery'],
    fields: {
      lead: [
        { key: 'organiserType', label: 'Organiser', type: 'select', options: opt('Individual', 'Community / club', 'College / student body', 'Business / studio', 'Company / corporate', 'NGO') },
        { key: 'teamSize', label: 'Team running events', type: 'select', options: opt('Just me', '2–5 people', 'More than 5') },
        { key: 'eventsPerYear', label: 'Events a year', type: 'number' },
        { key: 'nextEventDate', label: 'Next event date', type: 'date' },
        { key: 'expectedAttendees', label: 'Attendees per event', type: 'number' },
        { key: 'paidOrFree', label: 'Tickets', type: 'select', options: opt('Paid', 'Free', 'Both') },
        { key: 'ticketPrice', label: 'Typical ticket price (₹)', type: 'number' },
        { key: 'currentTool', label: 'Registrations today', type: 'select', options: opt('WhatsApp & UPI', 'Google Forms', 'Another ticketing platform', 'Nothing yet') },
        { key: 'wantsDiscovery', label: 'Discovery', type: 'checkbox', checkboxLabel: 'Wants the event listed for discovery' },
      ],
      deal: [
        { key: 'eventDate', label: 'Event date', type: 'date' },
        { key: 'city', label: 'City / venue', type: 'text' },
        { key: 'capacity', label: 'Capacity', type: 'number' },
        { key: 'ticketPrice', label: 'Ticket price (₹)', type: 'number' },
        { key: 'ticketsSold', label: 'Tickets sold', type: 'number' },
        { key: 'checkedIn', label: 'Checked in on the day', type: 'number' },
        { key: 'listedForDiscovery', label: 'Discovery', type: 'checkbox', checkboxLabel: 'Listed for discovery' },
      ],
    },
  },
};

/** Persona keys that were renamed, per company, so existing leads, deals and contacts follow. */
export const PERSONA_MAP = {
  kabani: { hardware_founder: 'startup_founder', msme_product_owner: 'msme_owner', rnd_lead: 'corporate_rnd', robotics_team: 'startup_founder' },
  oneiq: { startup_ops: 'startup_founder', multi_site_manager: 'msme_owner' },
  eventribe: { workshop_host: 'independent_organiser', studio_owner: 'business_organiser', trainer: 'corporate_organiser', retreat_organiser: 'business_organiser', repeat_attendee: 'regular_attendee' },
};

/** Labels for lead sources (keys are stored on leads). */
export const SOURCE_LABELS = {
  website: 'Website', whatsapp: 'WhatsApp', linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', referral: 'Referral',
  expo: 'Expo / trade show', cold_call: 'Cold call', email_campaign: 'Email campaign', partner: 'Partner', energy_auditor: 'Energy auditor',
  incubator: 'Incubator / accelerator', startup_event: 'Startup event / hackathon', college: 'College / research lab',
  industry_association: 'Industry association', field_visit: 'Field visit', existing_customer: 'Existing group customer',
  self_signup: 'Signed up on Eventribe', attendee_to_organiser: 'Attendee turned organiser', community: 'Community group',
  venue_partner: 'Venue partner', other: 'Other',
};
