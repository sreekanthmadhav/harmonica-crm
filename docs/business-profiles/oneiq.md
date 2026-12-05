# OneIQ: business and customer profile

Website: https://www.oneiq.xyz · Tagline: "One less thing to chase."

> Built from the CEO's brief (5 Dec 2026) and the company website. The marketing, sales and product lists are recommendations; "(assumption)" marks figures to confirm. Generated from `server/src/seed/profiles.js`; edit that file (and seed/setup.js, seed/profiles-group.js) and re-run `node server/src/seed/profilesToMarkdown.js`.

## Summary

OneIQ is HR and people management software with two parts: HR (attendance, payroll, leave, overtime) and project management (projects, Kanban, automated stand-ups that fill the Kanban board). The HR part comes with attendance hardware: a fingerprint device, an RFID device, or a combined fingerprint + RFID device.

**How it makes money.** Yearly subscription. The MSME plan (HR and payroll with a device) is ₹9,500 for the first year for up to 15 employees and ₹4,000 a year from year two; the combined HR + projects plan for startups is ₹15,000; custom plans by quote. Devices and onboarding are charged separately.

**How customers buy.** Enquiry or demo request, a needs call (team size, how wages are paid, HR only or HR + projects), a demo (with the device for MSMEs), a short trial or device pilot, then a quote.

**Ideal customer.** MSME: a factory or workshop with 10 to 200 workers paid daily, weekly or monthly, doing attendance on paper or Excel. Startup or team: an organisation running several projects that wants attendance, payroll and stand-ups in one place.

## Why customers buy

- Payroll generated from attendance, for daily, weekly or monthly wages
- Fingerprint, RFID or combined device: no proxy attendance
- HR + projects in one tool: automated stand-ups fill the Kanban board
- Simple yearly price for MSMEs

## How we sell

Two tracks. MSMEs: field and phone sales, device demo at the site, the owner decides fast once payroll is shown working. Startups and teams: demo-led, often through incubators; the project-management part sells it. Onboarding and the first payroll run are part of the sale.

**Sales cycle.** MSMEs 1 to 3 weeks; startups and institutions 2 to 6 weeks (assumption).

## Qualification questions (first call)

1. How many employees, and how are they paid: daily, weekly or monthly?
2. How many shifts and locations?
3. How is attendance taken today, and who makes the payroll?
4. HR only, or HR + projects? How many project teams?
5. Which device: fingerprint, RFID or combined? How many entry points?
6. Who decides: owner, HR head, founder, incubator manager?

## Products and services in the CRM

| Code | Name | Type | Price |
|---|---|---|---|
| OQ-MSME-Y1 | OneIQ for MSMEs: year 1 (up to 15 employees) | subscription | ₹9,500 / yearly |
| OQ-MSME-RENEW | OneIQ for MSMEs: renewal (from year 2) | subscription | ₹4,000 / yearly |
| OQ-EXTRA-EMP | Additional employee | subscription | not set yet / yearly |
| OQ-STARTUP | OneIQ HR + projects (startups & teams) | subscription | ₹15,000 / yearly |
| OQ-CUSTOM | OneIQ, Your Way (custom plan) | subscription | not set yet / yearly |
| OQ-AT100 | ONEIQ AT100 combined device (fingerprint + RFID) | device | not set yet |
| OQ-DEV-FP | Fingerprint attendance device | device | not set yet |
| OQ-DEV-RFID | RFID card attendance device | device | not set yet |
| OQ-RFID-CARD | RFID employee card | device | not set yet |
| OQ-ONBOARD | Onboarding & setup | service | not set yet |

## Reference customers

- IIT Palakkad iHub Foundation: HR + projects (combined version)
- MR Industries (sheet-metal bending and laser cutting): HR & payroll (MSME version)

## How it is set up in the CRM

What things are called: a lead is a **Lead**, a deal is a **Subscription deal**, an account is a **Customer**.

**Sales pipeline:** New enquiry (10%) → Needs call (20%) → Demo done (40%) → Trial / device pilot (60%) → Quote sent (75%) → Decision pending (85%) → Won / Lost

**After the sale (tracked on each won subscription deal):** Account set-up & employee import → Device installed & staff enrolled → First payroll run → Projects & automated stand-ups live (HR + projects) → 30-day adoption check → Renewal

**Lead sources:** Website, Referral, WhatsApp, LinkedIn, Incubator / accelerator, Industry association, Field visit, Partner, Existing group customer, Other

**Industries / domains:** Manufacturing & fabrication, Sheet metal & machining, Textiles & garments, Construction & contractors, Startups & tech teams, Incubators & research foundations, Education & institutions, Retail & services, Healthcare, Other

**Interested in:** Attendance, Daily-wage payroll, Weekly-wage payroll, Monthly payroll, Leave & overtime, Projects & Kanban, Automated stand-ups, Billing, Fingerprint device, RFID device, Fingerprint + RFID device

**Questions on every lead** (stored in `details`):

- Product: HR & payroll (MSME) / HR + projects (startups & teams) / Custom
- Employees
- How staff are paid: Daily / Weekly / Monthly
- Shifts a day
- Locations
- Attendance today: Paper register / Excel / Other software / Biometric without software / Nothing formal
- Device needed: Fingerprint / RFID card / Fingerprint + RFID (combined) / No device (mobile / manual)
- Devices
- Project teams (HR + projects)

**Fields on every subscription deal:**

- Product: HR & payroll (MSME) / HR + projects (startups & teams) / Custom
- Employees on the plan
- Device: Fingerprint / RFID card / Fingerprint + RFID (combined) / No device (mobile / manual)
- Devices
- Go-live (first payroll) date
- Renewal date

## Customer segments

- **MSMEs with wage workers.** Fabrication, machining, textiles, construction and similar businesses with daily, weekly or monthly wages (e.g. MR Industries).
- **Startups and project teams.** Teams that need attendance, payroll and project tracking with stand-ups.
- **Incubators and research foundations.** Organisations running many projects and people (e.g. IIT Palakkad iHub Foundation); also a channel to their startups.

## Customer personas

The key in brackets is what the CRM stores on leads and deals (`persona`).

### MSME owner with wage workers (`msme_owner`)

Segment: MSMEs with wage workers. Role: Owner / MD (decides and pays). Audience: buyer (pays us).

- **Goals:** Correct wages without arguments; Payroll done in minutes, not days; Stop proxy attendance
- **Pains:** Paper registers and Excel; Mixed daily, weekly and monthly wages; Overtime disputes
- **Buying triggers:** Wage dispute or payroll mistake; More workers or a second shift; New financial year
- **Where to reach them:** Field visits in industrial estates; Industry associations; WhatsApp; Referrals from MSME customers
- **Objections:** Workers may not accept fingerprint; Device cost; Will my accountant use it?
- **Offer:** MSME plan with a fingerprint or RFID device, set-up and the first payroll run done with them.
- **First step:** Site visit with a device demo, and a sample payslip from their own data.

### HR or accounts person (`hr_admin`)

Segment: MSMEs with wage workers. Role: Makes the payroll every week or month (user and influencer). Audience: user, not a buyer (keep out of the sales pipeline).

- **Goals:** Payroll-ready hours; Fewer calls from workers
- **Pains:** End-of-month reconciliation; Leave and overtime by hand
- **Buying triggers:** Payroll crunch; New hires
- **Where to reach them:** Demo invitations; Referrals
- **Objections:** Learning a new tool
- **Offer:** Hands-on training on attendance to payslip.
- **First step:** Include them in the demo.

### Startup founder or operations lead (`startup_founder`)

Segment: Startups and project teams. Role: Founder, COO or ops lead. Audience: buyer (pays us).

- **Goals:** One tool for people and projects; Know who is working on what without long meetings
- **Pains:** Too many tools; Stand-ups that eat time; Payroll on spreadsheets
- **Buying triggers:** Team grows past 8 to 10; Funding round; Missed deadlines
- **Where to reach them:** Incubators; LinkedIn; Startup events; Kabani Tech clients
- **Objections:** Already use another project tool; Price for a small team
- **Offer:** HR + projects plan with automated stand-ups filling the Kanban board.
- **First step:** Demo of a stand-up turning into Kanban cards.

### Incubator or research foundation administrator (`incubator_admin`)

Segment: Incubators and research foundations. Role: CEO / admin head (buyer and channel). Audience: buyer (pays us).

- **Goals:** Attendance and payroll for staff and fellows; Visibility across many projects
- **Pains:** Many projects and funders to report to; Mixed staff types
- **Buying triggers:** New funding year; Audit or reporting need
- **Where to reach them:** Direct visits; Startup ecosystem events; Reference: IIT Palakkad iHub Foundation
- **Objections:** Procurement process; Data privacy
- **Offer:** Combined version, plus an introduction offer for their incubated startups.
- **First step:** Meeting with the admin head, with the iHub Foundation as a reference.

### Team lead using stand-ups (`project_lead`)

Segment: Startups and project teams. Role: Project manager or team lead (daily user). Audience: user, not a buyer (keep out of the sales pipeline).

- **Goals:** Stand-ups in minutes; Board that is always up to date
- **Pains:** Updating boards by hand; Status meetings
- **Buying triggers:** New project
- **Where to reach them:** Inside existing customers
- **Offer:** Automated stand-ups that fill the Kanban board.
- **First step:** Onboard their team during set-up.

## Customer journey

New enquiry → Needs call → Demo done → Trial / device pilot → Quote sent → Decision pending → Won → Account set-up → Device installed & staff enrolled → First payroll run → Projects & stand-ups live → 30-day adoption check → Renewal → More employees, devices or the combined plan

## Returning customers

A customer renewing, adding employees or devices, moving from HR only to HR + projects, or opening a new location.

- Renewal call 60 days before the date, with a usage summary
- Loyalty price on renewal and on extra devices (assumption)
- Priority support during payroll week
- Offer the combined plan when they start running projects

## Cross-sell inside the group

- MSME factories on OneIQ: Harmonica energy and machine monitoring
- Startups on OneIQ with a hardware idea: Kabani Tech
- Customers running trainings or events: Eventribe

## Marketing: to do

- Two clear landing pages: "Attendance & payroll for MSMEs" (with the device) and "HR + projects for startups" (with stand-ups and Kanban)
- Case stories with permission: MR Industries (MSME) and IIT Palakkad iHub Foundation (combined)
- Short videos: fingerprint punch to payslip; stand-up to Kanban
- Industrial-estate field campaigns with a device demo kit
- Incubator partnerships: offer for their startups

## Sales: to do

- Ask on the first call: employees, wage cycle, device, HR only or HR + projects
- MSMEs: always demo the device on site; show a payslip built from their own sample data
- Quote device, set-up and plan together
- Book the first payroll run date before closing; the deal is not done until payroll runs

## Product: to do

- Daily and weekly wage payroll must be one click (it is the reason MSMEs buy)
- Usage health score per customer (punches, payroll runs, stand-ups) for renewals
- Publish the startups plan billing period and the per-employee rate
- WhatsApp payslips for workers

## Numbers to track

- Demos a week, by track
- Demo to paid conversion
- Days to first payroll run
- Devices installed
- Renewal rate
- Employees on the platform

## Website fixes noticed

- Startups plan price has no billing period.
- Per-employee rate above 15 not stated.
- No social links, FAQ page or customer stories.
- The device variants (fingerprint, RFID, combined) are not explained.
- Kabani's OneIQ page and oneiq.xyz describe the product with different emphasis; pick one reference.
