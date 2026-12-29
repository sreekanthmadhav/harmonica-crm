import sys, pymupdf
doc = pymupdf.open(sys.argv[1]); out = sys.argv[2]; first, last = int(sys.argv[3]), int(sys.argv[4])
last = min(last, doc.page_count)
# contact sheet: 4 pages per row
import math
pages = [doc[i].get_pixmap(dpi=60) for i in range(first - 1, last)]
w, h = pages[0].width, pages[0].height
cols = 4; rows = math.ceil(len(pages) / cols)
sheet = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, cols * (w + 8), rows * (h + 8)), False)
sheet.clear_with(200)
for i, pm in enumerate(pages):
    pm.set_origin((i % cols) * (w + 8), (i // cols) * (h + 8)); sheet.copy(pm, pm.irect)
sheet.save(out); print(doc.page_count, 'pages')
