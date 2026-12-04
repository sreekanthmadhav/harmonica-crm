# Group business profiles

One CRM for the companies of Kabani Tech Pvt Ltd. Each profile covers the customers, personas, journey, and the to-do list for marketing, sales and product. The same content is shown in the CRM under **Customer profiles**, and the persona playbook appears on every lead and deal that has a persona. Generated from `server/src/seed/profiles.js` by `node server/src/seed/profilesToMarkdown.js`.

| Company | What it sells | Profile |
|---|---|---|
| Kabani Tech | Product design and engineering: IoT, embedded systems, PCB design, MedTech and custom software, from concept to prototype, pilot builds and production-ready design. | [kabani.md](kabani.md) |
| Harmonica Energy | Energy, power-quality, vibration and process monitoring with alerts, remote control, reports and the HAI assistant. | [harmonica.md](harmonica.md) |
| OneIQ | HR platform: attendance, payroll, leave and project management, with the AT100 attendance terminal. | [oneiq.md](oneiq.md) |
| Eventribe | Event pages, booking without accounts, QR tickets, guest lists and phone check-in for workshops, classes, meetups and retreats. | [eventribe.md](eventribe.md) |

## Customer care rules (all companies)

1. Every new lead has an owner within 1 working hour.
2. Every new lead is contacted within 24 hours.
3. Every open lead and deal has a dated next step.
4. No open lead goes 14 days without contact: move it forward, nurture it, or close it with a reason.
5. A returning customer is recognised when the enquiry comes in, gets a call within 2 hours, and their account owner is told.
6. Every customer hears from us at least every 60 days; key accounts get a review every quarter.
7. Renewals are worked from 60 days before the date, never after it.

The **Follow-up radar** page in the CRM lists every record that breaks one of these rules, for the selected company or the whole group.

## Customer tiers

Worked out automatically from won deals across every company (`server/src/services/customers.js`).

- **Prospect:** No won deal yet.
- **New customer:** One won deal.
- **Repeat customer:** Two or more won deals with one company.
- **Group customer:** Has bought from two or more companies in the group.
- **Key account:** Three or more won deals, or ₹10 lakh or more won in total.
- Dormant: a customer with no recorded contact for 90 days.
