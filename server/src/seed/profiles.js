/**
 * Business and customer-relationship profiles for each company in the group.
 *
 * One source of truth: the seed and reset load these into each Company (profile + personas),
 * the server fills them into existing companies that have none (ensureCompanyProfiles),
 * and docs/business-profiles/*.md is written from the same thinking.
 *
 * Facts come from each company's website (checked December 2026). Anything marked
 * "(assumption)" is a starting hypothesis for the sales team to confirm or correct.
 */
export const PROFILES = {
  kabani: {
    profile: {
      summary:
        'Product design and engineering company: concept to prototype, pilot builds and production-ready design under one roof, across IoT, embedded systems, PCB design, robotics, MedTech and custom software. Also the parent of Harmonica, OneIQ, Nokoo and Eventribe.',
      idealCustomer:
        'A hardware-led startup, MSME or R&D team with a funded product idea and no complete in-house electronics, firmware and software team.',
      segments: ['Hardware startups', 'MSMEs adding connected features', 'Enterprise R&D and innovation teams', 'MedTech innovators', 'Robotics and automation teams'],
      valueProps: [
        'One team from concept to production-ready design, so nothing is lost between vendors',
        'Hardware, firmware, PCB, cloud and app skills in one place',
        'Proven by our own shipped products (Harmonica, OneIQ, Nokoo)',
        'Phase-wise engagement: pay for a prototype first, then decide on pilot and production',
      ],
      salesMotion:
        'Consultative, founder-led. Enquiry, requirement call, NDA and scoping, a fixed-scope proposal per phase, then negotiation. Each phase is its own deal, so the next phase is a planned repeat sale.',
      salesCycle: '3 to 8 weeks for a prototype phase; 2 to 6 months for enterprise and MedTech (assumption).',
      retention:
        'Plan the next phase before the current one ends (prototype, then pilot, then production, then sustaining engineering). Offer an annual engineering support retainer. Ask every finished client for a referral and a case study.',
      keyMetrics: ['Enquiry to proposal rate', 'Proposal win rate', 'Average project value', 'Share of clients who buy a second phase', 'Days from enquiry to proposal', 'Referral enquiries per quarter'],
      qualification: [
        'What is the product, who will buy it, and what does it replace?',
        'What exists today: idea, drawings, a breadboard, a previous prototype?',
        'Is the budget funded (grant, round, internal), and how much is set aside for this phase?',
        'What date matters (investor demo, pilot customer, trade show, certification)?',
        'Who decides, and who signs the NDA and the purchase order?',
        'Target volume and unit cost at production?',
        'Any regulatory path (medical, automotive, wireless certification)?',
      ],
      salesTodos: [
        'Reply to every enquiry within one working day with a requirement-call slot',
        'Use a standard NDA and a one-page scoping template so proposals go out within 5 days',
        'Price phases separately and log each phase as its own deal',
        'At every handover, open the next-phase deal with a date',
      ],
      marketingTodos: [
        'Publish 3 to 5 case studies (problem, approach, result) with client approval',
        'Add a services page per domain: IoT, embedded, PCB, robotics, MedTech, software',
        'Show the in-house products as proof of capability',
        'Build relationships with startup incubators and MedTech incubators for referrals',
        'Post build stories on LinkedIn and YouTube monthly',
      ],
      productTodos: [
        'Package fixed-price offers: feasibility study, prototype sprint, DFM review',
        'Keep a reusable IoT reference design (gateway, sensor node, cloud) to cut time to prototype',
      ],
      crossSell: [
        'Clients building connected devices: introduce Harmonica-style monitoring as a white-label or reference platform',
        'Growing startup clients: OneIQ for Startups (people, projects, standups)',
        'Clients running launches, demos or trainings: Eventribe for event pages and check-in',
      ],
    },
    personas: [
      {
        key: 'hw_founder', name: 'Hardware startup founder', segment: 'Hardware startups', role: 'Founder or CTO',
        description: 'Has a funded idea and needs a working, manufacturable product without hiring a full team.',
        pains: ['No in-house electronics or firmware team', 'Freelancer prototypes that do not scale to production', 'Runway pressure'],
        goals: ['Working prototype for investors or a pilot customer', 'Design that can be manufactured at target cost'],
        triggers: ['Funding round or grant received', 'Pilot customer signed', 'Failed earlier prototype'],
        channels: ['LinkedIn', 'Startup incubators', 'Founder referrals', 'Startup events'],
        offer: 'Fixed-scope prototype sprint, then a pilot-build phase',
      },
      {
        key: 'msme_owner', name: 'MSME owner going connected', segment: 'MSMEs', role: 'Owner or managing director',
        description: 'Makes a machine or product today and wants a connected or smarter version.',
        pains: ['Customers ask for remote monitoring', 'Product looks dated next to newer offerings', 'No R&D team'],
        goals: ['Add IoT features without a large hiring cost', 'Keep existing production line'],
        triggers: ['A large customer asks for IoT', 'Export or tender requirement', 'Trade expo'],
        channels: ['Industry associations', 'Trade expos', 'WhatsApp', 'Referrals'],
        offer: 'Feasibility study and IoT retrofit of the existing product',
      },
      {
        key: 'rnd_lead', name: 'Enterprise R&D lead', segment: 'Enterprise R&D', role: 'R&D, innovation or engineering manager',
        description: 'Has a backlog of ideas and too little team bandwidth; needs a reliable partner under NDA.',
        pains: ['Internal team overloaded', 'Vendor reliability and IP protection', 'Slow procurement'],
        goals: ['Proof of concept in weeks, not quarters', 'Clean handover documentation'],
        triggers: ['New budget year', 'Innovation programme', 'Leadership asks for a demo'],
        channels: ['LinkedIn', 'Direct outreach', 'Partner network'],
        offer: 'NDA plus a milestone-billed proof of concept',
      },
      {
        key: 'medtech_innovator', name: 'MedTech innovator', segment: 'MedTech', role: 'Clinician-founder or biomedical startup lead',
        description: 'Building a medical device and needs engineering that supports clinical validation.',
        pains: ['Safety and documentation demands', 'Few engineering teams understand medical devices', 'Long validation cycles'],
        goals: ['Device ready for clinical validation', 'Documentation that supports regulatory submission'],
        triggers: ['Grant or incubator selection', 'Hospital pilot agreed'],
        channels: ['MedTech incubators', 'Hospitals', 'Medical conferences'],
        offer: 'MedTech product development in phases, with documentation (confirm regulatory scope before promising)',
      },
      {
        key: 'robotics_team', name: 'Robotics and automation team', segment: 'Robotics', role: 'Founder or engineering lead',
        description: 'Building robots or automation equipment and needs embedded, sensing and control electronics. (From the CEO brief; not yet on the website.)',
        pains: ['Motor control and sensor integration', 'Board-level reliability', 'Firmware stability'],
        goals: ['Reliable controller and sensor boards', 'Faster iteration'],
        triggers: ['New robot generation', 'Field failures'],
        channels: ['LinkedIn', 'Robotics communities', 'Engineering colleges'],
        offer: 'Embedded and PCB design for controllers and sensor boards',
      },
    ],
  },

  harmonica: {
    profile: {
      summary:
        'IoT energy and asset monitoring with early-warning maintenance: energy by area, machine and shift; demand against contract limits; power quality; vibration and temperature alerts on motors, pumps, compressors and transformers; WhatsApp, SMS and email alerts; remote control; and the HAI assistant. Hardware, connectivity and setup are handled by the team.',
      idealCustomer:
        'A site with a high electricity bill and machines whose failure stops work: a plant, cold store, hospital, campus, transformer fleet or pumping station.',
      segments: ['Manufacturing and process plants', 'Cold storage and food processing', 'Campuses, hospitals and buildings', 'Utilities and transformers', 'Water and pumping', 'Energy auditors and ESCOs'],
      valueProps: [
        'See energy and cost per machine and shift at your own tariff',
        'Warnings before contract demand is crossed',
        'Vibration and temperature alerts to plan maintenance before a breakdown',
        'Fits existing panels and meters; start with one panel or one critical machine',
        'Alerts on WhatsApp, so the right person sees them',
      ],
      salesMotion:
        'Land and expand. Discovery, site survey, a small pilot on one panel or one critical machine, proposal for the site, then expand to more sites. Hardware is a one-time sale; the platform is a yearly subscription.',
      salesCycle: '4 to 12 weeks for a pilot; 2 to 6 months for a multi-site rollout (assumption).',
      retention:
        'Recurring revenue lives in renewals. Send a monthly savings and alerts summary, hold a quarterly review with the plant head, and open renewals 60 days early. Expand from the pilot machine to the whole site, then to sister sites.',
      keyMetrics: ['Pilots started and pilot-to-site conversion', 'Sites and devices live', 'Platform renewal rate', 'Net revenue retention', 'Alerts acted on per site', 'Time from order to live data'],
      qualification: [
        'Monthly electricity bill and contract demand? Any demand penalties last year?',
        'Which machines stop production if they fail? When was the last breakdown?',
        'How many panels, meters and DG sets? Mobile signal or Wi-Fi at the panel?',
        'Who acts on an alert: maintenance, electrical, plant head?',
        'Who approves spend, and is there an energy or maintenance budget?',
        'Any audit, ESG or customer requirement for energy data?',
      ],
      salesTodos: [
        'Always propose a paid pilot on one critical machine or one panel, with success criteria written down',
        'Book the site survey within a week of discovery',
        'At pilot end, review results with the decision maker and open the site proposal the same week',
        'Log devices and sites on every deal so expansion potential is visible',
      ],
      marketingTodos: [
        'Publish anonymised pilot results (savings, breakdowns caught) with permission',
        'Industry pages: cold storage, hospitals, transformers, pumping',
        'Partner programme for energy auditors and ESCOs',
        'WhatsApp follow-up series for enquiries from expos and the website',
        'Seasonal campaigns: summer peak for cold storage, pre-monsoon for pumping',
      ],
      productTodos: [
        'Monthly automatic savings summary for each site (feeds renewals)',
        'Name it predictive maintenance only once trend-based failure prediction is shipped; today the site speaks of vibration and temperature alerts',
        'Self-serve pilot report for the sales team',
      ],
      crossSell: [
        'Plants with shift workers: OneIQ attendance, overtime and payroll',
        'Customers wanting a custom device or integration: Kabani Tech engineering',
      ],
    },
    personas: [
      {
        key: 'plant_head', name: 'Plant or maintenance head', segment: 'Manufacturing and process plants', role: 'Plant head, maintenance manager, electrical manager',
        description: 'Owns uptime and the power bill; is judged on breakdowns and cost per unit.',
        pains: ['Unplanned motor, pump or compressor failures', 'High energy bill with no breakdown by machine', 'Demand penalties'],
        goals: ['Fewer breakdowns', 'Energy cost per machine and shift', 'Data for audits'],
        triggers: ['A costly breakdown', 'A demand penalty on the bill', 'New line or expansion', 'Energy audit due'],
        channels: ['Direct visits', 'Industry expos', 'LinkedIn', 'Energy auditor referrals'],
        offer: 'Pilot: panel kit plus VibeNode on one critical machine',
      },
      {
        key: 'cold_chain_owner', name: 'Cold storage or food processing owner', segment: 'Cold storage and food processing', role: 'Owner or operations head',
        description: 'A compressor failure means spoiled stock; power cuts mean DG cost.',
        pains: ['Compressor failure and spoilage', 'Temperature excursions', 'DG fuel cost'],
        goals: ['Alerts on WhatsApp before stock is at risk', 'Lower energy per tonne'],
        triggers: ['Spoilage incident', 'Summer peak season', 'Customer audit'],
        channels: ['Trade associations', 'WhatsApp', 'Referrals'],
        offer: 'Compressor vibration, temperature and energy alerts',
      },
      {
        key: 'facility_manager', name: 'Campus, hospital or building facility manager', segment: 'Campuses, hospitals and buildings', role: 'Facility or engineering manager',
        description: 'Runs many meters, DG sets and pumps across buildings, often with manual readings.',
        pains: ['Manual meter readings', 'Tenant or department billing disputes', 'DG and pump failures'],
        goals: ['Sub-metering by building or tenant', 'One dashboard for all utilities'],
        triggers: ['Budget review', 'New building', 'Billing dispute'],
        channels: ['Direct outreach', 'Facility management networks', 'LinkedIn'],
        offer: 'Sub-metering with MeterNode and DG monitoring',
      },
      {
        key: 'utility_engineer', name: 'Utility or transformer fleet engineer', segment: 'Utilities and transformers', role: 'Distribution or asset engineer',
        description: 'Responsible for many transformers in the field; failures are costly and public. The website notes deployments on distribution transformers in Karnataka and Tamil Nadu.',
        pains: ['Transformer failures from overload and imbalance', 'No live data from field assets'],
        goals: ['Early warning per transformer', 'Load balancing data'],
        triggers: ['Failure season', 'Tender or smart-grid programme'],
        channels: ['Tenders', 'Utility contacts', 'System integrators'],
        offer: 'Transformer monitoring pilot on a batch of transformers',
      },
      {
        key: 'energy_auditor', name: 'Energy auditor or ESCO', segment: 'Energy auditors and ESCOs', role: 'Auditor or ESCO partner', audience: 'partner',
        description: 'Needs measured baselines and before/after evidence; can bring many sites.',
        pains: ['Manual logging', 'Proving savings'],
        goals: ['Audit-ready reports', 'Recurring monitoring revenue'],
        triggers: ['New audit contract', 'Savings verification'],
        channels: ['Partner programme', 'Associations', 'LinkedIn'],
        offer: 'Partner pricing and audit kits',
      },
    ],
  },

  oneiq: {
    profile: {
      summary:
        'People and project management for small teams: attendance, leave, overtime and payroll from attendance data, plus projects, task allocation and daily standups for startups. Optional ONEIQ AT100 terminal for fingerprint and NFC check-in.',
      idealCustomer: 'An MSME or startup with 10 to 100 staff still running attendance and payroll on paper, Excel or WhatsApp.',
      segments: ['MSMEs (people operations)', 'Startups (people and projects)', 'Multi-site or custom teams'],
      valueProps: [
        'Payroll-ready hours without manual updates',
        'Attendance by fingerprint, NFC or manual check-in',
        'Simple yearly price: ₹9,500 for year one for up to 15 employees, ₹4,000 a year from year two (MSME plan)',
        'Projects, tasks and daily standups for startups in the same app',
      ],
      salesMotion: 'Demo-led and quick. Enquiry, demo booked, demo done, trial or setup, quote, won. Onboarding is part of the sale.',
      salesCycle: '1 to 4 weeks (assumption).',
      retention:
        'Renewal is the business. Make sure payroll runs in the first month, check usage at 30 and 90 days, open renewals 60 days before the date, and upsell extra employees, the terminal and the Startup or custom plan.',
      keyMetrics: ['Demo to paid conversion', 'Time to first payroll run', 'Active users per account', 'Renewal rate', 'Employees per account (expansion)'],
      qualification: [
        'How many employees, and how many sites or shifts?',
        'How is attendance captured today, and how is payroll calculated?',
        'Do you need projects and standups, or attendance and payroll only?',
        'Do you need a biometric or NFC terminal?',
        'Who runs payroll each month, and who signs off on software?',
      ],
      salesTodos: [
        'Offer a demo slot within 24 hours of every enquiry',
        'Always quote the terminal and onboarding with the plan',
        'Book the first payroll run with the customer before closing',
      ],
      marketingTodos: [
        'Publish the price clearly; it is a strength for MSMEs',
        'Payroll-season and new-financial-year campaigns',
        'Short videos: attendance to payslip in 2 minutes',
        'Referral offer for existing customers',
      ],
      productTodos: [
        'Usage health score per account (logins, check-ins, payroll runs) for the renewal team',
        'Self-serve trial with sample data',
        'Publish the additional-employee rate and the Startup plan billing period',
      ],
      crossSell: [
        'Harmonica plant customers with shift workers',
        'Kabani Tech startup clients',
        'Eventribe hosts who run teams of trainers',
      ],
    },
    personas: [
      {
        key: 'msme_owner', name: 'MSME owner', segment: 'MSMEs', role: 'Owner or director',
        description: 'Runs a 10 to 50 person business and wants attendance and payroll off spreadsheets.',
        pains: ['Paper or Excel attendance', 'Payroll errors and overtime disputes', 'Proxy attendance'],
        goals: ['Accurate payroll with less effort', 'Low, predictable cost'],
        triggers: ['Payroll dispute', 'Staff growth past 10 to 15', 'New financial year'],
        channels: ['WhatsApp', 'Local business associations', 'Referrals', 'Google search'],
        offer: 'MSME plan plus AT100 terminal and onboarding',
      },
      {
        key: 'hr_admin', name: 'HR or admin executive', segment: 'MSMEs', role: 'HR, admin or accounts executive', audience: 'user',
        description: 'Does the monthly payroll crunch; influences the purchase and uses the product daily.',
        pains: ['End-of-month reconciliation', 'Leave tracking on paper'],
        goals: ['Payroll-ready hours', 'Fewer staff queries'],
        triggers: ['Month-end payroll pain', 'New hires'],
        channels: ['LinkedIn', 'HR communities', 'Demo invitations'],
        offer: 'Hands-on demo of attendance to payslip',
      },
      {
        key: 'startup_founder', name: 'Startup founder or ops lead', segment: 'Startups', role: 'Founder, COO or ops lead',
        description: 'Needs people, projects and daily standups in one simple tool.',
        pains: ['Too many tools', 'No visibility of who is working on what'],
        goals: ['One place for attendance, tasks and standups'],
        triggers: ['Team growth', 'Remote or hybrid shift', 'Funding round'],
        channels: ['LinkedIn', 'Startup communities', 'Kabani Tech clients'],
        offer: 'OneIQ for Startups',
      },
      {
        key: 'ops_manager', name: 'Multi-site operations manager', segment: 'Multi-site or custom teams', role: 'Operations or HR head',
        description: 'Runs shifts across sites and needs custom workflows and integrations.',
        pains: ['Shift rosters across sites', 'Integration with existing accounting or ERP'],
        goals: ['One view of all sites', 'Custom rules'],
        triggers: ['New site', 'Audit or compliance need'],
        channels: ['Direct outreach', 'Harmonica customers'],
        offer: 'OneIQ, Your Way (custom plan)',
      },
    ],
  },

  eventribe: {
    profile: {
      summary:
        'A tool for hosts, not a marketplace: event page in minutes, booking without accounts, a QR ticket per guest, guest list, and check-in with any phone (including a scanner-only helper login). Free events carry no fees and there is no setup fee. Made in Kerala.',
      idealCustomer: 'A host who runs events again and again (workshops, classes, meetups, trainings, community nights, retreats) and today collects bookings over WhatsApp and UPI screenshots.',
      segments: ['Workshop and class hosts', 'Community and meetup organisers', 'Trainers and institutes', 'Retreat and experience organisers', 'Attendees (users, not buyers)'],
      valueProps: [
        'An event page in minutes, shared anywhere by link',
        'Guests book with name and a one-time code: no account, no app',
        'Every guest gets their own QR ticket; check-in with any phone',
        'No fees on free events, no setup fee',
      ],
      salesMotion:
        'Product-led with a light touch. A host signs up or is invited, gets an onboarding call, runs the first event, and becomes a repeat host. The CRM tracks hosts as accounts; attendees stay in the product, not in the sales pipeline.',
      salesCycle: 'Days. The real milestone is the first live event, then the second (assumption).',
      retention:
        'A host is retained when they run a second event. After each event, send a summary (bookings, check-ins, no-shows) and a "duplicate this event" prompt; call hosts who have not created an event in 45 days.',
      keyMetrics: ['Hosts signed up', 'Hosts with a first live event', 'Repeat hosts (2+ events)', 'Paid tickets and ticket value', 'Check-in rate', 'Hosts lost after the first event'],
      qualification: [
        'What events do you run, and how often?',
        'How many guests per event, and is it free or paid?',
        'How do you take bookings and payments today?',
        'Do you need ticket types (early bird, members, batches)?',
        'Who checks guests in at the door?',
      ],
      salesTodos: [
        'Onboard every new host within 48 hours and help set up the first event page',
        'Track each host’s next event date as the follow-up date',
        'Move hosts to Repeat host after their second event',
      ],
      marketingTodos: [
        'Host stories from Kochi and other Kerala cities',
        'Partner with co-working spaces, studios and community groups',
        'Ticket emails and event pages carry a quiet "Host your own event" link',
        'Instagram and WhatsApp-first content, since that is where links are shared',
      ],
      productTodos: [
        'Host retention: event summary email and one-click duplicate event',
        'Event discovery (new): today events are shared by link and never listed. Add an opt-in public listing per event, by city and category, so hosts who want reach can choose it without breaking the promise to those who do not',
        'Let attendees follow a host and get notified of their next event (the bridge from booking to discovery)',
        'Show pricing for paid tickets clearly on the event creation screen',
      ],
      crossSell: [
        'Trainers and institutes with staff: OneIQ',
        'Kabani Tech and Harmonica launches, demos and trainings run on Eventribe',
      ],
    },
    personas: [
      {
        key: 'workshop_host', name: 'Workshop or class host', segment: 'Workshop and class hosts', role: 'Independent instructor (art, fitness, yoga, skills)',
        description: 'Runs small paid sessions often; today takes bookings over WhatsApp and UPI screenshots.',
        pains: ['Chasing payments and screenshots', 'Not knowing the real headcount', 'Manual guest lists'],
        goals: ['Look professional', 'Know who paid and who came', 'Fill the next batch'],
        triggers: ['A new batch or workshop', 'A messy event with no-shows'],
        channels: ['Instagram', 'WhatsApp groups', 'Studios and co-working spaces'],
        offer: 'Free to start; paid ticket types with capacity',
      },
      {
        key: 'community_organiser', name: 'Community or meetup organiser', segment: 'Community and meetup organisers', role: 'Volunteer or community lead',
        description: 'Runs free or low-cost recurring meetups and needs RSVPs and door check-in.',
        pains: ['RSVPs on forms that do not match who turns up', 'Door check-in chaos'],
        goals: ['Accurate RSVPs', 'Quick check-in with volunteers'],
        triggers: ['Monthly meetup', 'Growing community'],
        channels: ['WhatsApp communities', 'LinkedIn', 'Instagram'],
        offer: 'Free events with no fees; scanner logins for volunteers',
      },
      {
        key: 'training_provider', name: 'Trainer or training institute', segment: 'Trainers and institutes', role: 'Owner or coordinator',
        description: 'Runs batches and corporate trainings with different ticket types.',
        pains: ['Batches and member pricing by hand', 'Attendance proof for clients'],
        goals: ['Ticket types per batch', 'Exportable guest list'],
        triggers: ['New course launch', 'Corporate client request'],
        channels: ['LinkedIn', 'Direct outreach', 'Referrals'],
        offer: 'Ticket types, guest list export and setup assistance',
      },
      {
        key: 'retreat_organiser', name: 'Retreat or experience organiser', segment: 'Retreat and experience organisers', role: 'Founder or organiser',
        description: 'Sells higher-value, capacity-limited experiences.',
        pains: ['Few seats, high value: every booking matters', 'Group bookings'],
        goals: ['Clean group bookings with a ticket per person'],
        triggers: ['Season launch'],
        channels: ['Instagram', 'Travel communities', 'Referrals'],
        offer: 'Paid ticketing with capacity limits and group tickets',
      },
      {
        key: 'repeat_attendee', name: 'Regular attendee', segment: 'Attendees', role: 'Community member or learner', audience: 'user',
        description: 'Books through links shared by hosts they already follow.',
        pains: ['Tickets spread across emails', 'Missing the next event'],
        goals: ['All bookings in one place', 'Hear about the next event from hosts they like'],
        triggers: ['Host shares a new link'],
        channels: ['Host WhatsApp groups', 'Instagram'],
        offer: 'My bookings; future: follow a host',
      },
      {
        key: 'event_explorer', name: 'Event explorer (discovery, future)', segment: 'Attendees', role: 'Student or young professional looking for things to do', audience: 'user',
        description: 'Looks for workshops and meetups in the city at the weekend. Not served today, because events are not listed; this is the persona for the discovery product.',
        pains: ['Does not know what is on nearby'],
        goals: ['Find and book an event in a minute'],
        triggers: ['Weekend plans', 'New in the city'],
        channels: ['Instagram', 'Search'],
        offer: 'Opt-in city and category listings (product roadmap)',
      },
    ],
  },
};

/** Match a company document to its profile by name. */
export function profileKeyFor(name = '') {
  const n = name.toLowerCase();
  if (n.includes('kabani')) return 'kabani';
  if (n.includes('harmonica')) return 'harmonica';
  if (n.includes('oneiq') || n.includes('one iq')) return 'oneiq';
  if (n.includes('eventribe')) return 'eventribe';
  return null;
}

const normalise = (p) => ({ audience: 'buyer', ...p });

/** Fill profile and personas into companies that have none yet. Never overwrites edits. */
export async function ensureCompanyProfiles(Company) {
  const companies = await Company.find();
  let filled = 0;
  for (const c of companies) {
    const key = profileKeyFor(c.name);
    if (!key) continue;
    let changed = false;
    if (!c.profile?.summary) {
      c.profile = PROFILES[key].profile;
      changed = true;
    }
    if (!c.personas?.length) {
      c.personas = PROFILES[key].personas.map(normalise);
      changed = true;
    }
    if (changed) {
      await c.save();
      filled += 1;
    }
  }
  return filled;
}

export const personasFor = (key) => (PROFILES[key]?.personas || []).map(normalise);
