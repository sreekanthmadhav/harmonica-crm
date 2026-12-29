// Builds the training book: joins the chapter files, adds the red callout pins, prints an A4 PDF with page numbers.
// Usage: node build.mjs [out.pdf]   (run from this folder; needs playwright-core and Microsoft Edge)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const here = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const require = createRequire(process.env.PW_FROM || new URL('./', import.meta.url).href);
const { chromium } = require('playwright-core');
const parts = fs.readdirSync(here).filter((f) => /^\d\d-.*\.html$/.test(f)).sort();
const body = parts.map((f) => fs.readFileSync(path.join(here, f), 'utf8')).join('\n');
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Selling with the CRM</title><link rel="stylesheet" href="book.css"></head><body>${body}
<script>
document.querySelectorAll('.shot[data-pins]').forEach((s) => {
  s.dataset.pins.trim().split(/\\s+/).forEach((xy, i) => {
    const [x, y] = xy.split(',').map(Number);
    const d = document.createElement('div'); d.className = 'pin'; d.textContent = i + 1;
    d.style.left = x + '%'; d.style.top = y + '%'; s.appendChild(d);
  });
});
</script></body></html>`;
fs.writeFileSync(path.join(here, 'book.html'), html);
const out = process.argv[2] || path.join(here, '..', '..', 'Harmonica_CRM_Sales_Training_Book_v1.pdf');
const b = await chromium.launch(process.env.PW_CHANNEL === 'none' ? {} : { channel: process.env.PW_CHANNEL || 'msedge' });
const p = await b.newPage();
await p.goto('file:///' + path.join(here, 'book.html').replace(/\\/g, '/'), { waitUntil: 'load' });
await p.waitForTimeout(1500);
await p.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
  headerTemplate: '<div></div>',
  footerTemplate: '<div style="width:100%;font:8px Segoe UI,Arial;color:#888;padding:0 16mm;display:flex;justify-content:space-between"><span>Selling with the CRM · Harmonica Energy</span><span class="pageNumber"></span></div>' });
await b.close();
console.log('wrote', out);
