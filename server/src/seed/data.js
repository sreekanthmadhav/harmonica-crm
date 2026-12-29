/**
 * Demo data. Product prices and plan names are PLACEHOLDERS: replace them
 * with the real price list before using the CRM for quotes.
 * All companies and people below are fictional.
 */
export const DEMO_PASSWORD = 'Harmonica@123';

export const users = [
  { key: 'director', name: 'Asha Menon', email: 'director@harmonica.local', role: 'director', title: 'Director', avatarColor: '#111111' },
  { key: 'admin', name: 'System Admin', email: 'admin@harmonica.local', role: 'admin', title: 'CRM Administrator', avatarColor: '#4b5563' },
  { key: 'bdm', name: 'Rahul Nair', email: 'bdm@harmonica.local', role: 'bdm', title: 'BDM, Industrial', manager: 'director', territory: 'Kerala & Tamil Nadu', avatarColor: '#CC0000', targets: { monthlyRevenue: 1500000, monthlyDeals: 4 } },
  { key: 'bdm2', name: 'Farah Siddiqui', email: 'bdm2@harmonica.local', role: 'bdm', title: 'BDM, Utilities & Institutions', manager: 'director', territory: 'Karnataka', avatarColor: '#b45309', targets: { monthlyRevenue: 1200000, monthlyDeals: 3 } },
  { key: 'sales1', name: 'Vivek Krishnan', email: 'sales@harmonica.local', role: 'sales', title: 'Sales Executive', manager: 'bdm', territory: 'Kochi', avatarColor: '#2563eb', targets: { monthlyRevenue: 600000, monthlyDeals: 3 } },
  { key: 'sales2', name: 'Meera Pillai', email: 'sales2@harmonica.local', role: 'sales', title: 'Sales Executive', manager: 'bdm', territory: 'Kozhikode', avatarColor: '#059669', targets: { monthlyRevenue: 600000, monthlyDeals: 3 } },
  { key: 'sales3', name: 'Arjun Rao', email: 'sales3@harmonica.local', role: 'sales', title: 'Sales Executive', manager: 'bdm2', territory: 'Bengaluru', avatarColor: '#7c3aed', targets: { monthlyRevenue: 500000, monthlyDeals: 2 } },
  { key: 'cto', name: 'Dr. Anil Varghese', email: 'cto@harmonica.local', role: 'technical', title: 'CTO', manager: 'director', avatarColor: '#4338ca' },
  { key: 'tech1', name: 'Priya Raman', email: 'tech@harmonica.local', role: 'technical', title: 'Application Engineer', manager: 'cto', territory: 'Kerala & Tamil Nadu', avatarColor: '#0f766e' },
  { key: 'marketing', name: 'Neha Thomas', email: 'marketing@harmonica.local', role: 'marketing', title: 'Marketing Lead', avatarColor: '#db2777' },
  { key: 'support', name: 'Joseph Mathew', email: 'support@harmonica.local', role: 'support', title: 'Customer Success', avatarColor: '#0891b2' },
];

export const products = [
  { sku: 'HM-GW-MICRO', name: 'Harmonica Micro IoT Gateway', type: 'device', category: 'Gateway', price: 18500, description: 'Edge gateway, RS-485/Modbus meter reading, Wi-Fi / 4G / LAN uplink.' },
  { sku: 'HM-DT-NODE', name: 'Harmonica DT-Node', type: 'device', category: 'Transformer monitoring', price: 32000, description: 'Distribution-transformer monitor: load, imbalance, oil temperature, power quality.' },
  { sku: 'HM-MN-1P', name: 'MeterNode 1P (Wi-Fi energy meter)', type: 'device', category: 'Metering', price: 3200, description: 'Single-phase Wi-Fi energy meter for shops, tenants and sub-metering.' },
  { sku: 'HM-VN-V1', name: 'VibeNode V1 (vibration edge device)', type: 'device', category: 'Predictive maintenance', price: 9800, description: 'Tri-axial vibration and temperature node for motors, pumps and fans.' },
  { sku: 'HM-SENS-KIT', name: 'Sensor kit (temp / pressure / flow / level)', type: 'device', category: 'Sensors', price: 4500, description: 'Any industrial sensor wired to the gateway; priced per point.' },
  { sku: 'HM-CLOUD-STD', name: 'Harmonica Cloud: Standard (per device)', type: 'subscription', category: 'Platform', price: 3600, billingCycle: 'yearly', description: 'Dashboards, alerts, reports, 13-month data retention.' },
  { sku: 'HM-CLOUD-PRO', name: 'Harmonica Cloud: Pro + HAI (per device)', type: 'subscription', category: 'Platform', price: 7200, billingCycle: 'yearly', description: 'Adds HAI energy-auditor AI, predictive maintenance and power-quality analytics.' },
  { sku: 'HM-AUDIT-CONT', name: 'Continuous energy audit (per site)', type: 'subscription', category: 'Services', price: 15000, billingCycle: 'monthly', description: 'Monthly audit report and expert review on top of the platform.' },
  { sku: 'HM-SVC-SURVEY', name: 'Site survey & load study', type: 'service', category: 'Services', price: 12000, description: 'Walk-through, SLD review and metering plan.' },
  { sku: 'HM-SVC-INSTALL', name: 'Installation & commissioning (per point)', type: 'service', category: 'Services', price: 2500, description: 'Panel work, CT fitting, commissioning and handover.' },
  { sku: 'HM-SVC-PILOT', name: '30-day pilot package', type: 'service', category: 'Services', price: 45000, description: 'Gateway + up to 4 points, 30 days of data and a findings report.' },
];

export const accounts = [
  { name: 'Malabar Cold Chain Pvt Ltd', industry: 'Cold storage', type: 'customer', city: 'Kozhikode', owner: 'sales2', annualEnergySpend: 9600000, employees: 140, sites: [{ name: 'Feroke warehouse', connectedLoadKw: 850, contractDemandKva: 700, meters: 12, dgSets: 2 }] },
  { name: 'Nila Spinning Mills', industry: 'Manufacturing', type: 'prospect', city: 'Palakkad', owner: 'bdm', annualEnergySpend: 42000000, employees: 620, sites: [{ name: 'Unit 1 Kanjikode', connectedLoadKw: 3200, contractDemandKva: 2800, meters: 30, transformers: 3, dgSets: 2 }] },
  { name: 'Sahya Multispeciality Hospital', industry: 'Hospitals & healthcare', type: 'prospect', city: 'Thrissur', owner: 'sales1', annualEnergySpend: 15000000, employees: 900, sites: [{ name: 'Main campus', connectedLoadKw: 1400, meters: 22, dgSets: 3 }] },
  { name: 'Periyar Institute of Technology', industry: 'Campus & institutions', type: 'customer', city: 'Aluva', owner: 'sales1', annualEnergySpend: 6800000, employees: 450, sites: [{ name: 'Engineering block', connectedLoadKw: 600, meters: 18 }, { name: 'Hostels', connectedLoadKw: 300, meters: 8 }] },
  { name: 'Deccan Power Distribution Co.', industry: 'Utilities & transformers', type: 'prospect', city: 'Mysuru', owner: 'bdm2', employees: 2500, sites: [{ name: 'Mysuru circle', transformers: 420 }] },
  { name: 'Coastal Seafoods Exports', industry: 'Cold storage', type: 'prospect', city: 'Kochi', owner: 'sales1', annualEnergySpend: 12000000, employees: 220, sites: [{ name: 'Aroor processing plant', connectedLoadKw: 1100, dgSets: 2 }] },
  { name: 'GreenGrid Energy Auditors', industry: 'Energy auditors & ESCOs', type: 'partner', city: 'Bengaluru', owner: 'bdm2', employees: 35 },
  { name: 'Silver Sands Resort', industry: 'Hospitality', type: 'prospect', city: 'Kovalam', owner: 'sales2', annualEnergySpend: 5400000, employees: 180, sites: [{ name: 'Resort', connectedLoadKw: 520, dgSets: 1 }] },
  { name: 'Western Ghats Water Authority', industry: 'Water & pumping', type: 'prospect', city: 'Kottayam', owner: 'bdm', sites: [{ name: 'Pumping station 4', connectedLoadKw: 900 }] },
  { name: 'Lakeview Mall', industry: 'Retail & malls', type: 'customer', city: 'Kochi', owner: 'sales2', annualEnergySpend: 21000000, employees: 90, sites: [{ name: 'Mall (150 tenants)', connectedLoadKw: 2400, meters: 160 }] },
  { name: 'Sri Kaveri Auto Components', industry: 'Manufacturing', type: 'prospect', city: 'Hosur', owner: 'sales3', annualEnergySpend: 28000000, employees: 380, sites: [{ name: 'Plant 2', connectedLoadKw: 1900, meters: 25 }] },
  { name: 'Tech Meadows IT Park', industry: 'Commercial buildings', type: 'prospect', city: 'Bengaluru', owner: 'sales3', annualEnergySpend: 36000000, sites: [{ name: 'Tower A & B', connectedLoadKw: 4200, dgSets: 4 }] },
];

export const contacts = [
  ['Malabar Cold Chain Pvt Ltd', 'Sameer', 'Koya', 'Plant Head', 'economic_buyer'],
  ['Malabar Cold Chain Pvt Ltd', 'Anil', 'Das', 'Maintenance Manager', 'technical_buyer'],
  ['Nila Spinning Mills', 'Gopinath', 'Varma', 'Managing Director', 'economic_buyer'],
  ['Nila Spinning Mills', 'Priya', 'Raman', 'Electrical Engineer', 'champion'],
  ['Sahya Multispeciality Hospital', 'Dr. Thomas', 'Kurian', 'Administrator', 'economic_buyer'],
  ['Sahya Multispeciality Hospital', 'Biju', 'Joseph', 'Chief Engineer', 'technical_buyer'],
  ['Periyar Institute of Technology', 'Lakshmi', 'Iyer', 'Principal', 'economic_buyer'],
  ['Periyar Institute of Technology', 'Sunil', 'Kumar', 'Estate Officer', 'user'],
  ['Deccan Power Distribution Co.', 'Ravi', 'Shankar', 'Superintending Engineer', 'economic_buyer'],
  ['Coastal Seafoods Exports', 'Mathew', 'George', 'Director', 'economic_buyer'],
  ['GreenGrid Energy Auditors', 'Kavya', 'Reddy', 'Founder', 'influencer'],
  ['Silver Sands Resort', 'Rohan', 'D\'Souza', 'General Manager', 'economic_buyer'],
  ['Western Ghats Water Authority', 'Anitha', 'Nair', 'Executive Engineer', 'technical_buyer'],
  ['Lakeview Mall', 'Faisal', 'Rahman', 'Facility Manager', 'champion'],
  ['Sri Kaveri Auto Components', 'Karthik', 'Subramanian', 'VP Operations', 'economic_buyer'],
  ['Tech Meadows IT Park', 'Deepa', 'Hegde', 'Head of Facilities', 'technical_buyer'],
];

// [name, account, stage, owner, daysToClose, items: [sku, qty, discountPct?], useCases, nextStep]
export const deals = [
  ['Nila Mills: plant-wide energy & demand control', 'Nila Spinning Mills', 'negotiation', 'bdm', 12, [['HM-GW-MICRO', 4], ['HM-SENS-KIT', 20], ['HM-VN-V1', 16], ['HM-CLOUD-PRO', 40, 10], ['HM-SVC-INSTALL', 40]], ['Demand control', 'Predictive maintenance'], 'Revised quote with 10% volume discount'],
  ['Sahya Hospital: DG & critical load monitoring', 'Sahya Multispeciality Hospital', 'pilot', 'sales1', 30, [['HM-SVC-PILOT', 1], ['HM-GW-MICRO', 2], ['HM-CLOUD-STD', 22]], ['DG monitoring', 'Power quality'], 'Pilot review meeting with Chief Engineer'],
  ['Deccan Power: DT monitoring pilot (50 DTs)', 'Deccan Power Distribution Co.', 'proposal', 'bdm2', 45, [['HM-DT-NODE', 50], ['HM-CLOUD-STD', 50]], ['Transformer monitoring'], 'Tender clarification call'],
  ['Coastal Seafoods: cold room energy audit', 'Coastal Seafoods Exports', 'site_survey', 'sales1', 40, [['HM-SVC-SURVEY', 1], ['HM-GW-MICRO', 1], ['HM-SENS-KIT', 8], ['HM-AUDIT-CONT', 1]], ['Continuous energy audit'], 'Survey on site, collect 12 months of bills'],
  ['Silver Sands: guest-block sub-metering', 'Silver Sands Resort', 'discovery', 'sales2', 60, [['HM-MN-1P', 60], ['HM-GW-MICRO', 1], ['HM-CLOUD-STD', 61]], ['Sub-metering / tenant billing'], 'Share brochure and case study'],
  ['Water Authority: pump efficiency monitoring', 'Western Ghats Water Authority', 'proposal', 'bdm', 25, [['HM-GW-MICRO', 2], ['HM-VN-V1', 6], ['HM-SENS-KIT', 6], ['HM-CLOUD-PRO', 8]], ['Water & pump monitoring', 'Predictive maintenance'], 'Follow up on budget approval'],
  ['Sri Kaveri: compressor & motor PdM', 'Sri Kaveri Auto Components', 'discovery', 'sales3', 50, [['HM-VN-V1', 24], ['HM-GW-MICRO', 2], ['HM-CLOUD-PRO', 24]], ['Predictive maintenance'], 'Book a demo with VP Ops'],
  ['Tech Meadows: tower-wide energy intelligence', 'Tech Meadows IT Park', 'site_survey', 'sales3', 70, [['HM-GW-MICRO', 6], ['HM-SENS-KIT', 30], ['HM-CLOUD-PRO', 36], ['HM-AUDIT-CONT', 2]], ['Energy monitoring', 'Continuous energy audit'], 'Get SLDs for Tower A & B'],
  ['GreenGrid: auditor partner kit (5 kits)', 'GreenGrid Energy Auditors', 'negotiation', 'bdm2', 8, [['HM-GW-MICRO', 5], ['HM-SENS-KIT', 10], ['HM-CLOUD-STD', 15, 15]], ['Continuous energy audit'], 'Partner pricing sign-off from Director'],
  ['Malabar Cold Chain: phase 1 (warehouse)', 'Malabar Cold Chain Pvt Ltd', 'won', 'sales2', -40, [['HM-GW-MICRO', 2], ['HM-SENS-KIT', 12], ['HM-CLOUD-PRO', 14], ['HM-SVC-INSTALL', 14]], ['Energy monitoring', 'Demand control'], 'Onboarding complete'],
  ['Periyar Institute: campus metering', 'Periyar Institute of Technology', 'won', 'sales1', -75, [['HM-GW-MICRO', 2], ['HM-MN-1P', 26], ['HM-CLOUD-STD', 28], ['HM-SVC-INSTALL', 26]], ['Energy monitoring', 'Sub-metering / tenant billing'], 'Quarterly review'],
  ['Lakeview Mall: tenant billing (150 shops)', 'Lakeview Mall', 'won', 'sales2', -2, [['HM-MN-1P', 150], ['HM-GW-MICRO', 3], ['HM-CLOUD-STD', 153, 20], ['HM-SVC-INSTALL', 150, 30]], ['Sub-metering / tenant billing'], 'Install schedule for Block C'],
  ['Malabar Cold Chain: phase 2 (DG sets)', 'Malabar Cold Chain Pvt Ltd', 'proposal', 'sales2', 20, [['HM-SENS-KIT', 6], ['HM-CLOUD-PRO', 6]], ['DG monitoring'], 'Send proposal v2'],
  ['Silver Sands: kitchen & HVAC audit', 'Silver Sands Resort', 'lost', 'sales2', -20, [['HM-SVC-SURVEY', 1], ['HM-AUDIT-CONT', 1]], ['Continuous energy audit'], '', 'Budget moved to next financial year'],
];

const first = ['Ajay', 'Bindu', 'Chandran', 'Divya', 'Eldho', 'Fathima', 'Ganesh', 'Hari', 'Indu', 'Jacob', 'Kiran', 'Latha', 'Manoj', 'Nisha', 'Omana', 'Pradeep', 'Reshma', 'Sajan', 'Tina', 'Unni', 'Vinod', 'Yasmin', 'Zubair', 'Rekha', 'Shyam', 'Anand', 'Beena', 'Cyril'];
const last = ['Menon', 'Nair', 'Pillai', 'Varghese', 'Kurian', 'Rao', 'Shetty', 'Iyer', 'Thomas', 'Abraham', 'Hegde', 'Reddy'];
const companies = [
  ['Kerala Rubber Works', 'Manufacturing', 'Kottayam'], ['Anand Hospital', 'Hospitals & healthcare', 'Kannur'], ['St. Mary\'s College', 'Campus & institutions', 'Thrissur'],
  ['Fresh Harvest Cold Storage', 'Cold storage', 'Ernakulam'], ['Bharath Castings', 'Manufacturing', 'Coimbatore'], ['Green Valley Apartments', 'Commercial buildings', 'Kochi'],
  ['Spice Coast Hotels', 'Hospitality', 'Munnar'], ['Metro Pumps & Valves', 'Water & pumping', 'Coimbatore'], ['Vision Eye Care', 'Hospitals & healthcare', 'Kozhikode'],
  ['Unity Plastics', 'Manufacturing', 'Palakkad'], ['City Corporation Water Works', 'Water & pumping', 'Thiruvananthapuram'], ['Ecowatt ESCO', 'Energy auditors & ESCOs', 'Chennai'],
  ['Harbour Ice Plant', 'Cold storage', 'Beypore'], ['Central Mall', 'Retail & malls', 'Thrissur'], ['Kanchi Textiles', 'Manufacturing', 'Erode'],
  ['Hilltop School', 'Campus & institutions', 'Wayanad'], ['Prime Steel Rolling', 'Manufacturing', 'Kanjikode'], ['Nalanda University Campus', 'Campus & institutions', 'Mangaluru'],
  ['Blue Lagoon Resort', 'Hospitality', 'Alappuzha'], ['Sunrise Dairy', 'Cold storage', 'Palakkad'], ['Mysore Granite Works', 'Manufacturing', 'Mysuru'],
  ['Town Hall Community Centre', 'Religious & community', 'Kozhikode'], ['SafeLife Diagnostics', 'Hospitals & healthcare', 'Kochi'], ['Agro Feeds Ltd', 'Manufacturing', 'Thrissur'],
  ['Riverbank Water Board', 'Water & pumping', 'Kottayam'], ['Lotus Engineering College', 'Campus & institutions', 'Palakkad'], ['Delta Paints', 'Manufacturing', 'Hosur'],
  ['Galaxy Multiplex', 'Retail & malls', 'Bengaluru'],
];
const sources = ['website', 'whatsapp', 'linkedin', 'referral', 'expo', 'cold_call', 'email_campaign', 'energy_auditor', 'facebook', 'partner'];
const statuses = ['new', 'new', 'contacted', 'contacted', 'qualified', 'contacted', 'unqualified', 'qualified', 'new'];
const useCases = ['Energy monitoring', 'Demand control', 'DG monitoring', 'Transformer monitoring', 'Power quality', 'Predictive maintenance', 'Sub-metering / tenant billing', 'Continuous energy audit', 'Water & pump monitoring'];
const owners = ['sales1', 'sales2', 'sales3', 'bdm', 'bdm2', 'sales1', 'sales2'];

export function makeLeads() {
  return companies.map(([company, industry, city], i) => {
    const firstName = first[i % first.length];
    const lastName = last[(i * 7) % last.length];
    const status = statuses[i % statuses.length];
    const phone = `+91 9${String(846000000 + i * 104729).slice(0, 9)}`;
    return {
      firstName,
      lastName,
      company,
      industry,
      city,
      state: ['Coimbatore', 'Chennai', 'Erode', 'Hosur'].includes(city) ? 'Tamil Nadu' : ['Bengaluru', 'Mysuru', 'Mangaluru'].includes(city) ? 'Karnataka' : 'Kerala',
      title: ['Plant Head', 'Facility Manager', 'Chief Engineer', 'Owner', 'Energy Manager', 'Admin Head'][i % 6],
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
      phone,
      whatsapp: i % 3 === 0 ? phone : undefined,
      source: sources[i % sources.length],
      status,
      score: Math.min(95, 15 + ((i * 37) % 80)),
      useCases: [useCases[i % useCases.length], useCases[(i + 3) % useCases.length]],
      estimatedDevices: 2 + ((i * 5) % 40),
      estimatedValue: 50000 + ((i * 137) % 30) * 25000,
      connectedLoadKw: 100 + ((i * 89) % 30) * 50,
      consent: { email: true, whatsapp: i % 3 === 0 },
      tags: i % 4 === 0 ? ['expo-2026'] : i % 5 === 0 ? ['hot'] : [],
      owner: owners[i % owners.length],
      daysAgo: (i * 3) % 75,
    };
  });
}

export const automations = [
  {
    name: 'New website lead: instant welcome',
    description: 'Thank the lead within a minute, WhatsApp the brochure, and give the owner a call task.',
    trigger: { event: 'lead.created', conditions: { source: 'website' } },
    steps: [
      { delayMinutes: 1, channel: 'email', subject: 'Thanks for your interest in Harmonica, {{contact.firstName}}', body: 'Hi {{contact.firstName}},\n\nThanks for reaching out about energy monitoring at {{company}}. Harmonica gives you continuous energy auditing, demand control and predictive maintenance on one platform.\n\n{{owner.name}} from our team will call you shortly to understand your site.\n\nClarity for every Watt.\nTeam Harmonica' },
      { delayMinutes: 5, channel: 'whatsapp', body: 'Hi {{contact.firstName}}, this is {{owner.name}} from Harmonica Energy. Here is our 2-page brochure: https://www.harmonicaenergy.com/ . When is a good time for a 10-minute call?' },
      { delayMinutes: 60, action: 'create_task', channel: 'email', subject: 'Call {{contact.name}} ({{company}}) – new website lead', body: 'Qualify: connected load, number of meters/DGs/transformers, current pain (bill, demand penalty, breakdowns).' },
    ],
  },
  {
    name: 'Qualified lead: offer a 30-day pilot',
    trigger: { event: 'lead.status_changed', conditions: { status: 'qualified' } },
    steps: [
      { delayMinutes: 0, channel: 'email', subject: 'A 30-day Harmonica pilot for {{company}}', body: 'Hi {{contact.firstName}},\n\nBased on our conversation, a 30-day pilot on your main incomer and 2–3 key feeders would show exactly where energy and demand charges are going.\n\nShall we fix a site visit this week?\n\n{{owner.name}}\n{{owner.phone}}' },
      { delayMinutes: 4320, channel: 'whatsapp', body: 'Hi {{contact.firstName}}, following up on the pilot proposal for {{company}}. Happy to answer any questions.' },
    ],
  },
  {
    name: 'Proposal sent: 3-day and 7-day nudge',
    trigger: { event: 'deal.stage_changed', conditions: { stage: 'proposal' } },
    steps: [
      { delayMinutes: 4320, channel: 'email', subject: 'Re: Harmonica proposal – {{deal.name}}', body: 'Hi {{contact.firstName}},\n\nJust checking whether you had a chance to go through our proposal. I can walk your team through the numbers in 15 minutes.\n\n{{owner.name}}' },
      { delayMinutes: 10080, action: 'create_task', channel: 'email', subject: 'Call {{contact.name}} about the proposal ({{deal.name}})', body: 'No reply after 7 days: call and ask about decision timeline and budget.' },
    ],
  },
  {
    name: 'Deal won: welcome & onboarding',
    trigger: { event: 'deal.won', conditions: {} },
    steps: [
      { delayMinutes: 0, channel: 'email', subject: 'Welcome to Harmonica, {{company}}!', body: 'Hi {{contact.firstName}},\n\nWelcome aboard. Our customer success team will share the installation schedule and your dashboard login within 48 hours.\n\nClarity for every Watt.\nTeam Harmonica' },
      { delayMinutes: 43200, channel: 'whatsapp', body: 'Hi {{contact.firstName}}, it has been a month since go-live at {{company}}. How are you finding the Harmonica dashboard? Reply here if you want a quick review session.' },
    ],
  },
  {
    name: 'Subscription renewal reminder',
    trigger: { event: 'subscription.renewal_due', conditions: {} },
    steps: [
      { delayMinutes: 0, channel: 'email', subject: 'Your Harmonica subscription renews soon', body: 'Hi {{contact.firstName}},\n\nYour {{subscription.planName}} for {{company}} ({{subscription.devices}} devices) renews on {{subscription.renewalDate}}. Reply to this email if you want to add sites or devices.\n\nTeam Harmonica' },
      { delayMinutes: 0, action: 'create_task', channel: 'email', subject: 'Renewal call: {{company}}', body: 'Check usage, health and upsell (HAI, more feeders, VibeNode).' },
    ],
  },
];

export const campaigns = [
  { name: 'Cold storage energy audit offer', type: 'email_blast', channel: 'email', status: 'completed', objective: 'Pilot bookings from cold-chain operators', startOffset: -45, budget: 20000, spend: 18000, audience: { industries: ['Cold storage'] }, content: { subject: 'Is your cold room paying for energy it does not use?', body: 'Hi {{contact.firstName}},\n\nCold rooms are one of the biggest hidden energy costs. Harmonica shows compressor efficiency, demand peaks and DG run-hours live.\n\nBook a free 30-minute review: https://www.harmonicaenergy.com/' }, metrics: { sent: 420, delivered: 401, opened: 168, clicked: 41, replied: 9, leads: 6 } },
  { name: 'Industrial Expo Kochi 2026', type: 'expo', channel: 'offline', status: 'completed', objective: 'Booth leads', startOffset: -30, budget: 150000, spend: 142000, metrics: { leads: 38 } },
  { name: 'LinkedIn: "Clarity for every Watt" series', type: 'social_post', channel: 'linkedin', status: 'running', objective: 'Brand awareness among plant heads', startOffset: -10, budget: 30000, spend: 9000, content: { body: 'Your power bill tells you how much. Harmonica tells you why. #EnergyEfficiency #IIoT' }, metrics: { sent: 6, delivered: 6, opened: 5400, clicked: 210, leads: 4 } },
  { name: 'WhatsApp: hospital DG monitoring', type: 'whatsapp_broadcast', channel: 'whatsapp', status: 'draft', objective: 'Demos with hospital engineers', startOffset: 5, budget: 5000, audience: { industries: ['Hospitals & healthcare'] }, content: { body: 'Hi {{contact.firstName}}, hospitals lose lakhs a year to unplanned DG runs and power-quality issues. Harmonica watches every DG and critical feeder 24/7. Want a 15-min demo?' } },
];
