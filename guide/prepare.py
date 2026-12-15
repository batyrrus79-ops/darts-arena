"""Generate searchable lessons and full-page views from the supplied edition."""
import json
import re
from pathlib import Path
import pymupdf as pdf

out = Path("build/assets")
out.mkdir(parents=True, exist_ok=True)
doc = pdf.open("guide/manual.pdf")
assert len(doc) == 34
items = []
for number, page in enumerate(doc, 1):
    blocks = page.get_text("blocks")
    def clean(b):
        return " ".join(b[4].split())
    item = {"page": number}
    if number <= 24:
        category, _, title, index = blocks[0][4].strip().splitlines()
        assert int(index) == number
        fields = [clean(b) for b in blocks if b[0] > 298 or 320 < b[1] < 400]
        assert len(fields) == 10 and fields[0] == "ЦЕЛЬ УПРАЖНЕНИЯ"
        item.update(title=title, category=category.split(" · ")[0].capitalize(), topic=category,
                    sections=[fields[j] for j in (1,3,5,7,9)])
        page.get_pixmap(matrix=pdf.Matrix(3,3), clip=pdf.Rect(20,102,286,320)).save(out/f"board{number}.png")
    else:
        text = [b for b in blocks if 50 < b[1] < 795]
        title = re.sub(r"^\d+\.\s*", "", clean(text[0]))
        bold = {s["text"].strip() for b in page.get_text("dict")["blocks"]
                for line in b.get("lines", []) for s in line["spans"] if "Bold" in s["font"]}
        parts = []
        prev = 0
        for b in text[1:]:
            val = clean(b)
            if b[0] > 51:
                cells = b[4].strip().splitlines()
                row = [cells[0], " ".join(cells[1:])] if number == 34 else cells
                assert len(row) == (2 if number == 34 else 3)
                if not parts or 'table' not in parts[-1]:
                    parts.append({'table': []})
                parts[-1]['table'].append(row)
            elif val in bold:
                parts.append({'heading': val})
            elif parts and 'body' in parts[-1] and b[1] - prev < 9:
                parts[-1]['body'] += ' ' + val
            else:
                parts.append({'body': val})
            prev = b[3]
        item.update(title=title, category='Справочник', parts=parts)
    page.get_pixmap(matrix=pdf.Matrix(2.5,2.5)).save(out/f"page{number}.png")
    items.append(item)
Path("build/guide.json").write_text(json.dumps(items, ensure_ascii=False),encoding='utf-8')
