"""Generate flow chart SVGs for the training book and insert them at <!--FLOW:name--> markers."""
import re, sys, html

RED = '#CC0000'; INK = '#111'; GREY = '#6b7280'; GREEN = '#059669'
LINE = '#555'


class Chart:
    def __init__(self, w, h, mid):
        self.w, self.h, self.mid = w, h, mid
        self.out = []

    def text(self, cx, cy, lines, size=12, weight=400, fill=INK, lh=None):
        lh = lh or size * 1.3
        y0 = cy - (len(lines) - 1) * lh / 2 + size * 0.35
        for i, t in enumerate(lines):
            w = weight
            if t.startswith('**'):
                t = t[2:]; w = 700
            self.out.append(f'<text x="{cx}" y="{y0 + i*lh:.1f}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="middle">{html.escape(t)}</text>')

    def box(self, cx, cy, w, h, lines, kind='step', size=12):
        x, y = cx - w/2, cy - h/2
        styles = {
            'step': ('#fff', INK, INK, 10),
            'start': (INK, INK, '#fff', h/2),
            'red': (RED, RED, '#fff', h/2),
            'won': (GREEN, GREEN, '#fff', h/2),
            'lost': ('#f3f4f6', GREY, '#374151', h/2),
            'soft': ('#fff5f5', RED, INK, 10),
            'note': ('#f9fafb', '#9ca3af', '#374151', 8),
        }
        fill, stroke, tfill, rx = styles[kind]
        dash = ' stroke-dasharray="4 3"' if kind == 'note' else ''
        self.out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="1.5"{dash}/>')
        self.text(cx, cy, lines, size=size, weight=700 if kind in ('start', 'red', 'won', 'lost') else 400, fill=tfill)

    def diamond(self, cx, cy, hw, hh, lines, size=11.5):
        pts = f'{cx},{cy-hh} {cx+hw},{cy} {cx},{cy+hh} {cx-hw},{cy}'
        self.out.append(f'<polygon points="{pts}" fill="#fff" stroke="{RED}" stroke-width="1.8"/>')
        self.text(cx, cy, lines, size=size, weight=700)

    def arrow(self, pts, label=None, lpos=None, dashed=False, color=LINE):
        d = 'M' + ' L'.join(f'{x},{y}' for x, y in pts)
        dash = ' stroke-dasharray="5 4"' if dashed else ''
        self.out.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="1.5"{dash} marker-end="url(#ah-{self.id})"/>')
        if label:
            lx, ly = lpos
            col = GREEN if label == 'Yes' else (RED if label == 'No' else GREY)
            self.out.append(f'<text x="{lx}" y="{ly}" font-size="11" font-weight="700" fill="{col}">{html.escape(label)}</text>')

    def svg(self, label):
        head = (f'<svg viewBox="0 0 {self.w} {self.h}" role="img" aria-label="{html.escape(label)}">'
                f'<defs><marker id="ah-{self.id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
                f'<path d="M0 0L10 5L0 10z" fill="{LINE}"/></marker></defs>')
        return head + ''.join(self.out) + '</svg>'


# ---------- 1. Whole sales process ----------
def process():
    c = Chart(680, 1010, 250); c.id = 'p'
    M, R = 240, 540
    c.box(M, 28, 340, 40, ['Enquiry arrives', ], 'start', 13)
    c.text(M, 62, ['website · WhatsApp · expo · referral · call · list'], size=10.5, fill=GREY)
    c.arrow([(M, 70), (M, 88)])
    c.diamond(M, 124, 120, 36, ['Already in the CRM?', '(search phone or company)'], 11)
    c.arrow([(M+120, 124), (R-110, 124)], 'Yes', (M+128, 117))
    c.box(R, 124, 220, 52, ['Add to the existing record', 'Returning customer → its owner'], 'step', 11)
    c.arrow([(M, 160), (M, 182)], 'No', (M+8, 176))
    c.box(M, 206, 300, 46, ['**Create the lead · status New', 'source, campaign, Interested in'], 'step', 11.5)
    c.arrow([(R, 150), (R, 270), (M+150, 270)])
    c.arrow([(M, 229), (M, 250)])
    c.box(M, 274, 300, 46, ['**First call within 24 hours', 'open the Call script first'], 'step', 11.5)
    c.arrow([(M, 297), (M, 316)])
    c.diamond(M, 350, 100, 34, ['Reached them?'], 12)
    c.arrow([(M+100, 350), (R-110, 350)], 'No', (M+108, 343))
    c.box(R, 350, 220, 60, ['Log “No answer”, send WhatsApp', 'Try again tomorrow, other time', 'After 5 tries: Not a fit → win-back'], 'soft', 10.5)
    c.arrow([(R, 320), (R, 292), (M+150, 292)], dashed=True)
    c.arrow([(M, 384), (M, 404)], 'Yes', (M+8, 399))
    c.box(M, 428, 300, 46, ['**Log call: what they said', 'status Contacted · next step + date'], 'step', 11.5)
    c.arrow([(M, 451), (M, 470)])
    c.diamond(M, 508, 120, 38, ['Qualified?', 'need · site · people · time'], 11.5)
    c.arrow([(M+120, 508), (R-110, 508)], 'No', (M+128, 501))
    c.box(R, 508, 220, 56, ['Keep Contacted with a next step,', 'or Not a fit with a reason', '(comes back as win-back)'], 'soft', 10.5)
    c.arrow([(M, 546), (M, 566)], 'Yes', (M+8, 561))
    c.box(M, 586, 260, 38, ['Start deal  →  Discovery'], 'red', 13)
    c.arrow([(M, 605), (M, 624)])
    c.box(M, 648, 300, 46, ['**Discovery → Site survey', 'tick the checklist on each Log call'], 'step', 11.5)
    c.arrow([(M, 671), (M, 690)])
    c.diamond(M, 724, 100, 34, ['Pilot needed?'], 12)
    c.arrow([(M+100, 724), (R-110, 724)], 'Yes', (M+108, 717))
    c.box(R, 724, 220, 52, ['Pilot / PoC', 'install · data live · review'], 'step', 11)
    c.arrow([(R, 750), (R, 792), (M+150, 792)])
    c.arrow([(M, 758), (M, 774)], 'No', (M+8, 770))
    c.box(M, 798, 300, 46, ['**Quote in the CRM → Proposal sent', 'PDF emailed from the deal'], 'step', 11.5)
    c.arrow([(M, 821), (M, 838)])
    c.box(M, 860, 300, 40, ['**Negotiation: price, payment, delivery'], 'step', 11.5)
    c.arrow([(M, 880), (M, 896)])
    c.diamond(M, 928, 100, 32, ['PO received?'], 12)
    c.arrow([(M+100, 928), (R-110, 928)], 'No', (M+108, 921))
    c.box(R, 928, 220, 46, ['Lost, with the real reason', '+ a win-back task with a date'], 'lost', 11)
    c.arrow([(M, 960), (M, 974)], 'Yes', (M+8, 971))
    c.box(M, 990, 300, 32, ['Won  →  After the sale'], 'won', 13)
    # win-back loop from Lost to Discovery
    c.arrow([(R+110, 928), (668, 928), (668, 648), (M+150, 648)], dashed=True, color=GREEN)
    c.out.append(f'<text x="662" y="790" font-size="10.5" fill="{GREEN}" font-weight="700" text-anchor="end" transform="rotate(-90 662 790)">win-back: reopen at Discovery</text>')
    return c.svg('The whole sales process as a flow chart')


# ---------- 2. Every call ----------
def every_call():
    c = Chart(680, 640, 0); c.id = 'c'
    M = 200
    c.box(M, 26, 300, 36, ['Open the task in My day'], 'start', 12.5)
    c.arrow([(M, 44), (M, 62)])
    c.box(M, 84, 300, 42, ['**Read the history and last note', 'then open the Call script'], 'step', 11.5)
    c.arrow([(M, 105), (M, 124)])
    c.box(M, 144, 300, 38, ['**Call (or meet, visit, WhatsApp)'], 'step', 12)
    c.arrow([(M, 163), (M, 182)])
    c.diamond(M, 216, 110, 34, ['How did it go?'], 12.5)
    # four outcomes across
    xs = [70, 230, 390, 550]
    labels = [['Spoke to them'], ['No answer', 'or Busy'], ['Call back', 'later'], ['Wrong', 'number']]
    hint = [['Write what they said,', 'tick what was done'], ['One line + send', 'a WhatsApp or email'], ['Write the time', 'they asked for'], ['Find the right number;', 'else Not a fit']]
    c.arrow([(M, 250), (M, 266), (xs[0], 266), (xs[0], 284)])
    for i, x in enumerate(xs):
        if i:
            c.arrow([(M, 266), (x, 266), (x, 284)])
        c.box(x, 304, 136, 38, labels[i], 'soft' if i else 'step', 11.5)
        c.text(x, 346, hint[i], size=10, fill=GREY)
        c.arrow([(x, 366), (x, 390), (340, 390), (340, 404)] if True else [])
    c.box(340, 428, 340, 46, ['**Log call: type · outcome · feedback', 'lead status, or checklist + Stage after this'], 'step', 11.5)
    c.arrow([(340, 451), (340, 470)])
    c.diamond(340, 502, 130, 32, ['Still open?'], 12.5)
    c.arrow([(210, 502), (110, 502), (110, 530)], 'Yes', (176, 495))
    c.box(110, 556, 200, 50, ['**Next step + date', 'Tomorrow · 3 days · next week'], 'red', 11)
    c.arrow([(470, 502), (570, 502), (570, 530)], 'No', (478, 495))
    c.box(570, 556, 200, 50, ['Won, Lost or Not a fit', 'with a closing remark'], 'lost', 11)
    c.arrow([(110, 581), (110, 606), (290, 606)])
    c.arrow([(570, 581), (570, 606), (390, 606)])
    c.box(340, 612, 100, 28, ['Save'], 'start', 12)
    c.text(340, 634, [''], size=9)
    return c.svg('What to do on every call, as a flow chart')


# ---------- 3. Win-back ----------
def winback():
    c = Chart(680, 560, 0); c.id = 'w'
    M = 340
    c.box(M, 26, 380, 36, ['A deal is Lost, or a lead is Not a fit'], 'lost', 12.5)
    c.arrow([(M, 44), (M, 64)])
    c.diamond(M, 100, 120, 36, ['What was the', 'reason?'], 12)
    xs = [80, 250, 430, 600]
    reasons = [['Budget or', 'timing'], ['Price'], ['Chose another', 'product'], ['No response']]
    when = [['on the date they gave,', 'or next budget month'], ['in 6 months, with', 'a smaller first phase'], ['10–11 months later,', 'before their renewal'], ['in 3 months, try', 'another person or channel']]
    for i, x in enumerate(xs):
        c.arrow([(M, 136), (M, 150), (x, 150), (x, 168)])
        c.box(x, 190, 150, 42, reasons[i], 'soft', 11.5)
        c.text(x, 232, when[i], size=10, fill=GREY)
        c.arrow([(x, 250), (x, 268), (M, 268), (M, 282)])
    c.box(M, 304, 360, 42, ['**Create a Task with that date', 'it appears in My day when it is time'], 'step', 11.5)
    c.arrow([(M, 325), (M, 344)])
    c.box(M, 366, 360, 42, ['**On the day: read the history and reason', 'bring something useful, then call'], 'step', 11.5)
    c.arrow([(M, 387), (M, 404)])
    c.diamond(M, 436, 110, 32, ['Interested again?'], 12)
    c.arrow([(M-110, 436), (150, 436), (150, 470)], 'Yes', (M-150, 429))
    c.box(150, 500, 250, 56, ['**Same need: reopen the deal at Discovery', 'New need or site: + Deal on the account'], 'won', 10.5)
    c.arrow([(M+110, 436), (530, 436), (530, 470)], 'No', (M+118, 429))
    c.box(530, 500, 250, 56, ['Log the call', 'and set the next win-back date'], 'soft', 11)
    c.arrow([(655, 500), (668, 500), (668, 304), (M+180, 304)], dashed=True)
    return c.svg('Win-back flow chart')


charts = {'process': process(), 'every-call': every_call(), 'winback': winback()}

for fn in sys.argv[1:]:
    h = open(fn, encoding='utf8').read()
    def rep(m):
        name = m.group(1)
        return f'<!--FLOW:{name}-->' + charts[name] + '<!--/FLOW-->'
    h2 = re.sub(r'<!--FLOW:([\w-]+)-->(?:.*?<!--/FLOW-->)?', rep, h, flags=re.S)
    open(fn, 'w', encoding='utf8').write(h2)
    print(fn, h2.count('<!--FLOW:'))
