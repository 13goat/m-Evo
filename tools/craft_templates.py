"""Templates for painting furniture made with two and three stars: the plain piece, at the size and place the game expects.

Run: python3 tools/craft_templates.py <folder>
"""
import json, sys
from pathlib import Path
from PIL import Image
import build_art as b

at = json.loads((b.APP / 'src/data/atlas.json').read_text())['meta']['furn']; art = b.furniture_art(); out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
for name in b.CRAFT:
    rows = b.craft_rows(name, at); o = Image.new('RGBA', (1536, 768 * len(rows)))
    for i, (p, view) in enumerate(rows):
        _, _, w, h = at[f'{p}_{view}']; k = 560 / max(w, h); im = b.size(art[f'{p}_{view}'], w * k, h * k)
        for c in (0, 1): o.paste(im, (c * 768 + 384 - im.width // 2, i * 768 + 700 - im.height))
    o.save(out / f'template_{name}.png')
