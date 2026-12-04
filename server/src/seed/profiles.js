/**
 * Business and customer profiles of the group's companies (Dec 2026).
 * One source of truth: the CRM (Company.profile, Customer profiles page, persona playbooks)
 * and docs/business-profiles/*.md (node server/src/seed/profilesToMarkdown.js) both come from here.
 *
 * Facts come from each company's website (read 4 Dec 2026). Everything under
 * marketing / sales / product / kpis is a recommendation from a business
 * development point of view, not a statement of what the company does today.
 * The same content, in readable form, is in docs/business-profiles/.
 *
 * Persona `key`s are stored on leads and deals (field `persona`), so rename a
 * persona's `name` freely but keep its `key`.
 */

/** Rules every company follows so that no customer is missed and returning customers are treated better. */
export const CARE_RULES = [
  { key: 'owner', rule: 'Every new lead has an owner within 1 working hour.' },
  { key: 'first_response', rule: 'Every new lead is contacted within 24 hours.' },
  { key: 'next_step', rule: 'Every open lead and deal has a dated next step.' },
  { key: 'stale', rule: 'No open lead goes 14 days without contact: move it forward, nurture it, or close it with a reason.' },
  { key: 'returning', rule: 'A returning customer is recognised when the enquiry comes in, gets a call within 2 hours, and their account owner is told.' },
  { key: 'customer_touch', rule: 'Every customer hears from us at least every 60 days; key accounts get a review every quarter.' },
  { key: 'renewal', rule: 'Renewals are worked from 60 days before the date, never after it.' },
];

/** Customer tiers, worked out from won deals across all companies (see server/src/services/customers.js). */
export const TIERS = [
  { key: 'prospect', label: 'Prospect', rule: 'No won deal yet.' },
  { key: 'customer', label: 'New customer', rule: 'One won deal.' },
  { key: 'repeat', label: 'Repeat customer', rule: 'Two or more won deals with one company.' },
  { key: 'group', label: 'Group customer', rule: 'Has bought from two or more companies in the group.' },
  { key: 'key', label: 'Key account', rule: 'Three or more won deals, or ₹10 lakh or more won in total.' },
];

/** Shown next to the tier, whatever the tier is. */
export const DORMANT_RULE = 'Dormant: a customer with no recorded contact for 90 days.';

const BASE = {
  kabani: {
    summary:
      'Kabani Tech Pvt Ltd is the parent company of the group. It is a product design and engineering team for IoT, embedded systems, robotics and MedTech, taking clients from concept to prototype, pilot builds and production-ready design under one roof. It also builds the group\'s own products: Harmonica, OneIQ and Nokoo.',
    businessModel: 'Project-based engineering services, priced by quote and usually paid in milestones. Own products (Harmonica, OneIQ, Nokoo) are sold through their own companies.',
    howTheyBuy: 'Website "Start a Project" form, product "Book a demo" links, WhatsApp sales desk, brochure download.',
    segments: [
      { name: 'Hardware and deep-tech startups', description: 'Founders who need a working product without building an in-house electronics team.' },
      { name: 'MSMEs adding electronics to their products', description: 'Manufacturers who want a smart or connected version of what they already make.' },
      { name: 'Corporate and institutional R&D', description: 'R&D, innovation and engineering teams that outsource defined work packages.' },
      { name: 'MedTech innovators', description: 'Biomedical startups, clinician-founders and hospital innovation cells.' },
      { name: 'Robotics and automation teams', description: 'Robotics companies, automation integrators and university labs needing custom electronics and small batches.' },
    ],
    personas: [
      {
        key: 'hardware_founder', name: 'Hardware startup founder', segment: 'Hardware and deep-tech startups', role: 'Founder / CTO (decides and pays)',
        goals: ['A working prototype for investors or a first customer', 'A clear path and cost to production'],
        pains: ['No in-house electronics or firmware team', 'Vendors who stop after the prototype', 'Bill of materials too expensive to scale'],
        triggers: ['Funding round or grant received', 'Pilot order from a customer', 'Demo day or expo date'],
        channels: ['LinkedIn', 'Incubators and startup programmes', 'Founder referrals', 'WhatsApp'],
        objections: ['Cost and payment terms', 'Who owns the IP', 'Timeline certainty'],
        offer: 'Feasibility study, then a fixed-scope prototype with milestone payments and an NDA up front.',
        firstStep: 'Requirement call within 2 working days, NDA the same week.',
      },
      {
        key: 'msme_product_owner', name: 'MSME owner adding electronics', segment: 'MSMEs adding electronics to their products', role: 'Owner / production head',
        goals: ['A smart, connected version of an existing product', 'Fewer imported components'],
        pains: ['Has no engineers for electronics', 'Unsure what is possible or what it costs'],
        triggers: ['A customer asks for IoT features', 'Competition launches a smart product', 'Government scheme or subsidy'],
        channels: ['Industry associations and industrial parks', 'Trade expos', 'Referrals from existing clients'],
        objections: ['Upfront engineering cost', 'Risk of a project that never finishes'],
        offer: 'Short paid scoping study with a costed roadmap; then design and pilot batch.',
        firstStep: 'Factory or office visit to see the product.',
      },
      {
        key: 'rnd_lead', name: 'Corporate R&D / innovation lead', segment: 'Corporate and institutional R&D', role: 'R&D manager (user); purchase team (buyer)',
        goals: ['Extra engineering capacity for a defined package (PCB, firmware, reverse engineering)', 'Good documentation for handover'],
        pains: ['Internal backlog', 'Vendor registration and procurement takes long'],
        triggers: ['New product programme', 'Budget release at the start of a quarter or year'],
        channels: ['LinkedIn', 'Engineering events', 'Direct outreach to R&D heads'],
        objections: ['Vendor registration and compliance', 'Quality of documentation', 'Confidentiality'],
        offer: 'Defined work package with a fixed price, documentation standard and NDA.',
        firstStep: 'Capability presentation and vendor registration documents.',
      },
      {
        key: 'medtech_innovator', name: 'MedTech innovator', segment: 'MedTech innovators', role: 'Clinician-founder / biomedical startup founder',
        goals: ['A device prototype that can go into clinical evaluation', 'Design records ready for the regulatory path'],
        pains: ['Regulatory requirements are unclear', 'Few engineering teams understand medical use'],
        triggers: ['Grant or innovation award', 'Hospital pilot opportunity'],
        channels: ['Medical colleges and hospital innovation cells', 'Biotech and MedTech incubators', 'Referrals'],
        objections: ['Regulatory experience', 'Long timelines and changing requirements'],
        offer: 'Prototype with design documentation; regulatory partners brought in where needed (confirm scope before promising).',
        firstStep: 'Requirement call with the clinician and the engineer together.',
      },
      {
        key: 'robotics_team', name: 'Robotics / automation team', segment: 'Robotics and automation teams', role: 'Engineering lead or lab head',
        goals: ['Custom boards, motor control and sensors', 'Small batch manufacturing'],
        pains: ['Off-the-shelf boards do not fit', 'Sourcing and assembly for small quantities'],
        triggers: ['New robot or machine design', 'Competition or project deadline'],
        channels: ['Universities and labs', 'Automation integrators', 'LinkedIn'],
        objections: ['Minimum order sizes', 'Lead times for components'],
        offer: 'Custom electronics with component sourcing and a small-medium batch build.',
        firstStep: 'Technical call with their engineer.',
      },
    ],
    journey: ['Enquiry', 'Requirement call', 'NDA & scoping', 'Proposal', 'Negotiation', 'Won', 'Feasibility & architecture', 'Design (PCB, firmware, mechanical)', 'Prototype', 'Testing & validation', 'Pilot batch', 'Production-ready design & handover', 'Support and next revision'],
    returningCustomers: {
      definition: 'A client who comes back for the next revision, a pilot or production batch, or a new product.',
      treatment: ['Same project lead as last time', 'Proposal within 3 working days using the earlier project records', 'Priority slot in the build schedule', 'Introduce Harmonica, OneIQ or Eventribe where they fit'],
    },
    crossSell: ['Hardware startups → OneIQ for their growing team', 'Industrial clients → Harmonica for energy and machine monitoring', 'Product launches → Eventribe for launch events and workshops'],
    marketing: [
      'Publish 3–5 case studies (anonymised if needed, with client permission): problem, what was built, result.',
      'Make the industry pages (IoT & Industrial, MedTech, Robotics, Consumer & Enterprise) show real project examples.',
      'Founder-led LinkedIn posts about builds in progress, once a week.',
      'Partnerships with incubators and startup programmes: a fixed-price "prototype sprint" for their startups.',
      'Fix the website issues listed below.',
    ],
    sales: [
      'Qualify every enquiry on: stage (idea / prototype / production), budget range, deadline, IP expectations, decision maker.',
      'Send an NDA before the scoping call when the client asks; keep a standard template ready.',
      'Proposal within 5 working days of scoping, with milestones and payment per milestone.',
      'After delivery, book a follow-up for the next stage (pilot, production, next version) before closing the project.',
    ],
    product: [
      'Package the services into fixed-scope offers (feasibility study, prototype sprint, pilot batch) so buyers can say yes quickly.',
      'Keep a project template with milestones in the CRM so each project is tracked the same way.',
      'Nokoo: collect early-access sign-ups as leads under Kabani Tech until it gets its own company.',
    ],
    kpis: ['Enquiries per month', 'Enquiry to proposal time (days)', 'Proposal win rate', 'Average project value', 'Share of revenue from repeat clients'],
    websiteFixes: [
      '"Products" in the header menu is plain text, not a link.',
      'The footer phone link dials a different number from the one shown.',
      'Two different LinkedIn page addresses are used.',
      'Footer says "Kabani Tech makerspace" while other sites say "Kabani Tech Pvt Ltd".',
      'No client logos or case studies on the pages read.',
    ],
  },

  harmonica: {
    summary:
      'Harmonica (by Kabani Tech) is energy and asset intelligence for industry: a panel kit and sensors that measure energy, power quality, vibration, temperature and process values, and a cloud platform with live dashboards, WhatsApp/SMS/email alerts, reports, remote control and the HAI assistant.',
    businessModel: 'Hardware sold per site plus a yearly platform subscription; installation and support as services. Pilots on one site or the most important loads come first.',
    howTheyBuy: 'Contact form or phone, brochure download, then a site survey and a pilot. Stated process: Fit → Connect → See → Act.',
    segments: [
      { name: 'Manufacturing and process plants', description: 'Plants paying high electricity bills and demand penalties, with critical motors and pumps.' },
      { name: 'Cold storage and food processing', description: 'Sites where power cuts, generator use and temperature matter.' },
      { name: 'Campuses, hospitals and buildings', description: 'Facility teams responsible for many loads and energy compliance.' },
      { name: 'Utilities and transformers', description: 'Distribution utilities monitoring transformers and feeders.' },
      { name: 'Water and pumping', description: 'Pumping stations and water utilities.' },
      { name: 'Energy auditors, consultants and ESCOs', description: 'Partners who need measured baselines and before/after evidence.' },
    ],
    personas: [
      {
        key: 'plant_head', name: 'Plant head / maintenance manager', segment: 'Manufacturing and process plants', role: 'User and influencer; owner or CFO signs',
        goals: ['Lower energy bill and no demand penalties', 'Fewer unplanned breakdowns', 'Reports without spreadsheets'],
        pains: ['Finds problems only when the bill arrives or a machine fails', 'Manual meter readings'],
        triggers: ['High bill or demand penalty', 'A major breakdown', 'Tariff change or expansion'],
        channels: ['Plant visits', 'Industry associations and industrial parks', 'WhatsApp', 'Energy auditors'],
        objections: ['Payback period', 'Installation downtime', 'Data security'],
        offer: 'Site survey and a pilot on the most important loads, with a before/after report.',
        firstStep: 'Site survey visit.',
      },
      {
        key: 'facility_manager', name: 'Facility / engineering manager', segment: 'Campuses, hospitals and buildings', role: 'Manager of electrical and HVAC systems',
        goals: ['Visibility of every block and generator', 'Meet energy-code requirements for buildings', 'Fewer complaints'],
        pains: ['Many meters, no single view', 'Generator fuel and run hours hard to track'],
        triggers: ['Energy-code audit (ECSBC 2024 thresholds)', 'New building or block', 'Budget planning'],
        channels: ['Facility management networks', 'Consultants and auditors', 'LinkedIn'],
        objections: ['Fits with existing meters?', 'Procurement process'],
        offer: 'Building-wide monitoring starting with main incomers and generators.',
        firstStep: 'Walkthrough of the electrical room and single-line diagram.',
      },
      {
        key: 'energy_auditor', name: 'Energy auditor / ESCO (partner)', segment: 'Energy auditors, consultants and ESCOs', role: 'Partner who recommends and resells',
        goals: ['Measured baselines and audit-ready reports', 'Recurring work after the audit'],
        pains: ['Portable loggers give only a snapshot', 'Proving savings after measures'],
        triggers: ['New audit contract', 'Savings verification required'],
        channels: ['Professional associations', 'Direct partner outreach', 'Webinars'],
        objections: ['Margin and partner terms', 'Who owns the client relationship'],
        offer: 'Partner programme: monitoring for their clients, with reports under the audit.',
        firstStep: 'Partner call and a joint pilot at one of their clients.',
      },
      {
        key: 'utility_engineer', name: 'Utility / transformer engineer', segment: 'Utilities and transformers', role: 'Asset engineer; procurement by tender',
        goals: ['Fewer transformer failures', 'Load and power-quality data per transformer'],
        pains: ['Failures found late', 'Field visits for readings'],
        triggers: ['Failure analysis', 'Smart-grid or modernisation programme'],
        channels: ['Utility tenders', 'Pilot programmes', 'Research partnerships'],
        objections: ['Tender rules', 'Scale and support'],
        offer: 'Transformer monitoring pilot on a defined set of transformers.',
        firstStep: 'Technical presentation and pilot proposal.',
      },
      {
        key: 'cold_chain_owner', name: 'Cold storage / food processing owner', segment: 'Cold storage and food processing', role: 'Owner (decides and pays)',
        goals: ['Stock safe during power cuts', 'Lower generator and electricity cost'],
        pains: ['Temperature excursions found too late', 'Generator use not tracked'],
        triggers: ['A stock loss', 'Season start'],
        channels: ['WhatsApp', 'Trade associations', 'Referrals'],
        objections: ['Cost for a small site'],
        offer: 'Energy, generator and temperature alerts on WhatsApp.',
        firstStep: 'Site visit.',
      },
    ],
    journey: ['Discovery', 'Site survey', 'Pilot / PoC', 'Proposal', 'Negotiation', 'Won', 'Installation', 'Go-live and training', 'Monthly report review', 'Expansion to more loads or sites', 'Renewal'],
    returningCustomers: {
      definition: 'A live site that renews, adds loads or sensors, or adds another site.',
      treatment: ['Quarterly review of their savings report', 'Renewal worked 60 days ahead', 'Expansion quotes reuse the existing site data', 'Priority support line'],
    },
    crossSell: ['Industrial clients → OneIQ attendance (AT100) for the shop floor', 'Hardware customisation → Kabani Tech engineering'],
    marketing: [
      'One named case study with permission from a live site (transformer or campus deployment the website mentions).',
      'Content on demand penalties, ECSBC 2024 building thresholds and generator cost, aimed at plant and facility heads.',
      'A simple savings estimate page for leads to fill in (becomes a lead in the CRM).',
      'Keep the clear split between what is available today and what is coming next (predictive maintenance and anomaly detection are listed as coming next on the website).',
    ],
    sales: [
      'Lead with a site survey and a paid or time-boxed pilot; agree success measures before the pilot starts.',
      'Convert pilots with a before/after report and a proposal in the same meeting.',
      'Work through energy auditors and ESCOs as a channel; track them as partner accounts.',
    ],
    product: [
      'Publish a price guide (per site, per meter) so proposals are faster.',
      'Prioritise the roadmap items customers ask for in the CRM (record them as tags on deals).',
    ],
    kpis: ['Site surveys per month', 'Pilot to paid conversion', 'Sites live', 'Annual recurring revenue', 'Renewal rate', 'Devices under subscription'],
    websiteFixes: ['No pricing, no named clients and no case studies.', 'No social links on the Harmonica pages read.'],
  },

  oneiq: {
    summary:
      'OneIQ is HR and work management software: attendance, payroll, leave, overtime, billing, projects, task allocation, daily standups and AI-assisted reports, with the ONEIQ AT100 attendance terminal (fingerprint, NFC or manual check-in).',
    businessModel: 'Yearly subscription. MSME plan ₹9,500 for the first year (up to 15 employees) and ₹4,000 a year from year 2; Startups plan ₹15,000; custom plans by quote. Hardware and onboarding are charged separately.',
    howTheyBuy: 'Request a demo, tell the team size, demo, then plan discussion. No self-service sign-up.',
    segments: [
      { name: 'MSMEs with shop floor and office staff', description: 'Small manufacturers, workshops, retail and service businesses with 5–50 employees.' },
      { name: 'Startups and project teams', description: 'Teams that need projects, tasks and standups as well as people essentials.' },
      { name: 'Multi-site or larger businesses', description: 'Businesses needing custom features, integrations or more employees.' },
    ],
    personas: [
      {
        key: 'msme_owner', name: 'MSME owner', segment: 'MSMEs with shop floor and office staff', role: 'Owner (decides and pays)',
        goals: ['Correct attendance and payroll without arguments', 'Less time on admin'],
        pains: ['Paper registers or spreadsheets', 'Overtime and leave disputes', 'Proxy attendance'],
        triggers: ['Hiring more staff', 'Payroll mistake or dispute', 'Moving to a new site'],
        channels: ['WhatsApp', 'Accountants and auditors', 'Industry associations', 'Local digital ads'],
        objections: ['Price', 'Staff will not use it', 'Setup effort'],
        offer: 'MSME plan with the AT100 terminal and onboarding included in the first month.',
        firstStep: '20-minute demo on WhatsApp video or in person.',
      },
      {
        key: 'hr_admin', name: 'HR / admin / accounts person', segment: 'MSMEs with shop floor and office staff', role: 'Daily user and influencer',
        goals: ['Payroll in minutes, not days', 'Fewer questions from staff'],
        pains: ['Manual calculation of attendance and overtime', 'Chasing leave approvals'],
        triggers: ['Month-end payroll pressure', 'Audit'],
        channels: ['LinkedIn', 'Accountant networks', 'Referrals'],
        objections: ['Learning a new tool', 'Data import'],
        offer: 'We import the employee list and run the first payroll with them.',
        firstStep: 'Demo focused on payroll and leave.',
      },
      {
        key: 'startup_ops', name: 'Startup founder / operations lead', segment: 'Startups and project teams', role: 'Founder or ops lead',
        goals: ['Who is doing what, every day', 'Simple HR from day one'],
        pains: ['Too many tools', 'No visibility of task progress'],
        triggers: ['Team crosses 8–10 people', 'Remote or hybrid team'],
        channels: ['Startup communities and incubators', 'LinkedIn', 'Kabani Tech clients'],
        objections: ['Already using free tools'],
        offer: 'Startups plan: people plus projects, standups and task allocation in one place.',
        firstStep: 'Demo of projects and daily standups.',
      },
      {
        key: 'multi_site_manager', name: 'Multi-site business manager', segment: 'Multi-site or larger businesses', role: 'Operations or HR head',
        goals: ['One view of attendance across sites', 'Integration with existing systems'],
        pains: ['Each site reports differently'],
        triggers: ['Opening a new site', 'Group-level reporting needed'],
        channels: ['Direct outreach', 'Referrals'],
        objections: ['Custom requirements', 'Data security'],
        offer: '"OneIQ, Your Way" custom plan.',
        firstStep: 'Requirements call.',
      },
    ],
    journey: ['New enquiry', 'Demo booked', 'Demo done', 'Trial', 'Proposal / quote', 'Won', 'Onboarding (data import, AT100 install)', 'First payroll run', 'Monthly check-in for 3 months', 'Renewal (year 2)', 'Add employees or upgrade'],
    returningCustomers: {
      definition: 'A customer renewing, adding employees or terminals, or upgrading their plan.',
      treatment: ['Renewal reminder 60 and 30 days ahead with usage summary', 'Upgrade offer when the team passes 15 employees', 'Named support contact'],
    },
    crossSell: ['Factories using OneIQ → Harmonica energy monitoring', 'Startups using OneIQ → Kabani Tech engineering', 'Training teams → Eventribe for workshops'],
    marketing: [
      'State the Startups plan billing period and the per-employee price on the website.',
      'Partner with accountants and payroll consultants who serve MSMEs (referral fee).',
      'Short videos: "payroll in 10 minutes", "fingerprint attendance with AT100".',
      'Add social links, a FAQ page and one customer story.',
    ],
    sales: [
      'Book the demo within 24 hours of the enquiry; send a 2-line WhatsApp summary after it.',
      'Offer a time-boxed trial with their real employee list.',
      'Measure activation: the first payroll run within 30 days of going live.',
    ],
    product: [
      'Self-service sign-up for the MSME plan would cut sales effort for small teams.',
      'Usage report per customer to support renewals.',
    ],
    kpis: ['Demos per week', 'Demo to trial', 'Trial to paid', 'Activation within 30 days', 'Renewal rate', 'Employees on the platform'],
    websiteFixes: ['Startups plan price has no billing period.', 'Per-employee rate above 15 not stated.', 'No social links, FAQ page or customer stories.', 'Kabani\'s OneIQ page and oneiq.xyz describe the product with different emphasis; pick one reference.'],
  },

  eventribe: {
    summary:
      'Eventribe (operated by Kabani Tech Pvt Ltd) gives event hosts one link for their event and a QR ticket for every guest: event page, ticket types, booking without an account or app, Razorpay payments, guest list and phone check-in. The website positions it as "a tool for hosts, not a marketplace": events are shared by link, not listed in a directory.',
    businessModel: 'Free plan: no plan fee, 20% commission per paid ticket, no fees on free events, limits of 3 live events and 500 tickets a month. Paid plans (Pro, Business) lower the commission and add SMS, WhatsApp and discount codes. 18% GST on fees.',
    howTheyBuy: 'Hosts sign up at app.eventribe.in and create an event themselves. Guests book from the event link.',
    twoSided: 'Hosts are the paying customers and the CRM leads. Guests (attendees) are the host\'s audience; keep them out of the sales CRM unless they become hosts.',
    openDecision: 'The website says Eventribe is not a discovery marketplace. If event discovery is planned, it changes the guest persona into a customer and needs its own marketing plan. Decide before building discovery features.',
    segments: [
      { name: 'Independent workshop hosts', description: 'Artists, makers and instructors running paid workshops (pottery, art, cooking...).' },
      { name: 'Studios and academies', description: 'Yoga, dance, music, art and fitness studios running regular classes.' },
      { name: 'Communities and meetups', description: 'Tech, startup, hobby and alumni communities, often free events.' },
      { name: 'Trainers and educators', description: 'Skill trainers and corporate trainers running sessions.' },
      { name: 'Retreat organisers', description: 'Wellness and travel retreats with higher ticket prices.' },
    ],
    personas: [
      {
        key: 'workshop_host', name: 'Independent workshop host', segment: 'Independent workshop hosts', role: 'Host (decides and pays commission)',
        goals: ['Sell seats without chasing payments on WhatsApp', 'A professional event page'],
        pains: ['Collecting payments by UPI screenshots', 'No-shows and manual guest lists'],
        triggers: ['Planning the next workshop', 'A messy event with payment confusion'],
        channels: ['Instagram', 'WhatsApp groups', 'Cafés and co-working spaces'],
        objections: ['20% commission on the free plan', 'When the money arrives'],
        offer: 'Set up their first event with them; show the guest booking flow on their phone.',
        firstStep: 'Onboarding call and first event live within a week.',
      },
      {
        key: 'studio_owner', name: 'Studio / academy owner', segment: 'Studios and academies', role: 'Owner',
        goals: ['Regular classes booked and paid in advance', 'Know who attends'],
        pains: ['Recurring classes managed by hand', 'Batch capacity'],
        triggers: ['New batch or season', 'Opening a second studio'],
        channels: ['Instagram', 'Local partnerships', 'Referrals between studios'],
        objections: ['Commission on frequent classes'],
        offer: 'Paid plan with lower commission once they run several events a month.',
        firstStep: 'Onboarding call.',
      },
      {
        key: 'community_organiser', name: 'Community / meetup organiser', segment: 'Communities and meetups', role: 'Volunteer or community lead',
        goals: ['Simple RSVP and check-in for free events', 'A guest list they can contact'],
        pains: ['Forms and spreadsheets', 'Unknown turnout'],
        triggers: ['Next meetup date'],
        channels: ['LinkedIn', 'Community platforms', 'Word of mouth'],
        objections: ['Has to be free'],
        offer: 'Free events have no fees; move to paid ticketing for paid meetups later.',
        firstStep: 'Share a template event they can copy.',
      },
      {
        key: 'trainer', name: 'Trainer / educator', segment: 'Trainers and educators', role: 'Trainer or training company',
        goals: ['Registrations and payments for sessions', 'Professional confirmation emails'],
        pains: ['Invoices and attendance lists by hand'],
        triggers: ['New course batch'],
        channels: ['LinkedIn', 'OneIQ and Kabani customer base'],
        objections: ['Needs invoices and GST details'],
        offer: 'Paid ticketing with ticket types for early bird and group.',
        firstStep: 'Onboarding call.',
      },
      {
        key: 'retreat_organiser', name: 'Retreat organiser', segment: 'Retreat organisers', role: 'Owner',
        goals: ['Collect higher-value bookings safely', 'Manage limited capacity'],
        pains: ['Large payments over chat', 'Refund requests'],
        triggers: ['Announcing a retreat'],
        channels: ['Instagram', 'Travel and wellness communities'],
        objections: ['Refunds (shown as coming soon on the website)'],
        offer: 'Paid plan with capacity limits and ticket types.',
        firstStep: 'Onboarding call.',
      },
    ],
    journey: ['New host lead', 'Onboarding call', 'First event live', 'First event done (sales reviewed)', 'Second event within 60 days', 'Repeat host', 'Upgrade to a paid plan'],
    returningCustomers: {
      definition: 'A host who runs a second event, or any host with two or more events.',
      treatment: ['Personal check-in after every event with their sales figures', 'Offer a paid plan once fees on the free plan exceed its price', 'Faster payout support and priority help on event day', 'Feature their events in Eventribe social posts (with permission)'],
    },
    crossSell: ['Trainers and studios → OneIQ for their staff', 'Kabani Tech and OneIQ events → run on Eventribe'],
    marketing: [
      'Instagram reels showing a host selling out with one link; partner with cafés, studios and co-working spaces in Kerala first.',
      'Referral credit for hosts who bring another host.',
      'Publish the Pro and Business plan prices on the pricing page.',
      'Fix the website issues listed below before paid promotion.',
    ],
    sales: [
      'Treat every new host sign-up as a lead: call within 24 hours and help publish the first event.',
      'Track each host\'s events and ticket sales; flag hosts with no event in 60 days for a check-in.',
      'Upgrade conversation when a host runs 3+ events a month or asks for WhatsApp/SMS.',
    ],
    product: [
      'Finish the "coming soon" items hosts ask about most: phone scanner, refunds from the dashboard, bank withdrawals.',
      'Send host sign-ups and events to the CRM automatically (webhook into /api/leads).',
      'Decide on event discovery (see open decision).',
    ],
    kpis: ['Active hosts', 'Events published per month', 'Gross ticket sales', 'Fee revenue (take rate)', 'Hosts running a second event within 60 days', 'Free to paid plan upgrades'],
    websiteFixes: [
      'Sample event "Pottery for Beginners" is dated 28 Nov 2026, which has passed.',
      'Example link uses eventribe.com while the site is eventribe.in.',
      'Pro and Business plan prices are not shown on the pricing page.',
      'Pricing page says money can be withdrawn after the event; the features page lists withdrawals as coming soon.',
      'No social links or app store links.',
    ],
  },
};

/**
 * Additions for the BDM: who to target first, why they buy, and what to ask on the first call.
 * Persona `audience`: buyer (pays us), partner (refers or resells), user (uses the product but does not pay us).
 */
const EXTRAS = {
  kabani: {
    idealCustomer: 'A hardware-led startup, MSME or R&D team with a funded product idea and no complete in-house electronics, firmware and software team.',
    valueProps: [
      'One team from concept to production-ready design, so nothing is lost between vendors',
      'Hardware, firmware, PCB, cloud and app skills in one place',
      'Proven by our own shipped products (Harmonica, OneIQ, Nokoo)',
      'Phase-wise engagement: pay for a prototype first, then decide on pilot and production',
    ],
    salesMotion: 'Consultative and founder-led. Each phase (prototype, pilot, production) is its own deal, so the next phase is a planned repeat sale.',
    salesCycle: '3 to 8 weeks for a prototype phase; 2 to 6 months for enterprise and MedTech (assumption).',
    qualification: [
      'What is the product, who will buy it, and what does it replace?',
      'What exists today: idea, drawings, a breadboard, an earlier prototype?',
      'Is the budget funded (grant, round, internal), and how much is set aside for this phase?',
      'What date matters (investor demo, pilot customer, trade show, certification)?',
      'Who decides, and who signs the NDA and the purchase order?',
      'Target volume and unit cost at production?',
      'Any regulatory path (medical, automotive, wireless certification)?',
    ],
  },
  harmonica: {
    idealCustomer: 'A site with a high electricity bill and machines whose failure stops work: a plant, cold store, hospital, campus, transformer fleet or pumping station.',
    valueProps: [
      'Energy and cost per machine and shift, at your own tariff',
      'Warnings before contract demand is crossed',
      'Vibration and temperature alerts to plan maintenance before a breakdown',
      'Fits existing panels and meters; start with one panel or one critical machine',
      'Alerts on WhatsApp, so the right person sees them',
    ],
    salesMotion: 'Land and expand: a paid pilot on one panel or one critical machine with written success criteria, then the whole site, then sister sites.',
    salesCycle: '4 to 12 weeks for a pilot; 2 to 6 months for a multi-site rollout (assumption).',
    qualification: [
      'Monthly electricity bill and contract demand? Any demand penalties last year?',
      'Which machines stop production if they fail? When was the last breakdown?',
      'How many panels, meters and generator sets? Mobile signal or Wi-Fi at the panel?',
      'Who acts on an alert: maintenance, electrical, plant head?',
      'Who approves spend, and is there an energy or maintenance budget?',
      'Any audit, ESG or customer requirement for energy data?',
    ],
    note: 'The website talks of vibration and temperature alerts, not "predictive maintenance". Use that term in sales material only once trend-based failure prediction ships.',
  },
  oneiq: {
    idealCustomer: 'An MSME or startup with 10 to 100 staff still running attendance and payroll on paper, Excel or WhatsApp.',
    valueProps: [
      'Payroll-ready hours without manual updates',
      'Attendance by fingerprint, NFC or manual check-in',
      'Simple yearly price for MSMEs: ₹9,500 for year one (up to 15 employees), ₹4,000 a year from year two',
      'Projects, tasks and daily standups for startups in the same app',
    ],
    salesMotion: 'Demo-led and quick. Onboarding (and the first payroll run) is part of the sale; renewal is the business.',
    salesCycle: '1 to 4 weeks (assumption).',
    qualification: [
      'How many employees, and how many sites or shifts?',
      'How is attendance captured today, and how is payroll calculated?',
      'Projects and standups too, or attendance and payroll only?',
      'Do you need a fingerprint or NFC terminal?',
      'Who runs payroll each month, and who signs off on software?',
    ],
  },
  eventribe: {
    idealCustomer: 'A host who runs events again and again and today collects bookings over WhatsApp and UPI screenshots.',
    valueProps: [
      'An event page in minutes, shared anywhere by link',
      'Guests book with name and a one-time code: no account, no app',
      'Every guest gets their own QR ticket; check-in with any phone',
      'No fees on free events, no setup fee',
    ],
    salesMotion: 'Product-led with a light touch: sign-up, onboarding call, first event live, second event. Hosts are accounts in the CRM; guests stay in the product.',
    salesCycle: 'Days. The milestone that matters is the second event (assumption).',
    qualification: [
      'What events do you run, and how often?',
      'How many guests per event, and free or paid?',
      'How do you take bookings and payments today?',
      'Do you need ticket types (early bird, members, batches)?',
      'Who checks guests in at the door?',
    ],
    // Attendee personas: users, not buyers. They matter for the discovery decision.
    personas: [
      {
        key: 'repeat_attendee', name: 'Regular attendee', audience: 'user', segment: 'Attendees', role: 'Community member or learner',
        goals: ['All bookings in one place', 'Hear about the next event from hosts they like'],
        pains: ['Tickets spread across emails', 'Missing the next event'],
        triggers: ['A host shares a new link'],
        channels: ['Host WhatsApp groups', 'Instagram'],
        objections: [],
        offer: '"My bookings" today; following a host later.',
        firstStep: 'Not a sales lead. Keep in the product, not the CRM.',
      },
      {
        key: 'event_explorer', name: 'Event explorer (only if discovery is built)', audience: 'user', segment: 'Attendees', role: 'Student or young professional looking for things to do',
        goals: ['Find and book an event in a minute'],
        pains: ['Does not know what is on nearby'],
        triggers: ['Weekend plans', 'New in the city'],
        channels: ['Instagram', 'Search'],
        objections: [],
        offer: 'Opt-in city and category listings, chosen per event by the host, so the "never listed" promise still holds for hosts who want privacy.',
        firstStep: 'Product decision first (see the decision needed above).',
      },
    ],
  },
};

const PARTNERS = new Set(['energy_auditor']);

function build(key) {
  const { personas: extraPersonas = [], ...extra } = EXTRAS[key] || {};
  const base = BASE[key];
  return {
    ...base,
    ...extra,
    personas: [...base.personas, ...extraPersonas].map((p) => ({ audience: PARTNERS.has(p.key) ? 'partner' : 'buyer', ...p })),
  };
}

/** Bump when this file gains new sections or personas that existing databases should receive. */
export const PROFILE_VERSION = 2;

export const PROFILES = Object.fromEntries(Object.keys(BASE).map((k) => [k, { ...build(k), version: PROFILE_VERSION }]));

/** Match a company to its profile by name or domain. */
export function profileKeyFor(company = {}) {
  const n = String(company.name || '').toLowerCase().replace(/[^a-z]/g, '');
  const d = String(company.domain || '');
  if (n.includes('kabani') || d.includes('kabanitech')) return 'kabani';
  if (n.includes('harmonica') || d.includes('harmonica')) return 'harmonica';
  if (n.includes('oneiq') || d.includes('oneiq')) return 'oneiq';
  if (n.includes('eventribe') || d.includes('eventribe')) return 'eventribe';
  return null;
}

/**
 * Fill in profile sections a company does not have yet. Never overwrites what someone edited:
 * a section (e.g. personas, qualification) is added only when it is missing or empty.
 */
export function fillProfile(current = {}, key) {
  const source = PROFILES[key];
  if (!source) return null;
  const out = { ...(current || {}) };
  let changed = false;
  for (const [k, v] of Object.entries(source)) {
    const cur = out[k];
    const empty = cur === undefined || cur === null || cur === '' || (Array.isArray(cur) && !cur.length);
    if (empty) {
      out[k] = v;
      changed = true;
    }
  }
  // Once per profile version: add personas that are new in this file, keep edited ones as they are.
  // (After that, a persona someone deletes in the app stays deleted.)
  if ((current?.version || 0) < PROFILE_VERSION) {
    const have = new Set((out.personas || []).map((p) => p.key));
    const missing = source.personas.filter((p) => !have.has(p.key));
    if (missing.length) out.personas = [...(out.personas || []), ...missing];
    out.version = PROFILE_VERSION;
    changed = true;
  }
  return changed ? out : null;
}
