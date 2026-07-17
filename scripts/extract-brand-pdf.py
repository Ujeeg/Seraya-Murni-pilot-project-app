"""Extract Seraya brand assets from collateral PDF."""
from __future__ import annotations

import json
import os
from collections import Counter
from pathlib import Path

PDF = Path(r"c:\Users\Ujeeg\Downloads\Collaterals Design_SERAYA_easstudio_2026_Prev3.pdf")
OUT = Path(__file__).resolve().parents[1] / "apps" / "admin-web" / "public" / "brand"
OUT.mkdir(parents=True, exist_ok=True)

try:
    import fitz  # PyMuPDF
except ImportError:
    import subprocess
    import sys

    subprocess.check_call([sys.executable, "-m", "pip", "install", "pymupdf", "-q"])
    import fitz

doc = fitz.open(PDF)
colors: Counter[str] = Counter()
saved: list[str] = []

for i, page in enumerate(doc):
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
    png_path = OUT / f"page-{i + 1:02d}.png"
    pix.save(str(png_path))
    saved.append(png_path.name)

    # sample pixels for dominant colors (skip every 8px)
    samples = pix.samples
    n = pix.n
    for j in range(0, len(samples), n * 8):
        r, g, b = samples[j], samples[j + 1], samples[j + 2]
        # quantize to reduce noise
        r, g, b = (r // 16) * 16, (g // 16) * 16, (b // 16) * 16
        if r + g + b < 30 or r + g + b > 720:
            continue
        colors[f"#{r:02x}{g:02x}{b:02x}"] += 1

    for img_index, img in enumerate(page.get_images(full=True)):
        xref = img[0]
        base = doc.extract_image(xref)
        ext = base["ext"]
        data = base["image"]
        img_path = OUT / f"page-{i + 1:02d}-img-{img_index + 1}.{ext}"
        img_path.write_bytes(data)
        saved.append(img_path.name)

doc.close()

top_colors = [c for c, _ in colors.most_common(20)]
meta = {
    "source": str(PDF),
    "pages": len(saved),
    "top_colors": top_colors,
    "files": saved,
}
(OUT / "palette.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
print(json.dumps(meta, indent=2))
