# Harmonica Energy: business and customer profile

Website: https://www.harmonicaenergy.com · Tagline: "Clarity for every Watt."

> Built from the CEO's brief (5 Dec 2026) and the company website. The marketing, sales and product lists are recommendations; "(assumption)" marks figures to confirm. Generated from `server/src/seed/profiles.js`; edit that file (and seed/setup.js, seed/profiles-group.js) and re-run `node server/src/seed/profilesToMarkdown.js`.

## Summary

Harmonica (by Kabani Tech) is energy and asset intelligence for industry: a panel kit and sensors that measure energy, power quality, vibration, temperature and process values, and a cloud platform with live dashboards, WhatsApp/SMS/email alerts, reports, remote control and the HAI assistant.

**How it makes money.** Hardware sold per site plus a yearly platform subscription; installation and support as services. Pilots on one site or the most important loads come first.

**How customers buy.** Contact form or phone, brochure download, then a site survey and a pilot. Stated process: Fit → Connect → See → Act.

**Ideal customer.** A site with a high electricity bill and machines whose failure stops work: a plant, cold store, hospital, campus, transformer fleet or pumping station.

> The website talks of vibration and temperature alerts, not "predictive maintenance". Use that term in sales material only once trend-based failure prediction ships.

## Why customers buy

- Energy and cost per machine and shift, at your own tariff
- Warnings before contract demand is crossed
- Vibration and temperature alerts to plan maintenance before a breakdown
- Fits existing panels and meters; start with one panel or one critical machine
- Alerts on WhatsApp, so the right person sees them

## How we sell

Land and expand: a paid pilot on one panel or one critical machine with written success criteria, then the whole site, then sister sites.

**Sales cycle.** 4 to 12 weeks for a pilot; 2 to 6 months for a multi-site rollout (assumption).

## Qualification questions (first call)

1. Monthly electricity bill and contract demand? Any demand penalties last year?
2. Which machines stop production if they fail? When was the last breakdown?
3. How many panels, meters and generator sets? Mobile signal or Wi-Fi at the panel?
4. Who acts on an alert: maintenance, electrical, plant head?
5. Who approves spend, and is there an energy or maintenance budget?
6. Any audit, ESG or customer requirement for energy data?

## Products and services in the CRM

| Code | Name | Type | Price |
|---|---|---|---|
| HM-PANEL-KIT | Harmonica panel kit (gateway + energy meter + PSU) | device | not set yet |
| HM-MN-1P | MeterNode 1P (Wi-Fi energy meter) | device | not set yet |
| HM-VN-V1 | VibeNode V1 (vibration sensor) | device | not set yet |
| HM-SENS-PROC | Process sensor (pressure / flow / level / temperature) | device | not set yet |
| HM-RELAY | Remote control module | device | not set yet |
| HM-PLATFORM | Harmonica platform (per site) | subscription | not set yet / yearly |
| HM-HAI | HAI assistant | subscription | not set yet / yearly |
| HM-SVC-SETUP | Installation, setup & support | service | not set yet |
| HM-SVC-AUDIT | Energy audit services (ESCOs & auditors) | service | not set yet |

## How it is set up in the CRM

What things are called: a lead is a **Lead**, a deal is a **Deal**, an account is a **Account**.

**Sales pipeline:** Discovery (10%) → Site survey (25%) → Pilot / PoC (45%) → Proposal sent (60%) → Negotiation (80%) → Won / Lost

**After the sale (tracked on each won deal):** Hardware installation → Commissioning: data live → Training & alert set-up → First monthly review → Expansion: more machines or sites → Renewal

**Lead sources:** Website, WhatsApp, LinkedIn, Facebook, Instagram, Referral, Expo / trade show, Cold call, Email campaign, Partner, Energy auditor, Existing group customer, Other

**Industries / domains:** Manufacturing, Cold storage, Hospitals & healthcare, Campus & institutions, Utilities & transformers, Water & pumping, Commercial buildings, Retail & malls, Hospitality, Energy auditors & ESCOs, Religious & community, Other

**Interested in:** Energy monitoring, Demand control, DG monitoring, Transformer monitoring, Power quality, Predictive maintenance, Sub-metering / tenant billing, Continuous energy audit, Water & pump monitoring, Remote control

**Questions on every lead** (stored in `details`):

- Monthly electricity bill (₹)
- Contract demand (kVA)
- Machines that stop work if they fail
- Connectivity at the panel: Mobile (4G) / Wi-Fi / Ethernet / Not sure

**Fields on every deal:**

- Pilot scope
- Pilot success criteria

## Customer segments

- **Manufacturing and process plants.** Plants paying high electricity bills and demand penalties, with critical motors and pumps.
- **Cold storage and food processing.** Sites where power cuts, generator use and temperature matter.
- **Campuses, hospitals and buildings.** Facility teams responsible for many loads and energy compliance.
- **Utilities and transformers.** Distribution utilities monitoring transformers and feeders.
- **Water and pumping.** Pumping stations and water utilities.
- **Energy auditors, consultants and ESCOs.** Partners who need measured baselines and before/after evidence.

## Customer personas

The key in brackets is what the CRM stores on leads and deals (`persona`).

### Plant head / maintenance manager (`plant_head`)

Segment: Manufacturing and process plants. Role: User and influencer; owner or CFO signs. Audience: buyer (pays us).

- **Goals:** Lower energy bill and no demand penalties; Fewer unplanned breakdowns; Reports without spreadsheets
- **Pains:** Finds problems only when the bill arrives or a machine fails; Manual meter readings
- **Buying triggers:** High bill or demand penalty; A major breakdown; Tariff change or expansion
- **Where to reach them:** Plant visits; Industry associations and industrial parks; WhatsApp; Energy auditors
- **Objections:** Payback period; Installation downtime; Data security
- **Offer:** Site survey and a pilot on the most important loads, with a before/after report.
- **First step:** Site survey visit.

### Facility / engineering manager (`facility_manager`)

Segment: Campuses, hospitals and buildings. Role: Manager of electrical and HVAC systems. Audience: buyer (pays us).

- **Goals:** Visibility of every block and generator; Meet energy-code requirements for buildings; Fewer complaints
- **Pains:** Many meters, no single view; Generator fuel and run hours hard to track
- **Buying triggers:** Energy-code audit (ECSBC 2024 thresholds); New building or block; Budget planning
- **Where to reach them:** Facility management networks; Consultants and auditors; LinkedIn
- **Objections:** Fits with existing meters?; Procurement process
- **Offer:** Building-wide monitoring starting with main incomers and generators.
- **First step:** Walkthrough of the electrical room and single-line diagram.

### Energy auditor / ESCO (partner) (`energy_auditor`)

Segment: Energy auditors, consultants and ESCOs. Role: Partner who recommends and resells. Audience: partner (refers or resells).

- **Goals:** Measured baselines and audit-ready reports; Recurring work after the audit
- **Pains:** Portable loggers give only a snapshot; Proving savings after measures
- **Buying triggers:** New audit contract; Savings verification required
- **Where to reach them:** Professional associations; Direct partner outreach; Webinars
- **Objections:** Margin and partner terms; Who owns the client relationship
- **Offer:** Partner programme: monitoring for their clients, with reports under the audit.
- **First step:** Partner call and a joint pilot at one of their clients.

### Utility / transformer engineer (`utility_engineer`)

Segment: Utilities and transformers. Role: Asset engineer; procurement by tender. Audience: buyer (pays us).

- **Goals:** Fewer transformer failures; Load and power-quality data per transformer
- **Pains:** Failures found late; Field visits for readings
- **Buying triggers:** Failure analysis; Smart-grid or modernisation programme
- **Where to reach them:** Utility tenders; Pilot programmes; Research partnerships
- **Objections:** Tender rules; Scale and support
- **Offer:** Transformer monitoring pilot on a defined set of transformers.
- **First step:** Technical presentation and pilot proposal.

### Cold storage / food processing owner (`cold_chain_owner`)

Segment: Cold storage and food processing. Role: Owner (decides and pays). Audience: buyer (pays us).

- **Goals:** Stock safe during power cuts; Lower generator and electricity cost
- **Pains:** Temperature excursions found too late; Generator use not tracked
- **Buying triggers:** A stock loss; Season start
- **Where to reach them:** WhatsApp; Trade associations; Referrals
- **Objections:** Cost for a small site
- **Offer:** Energy, generator and temperature alerts on WhatsApp.
- **First step:** Site visit.

## Customer journey

Discovery → Site survey → Pilot / PoC → Proposal → Negotiation → Won → Installation → Go-live and training → Monthly report review → Expansion to more loads or sites → Renewal

## Returning customers

A live site that renews, adds loads or sensors, or adds another site.

- Quarterly review of their savings report
- Renewal worked 60 days ahead
- Expansion quotes reuse the existing site data
- Priority support line

## Cross-sell inside the group

- Industrial clients → OneIQ attendance (AT100) for the shop floor
- Hardware customisation → Kabani Tech engineering

## Marketing: to do

- One named case study with permission from a live site (transformer or campus deployment the website mentions).
- Content on demand penalties, ECSBC 2024 building thresholds and generator cost, aimed at plant and facility heads.
- A simple savings estimate page for leads to fill in (becomes a lead in the CRM).
- Keep the clear split between what is available today and what is coming next (predictive maintenance and anomaly detection are listed as coming next on the website).

## Sales: to do

- Lead with a site survey and a paid or time-boxed pilot; agree success measures before the pilot starts.
- Convert pilots with a before/after report and a proposal in the same meeting.
- Work through energy auditors and ESCOs as a channel; track them as partner accounts.

## Product: to do

- Publish a price guide (per site, per meter) so proposals are faster.
- Prioritise the roadmap items customers ask for in the CRM (record them as tags on deals).

## Numbers to track

- Site surveys per month
- Pilot to paid conversion
- Sites live
- Annual recurring revenue
- Renewal rate
- Devices under subscription

## Website fixes noticed

- No pricing, no named clients and no case studies.
- No social links on the Harmonica pages read.
