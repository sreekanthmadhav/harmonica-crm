# Sales training book: "Selling with the CRM"

Reference book for training new sales joiners on the CRM. The design and the framework (8 parts, one worked example from enquiry to renewal) are **fixed**. Later revisions add to it; they do not redesign it.

- Current version: `../../Harmonica_CRM_Sales_Training_Book_v3.pdf` (A4, 30 Dec 2026), 36 chapters.
- v3 adds Part 7 “Roles, teamwork and managers”: role cards, record visibility, the responsibility (RACI) matrix, the permission matrix (printed from `server/src/config/roles.js`), handing a call up the team, missed-call alerts, Team check and extra permissions. Also My day tabs (Week plan, Asked of others), Undo on lead status, and who can start a deal. Part 8 chapters are renumbered 32–36.
- v2: 56 pages, 3 flow charts. v1 was the first copy shared.
- Shows the simplified CRM from branch `claude/crm-simplify-1798563674`.

## Files

| File | What it is |
|---|---|
| `01-front.html` … `09-practice.html` | One file per part, joined in name order |
| `book.css` | A4 print styles: boxes (rule, tip, say, trainer, ex, good, bad), numbered pins, tables, chips |
| `shots/` | Screenshots (1440x900 at 2x) taken from a local run of the CRM with demo data |
| `build.mjs` | Joins the parts into `book.html`, places red pins from `data-pins="x,y …"` (percent of the image) and prints the PDF with Edge through playwright-core |
| `tools/flow.py` | Draws the three flow charts and writes them into the `<!--FLOW:name-->` markers |
| `tools/story.mjs` | Playwright script that walks the worked example and retakes the screenshots (set `DEMO_PASSWORD`) |
| `tools/pages.py` | Renders page ranges of the PDF as a contact sheet for checking (PyMuPDF) |

## Rebuild

1. `python tools/flow.py 02-foundations.html 03-start.html 06-after.html` (only after changing a flow chart)
2. `PW_FROM=<folder with playwright-core in node_modules>/ node build.mjs ../../Harmonica_CRM_Sales_Training_Book_v3.pdf` (uses Microsoft Edge and Segoe UI; `PW_CHANNEL=none` uses plain Chromium for a quick check, with a different font, so page breaks differ)
3. Check every page for overflow or blank pages, then bump the version in the file name. Never overwrite a version that was shared.

## Rules for every revision

- Harmonica messaging rules: black, white and red `#CC0000`; no competitor names; no unconfirmed figures; no meter brand names.
- No passwords or server addresses in the book: the trainer gives them in class.
- Screens change: retake the shots with `tools/story.mjs` and check the pin positions.

## Planned for the next revision (owner's request, 29 Dec 2026)

Done in v3: screenshots and steps for the hand-over, role and permission changes, with matrices and diagrams. Still to do, when the owner asks:

- More graphics where they help: small diagrams and visual codes (colour or symbol codes) on pages, so the pipeline is easy to read at a glance.
- Sales and marketing skills, not only CRM clicks: management, sales and marketing methods, training methods and training points.
- Standardisation: link the habits to recognised international standards and good practice (for example, the ISO 10002 complaints-handling standard and ISO 9001 customer-focus principles, data-privacy rules for consent). Check each reference before quoting it.
