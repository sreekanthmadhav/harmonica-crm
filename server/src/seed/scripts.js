/**
 * Starter call scripts, one set per company. They are added once per company (version 1.0, live),
 * so the team has something to read from day one. After that they are edited in the CRM
 * (Sell > Call scripts) and every change is saved as a new minor or major version.
 *
 * products: product codes (SKU) the script is for; [] = every product of the company.
 * personas: persona keys from the company profile; [] = every persona.
 */
const S = (heading, body) => ({ heading, body });
const O = (objection, answer) => ({ objection, answer });

export const STARTER_SCRIPTS = {
  kabani: [
    {
      title: 'Idea owner: first call',
      purpose: 'first_call',
      products: ['KT-SVC-IDEA', 'KT-SVC-DESIGN', 'KT-SVC-PROTO'],
      personas: ['startup_founder', 'individual_innovator'],
      summary: 'For founders and inventors who have an idea and want it built. Goal: understand the idea, how far it is, and book a discovery call under NDA.',
      sections: [
        S('Opening', 'Hi [Name], this is [Your name] from Kabani Tech. You got in touch about building your product idea. Is now a good time for 5 minutes?\n\nWe help founders take an idea from sketch to a working prototype and then to production: electronics, firmware, mechanical design and software in one team.'),
        S('Find out', '1. In one line, what does your product do, and who is it for?\n2. How far have you got: just an idea, sketches, a proof of concept, or a working prototype?\n3. Is it funded? Self-funded, grant or incubator, angel or VC?\n4. Do you have a date in mind, such as a demo day, an investor meeting or a launch?\n5. Roughly how many units would you make in the first year?\n6. Is it a medical, automotive or other regulated product?'),
        S('Tell them', 'We work in phases so you never pay for more than the next step: a feasibility study first, then design, prototype, validation and a pilot batch. You own the IP you pay for, and we sign an NDA before you share the details.'),
        S('Next step', 'Let\'s book a 45-minute discovery call with our engineering lead. I will send the NDA today so you can share drawings and details on that call. Does [day] at [time] work?'),
      ],
      objections: [
        O('We are not ready to share the idea.', 'That is fine. We sign an NDA before you share anything. On this call I only need to know the type of product, not how it works.'),
        O('It sounds expensive.', 'We start with a small feasibility phase, so you know the cost of the full build before committing to it. Many founders use grant money for this phase.'),
        O('A freelancer quoted less.', 'A freelancer can build one board. We cover electronics, firmware, enclosure and production together, so the parts work as one product and can be manufactured.'),
      ],
    },
    {
      title: 'MedTech device: discovery call',
      purpose: 'first_call',
      products: ['KT-SVC-MEDTECH'],
      personas: ['medtech_innovator'],
      summary: 'For doctors and MedTech founders. Goal: understand the clinical need and the regulatory path, then book a call under NDA.',
      sections: [
        S('Opening', 'Hi [Name], this is [Your name] from Kabani Tech. You asked about developing a medical device. We design and build MedTech products with documentation that supports CDSCO and ISO 13485 work. Is now a good time?'),
        S('Find out', '1. What clinical problem does the device solve, and who uses it: a doctor, a nurse or the patient?\n2. Does it touch the patient or measure something from the body?\n3. What risk class do you expect, and have you spoken to a regulatory consultant?\n4. Do you have a hospital or clinician lined up for trials?\n5. How is it funded, and when do you need a working prototype?'),
        S('Tell them', 'We keep design records from day one, so your prototype does not have to be redone for certification. We have built monitoring and wearable devices, and we can work with your regulatory consultant.'),
        S('Next step', 'I will send our NDA now. Then let\'s set a call with our MedTech lead to go through the device and the regulatory plan. Which day works this week?'),
      ],
      objections: [
        O('Certification will take years.', 'The documentation is what usually slows teams down. Building it as we design saves months later.'),
        O('We need a partner who knows hospitals.', 'We can include clinical testing in the validation phase and work with the hospital you choose.'),
      ],
    },
    {
      title: 'MSME or R&D team: product upgrade call',
      purpose: 'first_call',
      products: ['KT-SVC-EMBED', 'KT-SVC-PCB', 'KT-SVC-ROBOTICS', 'KT-SVC-DFM', 'KT-SVC-SW'],
      personas: ['msme_owner', 'corporate_rnd'],
      summary: 'For manufacturers and R&D teams that want to add electronics, automation or software to a product, or make an existing design ready for production.',
      sections: [
        S('Opening', 'Hi [Name], this is [Your name] from Kabani Tech. We are the engineering team that companies call when they want to make a product smart, automate a process, or get a design ready for production. You mentioned [their need]. Can I ask a few questions?'),
        S('Find out', '1. Is this a new product, or an upgrade to one you sell today?\n2. What is missing: electronics, firmware, a mobile app, automation, or production readiness?\n3. Who in your team will own it from your side?\n4. How many units a year, and who manufactures today?\n5. Is there a budget approved for this year?'),
        S('Tell them', 'We can work as your outside R&D team, phase by phase, with fixed prices per phase. You keep the IP, and we hand over drawings, code and the bill of materials.'),
        S('Next step', 'Can we visit or have a video call with you and your engineer to see the current product? Then we will send a scoping note with a price for the first phase.'),
      ],
      objections: [
        O('We have an in-house team.', 'We often work alongside in-house teams on the parts they do not cover, such as PCB layout, firmware or robotics.'),
        O('We tried an outside firm and it went badly.', 'That is why we price in phases with clear outputs. You can stop after any phase and keep everything built so far.'),
      ],
    },
  ],
  harmonica: [
    {
      title: 'Factory energy monitoring: first call',
      purpose: 'first_call',
      products: [],
      personas: ['plant_head', 'cold_chain_owner', 'facility_manager'],
      summary: 'For plants, cold stores and buildings. Goal: find the costly machines and the size of the power bill, then book a site survey or a pilot.',
      sections: [
        S('Opening', 'Hi [Name], this is [Your name] from Harmonica Energy. We help plants see where electricity goes, machine by machine, and catch machine faults before they stop production. Do you have 5 minutes?'),
        S('Find out', '1. About how much is your monthly electricity bill?\n2. What is your contract demand, and do you pay penalties for maximum demand or power factor?\n3. Which machines stop work if they fail: compressors, chillers, motors, pumps?\n4. How do you track energy today: the utility bill, a manual log, an existing meter?\n5. Is there mobile or Wi-Fi signal near the main panel?'),
        S('Tell them', 'We fit a small panel kit and sensors without stopping production. Within a day you see live energy use and alerts on your phone. Most plants find savings in the first month, usually from idle running, demand peaks and machines that are starting to fail.'),
        S('Next step', 'The best first step is a short site visit to look at the panel and the key machines, or a 30-day pilot on one panel. Which works better for you?'),
      ],
      objections: [
        O('We already have energy meters.', 'Meters tell you the total. We show which machine uses it, when, and send an alert when something runs when it should not.'),
        O('We cannot stop the plant to install.', 'Installation is done on live panels by our technicians with clamp-on sensors, usually in a few hours.'),
        O('What is the payback?', 'Most customers recover the cost within a year from demand and idle-running savings. The pilot will show your actual number.'),
      ],
    },
    {
      title: 'Pilot review and close',
      purpose: 'closing',
      products: [],
      personas: [],
      summary: 'For the call at the end of a pilot. Goal: agree the savings found and move to a full roll-out order.',
      sections: [
        S('Opening', 'Hi [Name], your 30-day pilot ends this week. I would like to go through what the data showed and what the next step is.'),
        S('Review together', '1. Savings found in the pilot: [₹ / kWh], from [idle running, demand peaks, power factor].\n2. Alerts raised and what the team did with them.\n3. Which other panels and machines would give the same result?'),
        S('Tell them', 'A full roll-out covers [n] panels and [n] machines. Based on the pilot, the payback is about [n] months.'),
        S('Next step', 'Shall I send the proposal for the full site today, so you can take it to [owner / CFO] this week?'),
      ],
      objections: [
        O('We need to see one more month.', 'We can keep the pilot running while the order is processed, so you lose no data.'),
        O('The budget is next quarter.', 'We can start with the most costly panels now and add the rest next quarter.'),
      ],
    },
  ],
  oneiq: [
    {
      title: 'MSME attendance and payroll with devices: first call',
      purpose: 'first_call',
      products: ['OQ-MSME-Y1', 'OQ-AT100', 'OQ-DEV-FP', 'OQ-DEV-RFID'],
      personas: ['msme_owner', 'hr_admin'],
      summary: 'For factories, workshops and shops with daily, weekly or monthly wages. Goal: find the staff count, wage cycle and device need, then book a demo or a device pilot.',
      sections: [
        S('Opening', 'Hi [Name], this is [Your name] from OneIQ. We help companies like yours take attendance with a fingerprint or RFID device and run daily, weekly or monthly payroll in a few clicks. Do you have 5 minutes?'),
        S('Find out', '1. How many staff do you have, and how many shifts?\n2. How are they paid: daily, weekly, monthly, or a mix?\n3. How do you take attendance today: a register, Excel, an old punching machine?\n4. How long does payroll take each week or month, and who does it?\n5. How many gates or locations need a device?\n6. Do staff need advances or overtime added to the pay?'),
        S('Tell them', 'Staff punch with a fingerprint, an RFID card, or both on the combined device. Attendance goes straight into OneIQ, and wages, overtime and advances are calculated for each wage cycle. MR Industries, a sheet-metal and laser-cutting company, uses this for its shop-floor staff.'),
        S('Next step', 'Let\'s book a 30-minute demo with your payroll person, using your real wage rules. If it fits, we install one device for a two-week pilot. Which day suits you?'),
      ],
      objections: [
        O('Our staff will not use a device.', 'A fingerprint punch takes one second and needs no phone. For staff who cannot use fingerprint, we issue RFID cards.'),
        O('Our wage rules are complicated.', 'Send us your current sheet. We will set your rules up before the demo, so you see your own numbers.'),
        O('We already have a punching machine.', 'Many old machines only store punches. OneIQ turns punches into payroll for daily, weekly and monthly staff, so there is no manual sheet.'),
      ],
    },
    {
      title: 'Startup HR and projects: first call',
      purpose: 'first_call',
      products: ['OQ-STARTUP', 'OQ-CUSTOM'],
      personas: ['startup_founder', 'incubator_admin', 'project_lead'],
      summary: 'For startups, incubators and tech teams. Goal: show attendance, payroll and projects in one tool, with stand-ups that fill the Kanban board.',
      sections: [
        S('Opening', 'Hi [Name], this is [Your name] from OneIQ. We give startups one tool for attendance, payroll and project management, with automated daily stand-ups that update the Kanban board. Is now a good time?'),
        S('Find out', '1. How big is the team, and how many projects run at once?\n2. What do you use today for attendance, payroll and tasks?\n3. How do you run stand-ups: a meeting, Slack, WhatsApp?\n4. For incubators: how many startups are in your programme, and do you track them in one place?'),
        S('Tell them', 'Each person answers a short stand-up from their phone, and OneIQ moves their cards on the Kanban board. Attendance and payroll sit in the same place, so one tool replaces three. IIT Palakkad iHub Foundation runs this combined version.'),
        S('Next step', 'Let\'s set up a free trial for one project team for two weeks. Can I book a 20-minute setup call?'),
      ],
      objections: [
        O('We use Jira or Trello already.', 'Teams that are small find stand-ups that update the board save a daily meeting. You can still export to the tools you use.'),
        O('We are too small for HR software.', 'Pricing is per employee, and a small team is set up in a day.'),
      ],
    },
    {
      title: 'Renewal call',
      purpose: 'renewal',
      products: ['OQ-MSME-RENEW', 'OQ-STARTUP'],
      personas: [],
      summary: 'Start 60 days before the renewal date. Goal: confirm value, check devices and renew, with more staff or modules where they fit.',
      sections: [
        S('Opening', 'Hi [Name], this is [Your name] from OneIQ. Your plan renews on [date]. I wanted to check how things are going before then.'),
        S('Check', '1. Is payroll running on time every cycle?\n2. Are all devices working, and do you need more cards or devices?\n3. Has your staff count changed?\n4. Is anything you would like the system to do that it does not do today?'),
        S('Next step', 'I will send the renewal quote for [n] employees today. If you have added a new location, we can add a device on the same order.'),
      ],
      objections: [
        O('The price is too high for renewal.', 'From year 2 the plan is lower. Let us look at the staff count together to make sure you only pay for active staff.'),
      ],
    },
  ],
  eventribe: [
    {
      title: 'Organiser: first call',
      purpose: 'first_call',
      products: ['ET-FREE', 'ET-PAID'],
      personas: ['independent_organiser', 'community_organiser', 'business_organiser'],
      summary: 'For organisers without a team who take registrations by Google Forms, WhatsApp or UPI. Goal: get their next event page published.',
      sections: [
        S('Opening', 'Hi [Name], this is [Your name] from Eventribe. You run [type of event]. We help organisers put up an event page in a few minutes, take registrations and payments, and send tickets automatically. Do you have 5 minutes?'),
        S('Find out', '1. When is your next event, and how many people do you expect?\n2. Is it free or paid? What is the ticket price?\n3. How do you take registrations and payments today?\n4. How do you check people in at the door?\n5. Would you like people who do not know you yet to find your event on Eventribe?'),
        S('Tell them', 'You make the event page and share one link. People register, pay and get a QR ticket by email. Before the event you see the count live, and on the day you scan tickets at the door from your phone. Free events have no fees.'),
        S('Next step', 'Let\'s create your next event page together now. It takes about 10 minutes. Can I share my screen, or shall I send you the link to start?'),
      ],
      objections: [
        O('Google Forms is free.', 'Forms do not take payment, send tickets or check people in. Eventribe does all three, and free events cost nothing.'),
        O('My audience pays on UPI.', 'They can still pay by UPI, inside the ticket page, and you get the payout with a list of who paid.'),
        O('What are the fees on paid tickets?', 'A small fee per paid ticket, which you can add to the ticket price. [Give current fee.]'),
      ],
    },
    {
      title: 'College fest or large event',
      purpose: 'first_call',
      products: ['ET-PAID', 'ET-SETUP'],
      personas: ['college_organiser', 'corporate_organiser'],
      summary: 'For fests, conferences and corporate events with several ticket types and a busy entry gate. Goal: book a setup call.',
      sections: [
        S('Opening', 'Hi [Name], this is [Your name] from Eventribe. We handle registrations, payments and gate check-in for college fests and large events. Is now a good time?'),
        S('Find out', '1. What are the dates, and how many people across all events?\n2. How many ticket types: per event, passes, early bird, student and outside?\n3. How many entry gates and volunteers?\n4. Who approves the tool: the faculty coordinator, the HR team, or finance?'),
        S('Tell them', 'You get one page for the whole fest with each event as a ticket type, payments to your account, and QR check-in that any volunteer can do from a phone. Our setup assistance builds the page with you.'),
        S('Next step', 'Let\'s book a 30-minute setup call with you and your coordinator this week.'),
      ],
      objections: [
        O('We need approval from the college.', 'I can send a one-page note for your faculty coordinator with how payments and payouts work.'),
      ],
    },
    {
      title: 'After the event: payout and next event',
      purpose: 'onboarding',
      products: [],
      personas: [],
      summary: 'Call within 3 days of the event. Goal: confirm the payout, share the attendee report and get the next event on the calendar.',
      sections: [
        S('Opening', 'Hi [Name], congratulations on [event]. [n] people checked in out of [n] registered. I am calling to make sure your payout and report reached you.'),
        S('Check', '1. Did the payout arrive, and does it match the ticket report?\n2. Did check-in at the door go smoothly?\n3. Would you like the attendee list to invite them to your next event?'),
        S('Next step', 'When is your next event? I can copy this page so the next one is ready in two minutes.'),
      ],
      objections: [],
    },
  ],
};
