"""Cuts the painted sheets into small atlases for the game: icons, critters, pets, furniture, crops, props, scenes.

Run: python3 tools/build_art.py [part ...]  A part is a function below, such as rare; the other sheets then stay as they are.
      (needs Pillow and numpy; run build_naru.py for the character)
Reads Raw-Assets, never writes there. A file named *_v2.png wins over the first one.
Writes public/art/v4/*.webp and src/data/atlas.json, where each name maps to [sheet, x, y, w, h].
"""
import csv, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from build_naru import comps

APP = Path(__file__).resolve().parents[1]; ROOT = APP.parents[1]; RAW = ROOT / 'Raw-Assets/_Inbox'; OUT = APP / 'public/art/v4'
ATLAS = {}; META = {}
ROWS = {r['file_name'].replace('.png', ''): r for r in csv.DictReader(open(ROOT / 'Design/prototype-art-v0.4/sheet-list.csv', encoding='utf-8-sig'))}


def load(name):
    p = next((q for v in (4, 3, 2) if (q := RAW / f'{name}_v{v}.png').exists()), RAW / f'{name}.png'); return Image.open(p).convert('RGBA') # the newest version


def cut(sheet, cols, rows, i):
    w, h = sheet.width / cols, sheet.height / rows; x, y = i % cols, i // cols; return sheet.crop((round(x * w), round(y * h), round((x + 1) * w), round((y + 1) * h)))


def solid(im): # bounding box that ignores the faint haze around a picture
    a = np.array(im)[..., 3] > 24; ys, xs = np.where(a.any(1))[0], np.where(a.any(0))[0]; return (int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1)


def trim(im): return im.crop(solid(im))
def size(im, w, h): return im.convert('RGBa').resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS).convert('RGBA')


def fit(im, w, h, pad=0, bottom=False):
    im = trim(im); k = min((w - pad * 2) / im.width, (h - pad * 2) / im.height); im = size(im, im.width * k, im.height * k); o = Image.new('RGBA', (w, h)); o.paste(im, ((w - im.width) // 2, h - pad - im.height if bottom else (h - im.height) // 2)); return o


def named(sheet):
    r = ROWS[sheet]; c, n = (int(v) for v in r['grid_columns_x_rows'].split('x')); im = load(sheet)
    return [(name.strip(), cut(im, c, n, i)) for i, name in enumerate(r['cells_in_reading_order'].split(',')) if name.strip()]


def pack(sheet, items, width=1536, quality=80):
    """Rows of pictures, tallest first, 2 px apart."""
    x = y = tall = 0; at = {}
    for name, im in sorted(items.items(), key=lambda t: -t[1].height):
        if x + im.width > width: x = 0; y += tall + 2; tall = 0
        at[name] = (x, y); tall = max(tall, im.height); x += im.width + 2
    o = Image.new('RGBA', (width, y + tall))
    for name, im in items.items(): o.paste(im, at[name]); ATLAS[name] = [sheet, *at[name], im.width, im.height]
    o = o.crop((0, 0, max(at[n][0] + items[n].width for n in items), o.height)); o.save(OUT / f'{sheet}.webp', quality=quality, method=6)


def icons():
    it = {}
    for s in ('items_1', 'items_2', 'icons_1', 'icons_2'):
        for name, im in named(s): it['ic_' + name.replace('ui_', '')] = fit(im, 192, 192, 7)
    for n, im in zip(('cotton', 'feather', 'fiber', 'stone'), cells('items_3', 2, 2)): it['ic_' + n] = fit(im, 192, 192, 7)
    for n, im in zip(('sound', 'mute', 'close', 'reset'), cells('icons_3', 3, 2)): it['ic_' + n] = fit(im, 192, 192, 7)
    it['ic_soup'] = fit(Image.open(ROOT / 'Raw-Assets/items/soup.png').convert('RGBA'), 192, 192, 7); pack('icons', it, 1552)


def critters():
    order = json.loads((APP / 'tools/critters.json').read_text()); it = {}; n = 0
    for s in range(1, 10):
        im = load(f'monsters_{s}'); rows = 1 if s == 9 else 3
        for r in range(rows):
            fr = [cut(im, 4, rows, r * 4 + i) for i in range(4)]; b = [solid(f) for f in fr]; x0, y0, x1, y1 = min(q[0] for q in b), min(q[1] for q in b), max(q[2] for q in b), max(q[3] for q in b); k = min(156 / (x1 - x0), 150 / (y1 - y0))
            for i, f in enumerate(fr): # one scale and one ground line for the whole row, so the animation does not jump
                q = size(f.crop((x0, y0, x1, y1)), (x1 - x0) * k, (y1 - y0) * k); o = Image.new('RGBA', (164, 164)); o.paste(q, ((164 - q.width) // 2, 156 - q.height)); it[f'cr_{order[n]}_{i}'] = o
            n += 1
    assert n == len(order); pack('critters', it, 1660)


def pets():
    for p in ('mandro', 'purr', 'loto', 'slime'):
        for evo in ('', '_evo'):
            im = load(f'pet_{p}{evo}'); fr = [cut(im, 4, 3, i) for i in range(12)]; b = [solid(f) for f in fr]; x0, y0, x1, y1 = min(q[0] for q in b), min(q[1] for q in b), max(q[2] for q in b), max(q[3] for q in b); k = 230 / (b[0][3] - b[0][1]); w, h = round((x1 - x0) * k), round((y1 - y0) * k); o = Image.new('RGBA', (w * 6, h * 2))
            for i, f in enumerate(fr): o.paste(size(f.crop((x0, y0, x1, y1)), w, h), (i % 6 * w, i // 6 * h))
            foot = np.median([q[3] for q in b[:4]]); o.save(OUT / f'pet_{p}{evo}.webp', quality=80, method=6); META[f'pet_{p}{evo}'] = [w, h, round(((b[0][0] + b[0][2]) / 2 - x0) / (x1 - x0), 3), round((foot - y0) / (y1 - y0), 3), 230]


def furniture_art():
    art = {}
    for s in range(1, 8):
        for name, im in named(f'furniture_{s}'): art[name] = trim(im)
    art['sofa_r0'] = trim(Image.open(ROOT / 'Raw-Assets/furniture/sofa_r0.png').convert('RGBA')); art['sofa_r1'] = art['sofa_r1'].transpose(Image.FLIP_LEFT_RIGHT)
    g = art['garland_r0']; up = g.width // 2; o = Image.new('RGBA', (g.width, g.height + up)); o.paste(g, (0, up)); art['garland_r0'] = trim(o.transform(o.size, Image.AFFINE, (1, 0, 0, .5, 1, 0), Image.BICUBIC)) # drawn flat, so it is slanted to follow the wall
    return art


def furniture():
    """Fitted to the box the game's own drawing fills, measured with tools/furniture_boxes.json. [x0, y0] of that box is kept next to each picture."""
    box = json.loads((APP / 'tools/furniture_boxes.json').read_text()); it = {}; art = furniture_art()
    at = {}
    for name, im in art.items():
        x0, y0, x1, y1 = box[name]; w, h = x1 - x0, y1 - y0; k = min(w / im.width, h / im.height * 1.12)
        if name.split('_')[0] in ('picture', 'window', 'garland', 'clock'): W, H = w, h; x, y = x0, y0
        else: W, H = im.width * k, im.height * k; x, y = (x0 + x1 - W) / 2, y1 - H
        it['f_' + name] = size(im, W * 2.6, H * 2.6); at[name] = [round(x, 1), round(y, 1), round(W, 1), round(H, 1)]
    META['furn'] = at; pack('furniture', it, 1700)


def crops():
    it = {}
    for s in ('crops_1', 'crops_2'):
        cells = named(s)
        for r in range(3):
            row = cells[r * 3:r * 3 + 3]; b = [solid(im) for _, im in row]; k = min(168 / max(q[2] - q[0] for q in b), 160 / max(q[3] - q[1] for q in b))
            for (name, im), q in zip(row, b):
                p = im.crop(q); p = size(p, p.width * k, p.height * k); o = Image.new('RGBA', (200, 200)); o.paste(p, ((200 - p.width) // 2, 184 - p.height)); _, c, n = name.split('_'); it[f'crop_{c}_{int(n) - 1}'] = o
    pack('crops', it, 1212)


def props():
    it = {}; f = dict(named('farm_parts_1'))
    for i, n in enumerate(('soil_dry', 'soil_wet')): p = trim(f[n]); p = size(p, 252, p.height * 252 / p.width); o = Image.new('RGBA', (260, 160)); o.paste(p, (4, 82 - p.height // 2)); it[f'soil{i}'] = o
    p = trim(f['fence']); p = size(p, 98, p.height * 98 / p.width); o = Image.new('RGBA', (80, 90)); o.paste(p, (-9, 84 - p.height)); it['fence'] = o
    p = trim(f['post']); p = size(p, 21, p.height * 21 / p.width); o = Image.new('RGBA', (40, 90)); o.paste(p, (10, 84 - p.height)); it['post'] = o
    for s in ('props_1', 'props_2'):
        for name, im in named(s): p = trim(im); k = 230 / max(p.size); it['p_' + name] = size(p, p.width * k, p.height * k)
    pack('props', it, 1400)


# the opening of each hat, cut away so the head fills it (points in the trimmed picture, 342 px wide)
INSIDE = {'fox': [(48, 300), (52, 288), (90, 245), (130, 212), (170, 185), (215, 165), (260, 161), (300, 167), (317, 185), (345, 200), (345, 330), (48, 330)],
          'slime': [(50, 310), (52, 285), (75, 250), (110, 220), (150, 195), (200, 180), (250, 175), (290, 180), (312, 195), (320, 215), (345, 230), (345, 320), (50, 320)],
          'garden': [(48, 405), (50, 385), (70, 355), (110, 325), (160, 302), (210, 290), (260, 287), (300, 292), (320, 305), (345, 320), (345, 405)],
          'post': [(255, 166), (275, 180), (292, 205), (310, 220), (322, 230), (318, 260), (300, 290), (262, 308), (250, 330), (230, 330), (230, 170)],
          'lotus': [(93, 312), (96, 290), (115, 245), (150, 212), (190, 195), (230, 190), (270, 197), (300, 215), (308, 240), (305, 275), (312, 300), (322, 318), (300, 345), (255, 310), (240, 262), (150, 290)]}
WIDE = {'fox': 222, 'slime': 226, 'garden': 226, 'post': 238, 'lotus': 236}


# Where wings and tail sit on the base figure (approved places: Design/prototype-art-v0.11/placement). The joint is the point that follows the
# body from pose to pose: BACK[0] and HIP[0] in src/draw/art.ts, in figure units.
PLACE = json.loads((APP.parents[1] / 'Design/prototype-art-v0.11/placement/positions.json').read_text())['pos']; JOINT = {'wings': (150, 212), 'tail': (122, 272)}


def joined(s, slot, c):
    """Wings or a tail at the size worn, with its joint in figure units from the top left corner."""
    v = PLACE[s][slot]; k = 2.3 / v['scale']; b = solid(c); p = trim(c); x, y = JOINT[slot] # k: pixels of the drawing in one figure unit
    META.setdefault('pivot', {})[f'on_{s}_{slot}'] = [round(x - (v['x'] - 24) / 2.3 - b[0] / k, 1), round(y - (v['y'] - 30) / 2.3 - b[1] / k, 1)]; return p, size(p, p.width / k, p.height / k)


SAG = {'fox': .2, 'slime': .2, 'garden': .2, 'post': .07, 'lotus': .12} # how far the inside hangs below the line between the two ends of the rim, as a share of its length


def lining(p, s):
    """The inside of the back of a hat: it fills the whole opening, so nothing behind the head shows through (Gotch, 2027-01-02). Grey shades that the game multiplies with the colour of the hat."""
    a = np.pad(np.array(p)[..., 3] > 128, ((0, round(p.height * .25)), (0, 0))); H, W = a.shape; ys, xs = np.where(a); q = sorted({(int(x), int(y)) for y in np.unique(ys) for x in (xs[ys == y].min(), xs[ys == y].max())}); hull = []
    for way in (q, q[::-1]):
        h = []
        for c in way:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (c[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (c[0] - h[-2][0]) <= 0: h.pop()
            h.append(c)
        hull += h[:-1]
    m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(hull, fill=255); hole = (np.array(m) > 0) & ~a & (np.cumsum(a, 0) > 0)
    best = np.zeros_like(a); part = comps(hole, 200)[0]; best[part[:, 0], part[:, 1]] = True # the opening is the largest gap with hat above it
    # the longest side of the hull along the opening runs between the two ends of the rim: from there the cloth sags
    near = np.array(Image.fromarray((best * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0; edge = [(u, v) for u, v in zip(hull, hull[1:] + hull[:1]) if near[min(H - 1, (u[1] + v[1]) // 2), min(W - 1, (u[0] + v[0]) // 2)]]
    u, v = sorted(max(edge, key=lambda e: np.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]))); dx, dy = v[0] - u[0], v[1] - u[1]; z = 3; n = 40; sag = [(u[0] + dx * t - dy * SAG[s] * d, u[1] + dy * t + dx * SAG[s] * d) for t, d in ((i / n, (1 - abs(2 * i / n - 1) ** 2.6)) for i in range(n + 1))]
    i = Image.fromarray((best * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(11)).resize((W * z, H * z), Image.BICUBIC).filter(ImageFilter.GaussianBlur(z)).point(lambda c: 255 if c > 127 else 0); ImageDraw.Draw(i).polygon([(x * z, y * z) for x, y in sag], fill=255)
    i = np.array(i.resize((W, H), Image.LANCZOS)); beyond = ~(np.array(m) > 0) & (np.cumsum(a[::-1], 0)[::-1] > 0); i[beyond] = 0 # never past the outside of the hat
    i = np.array(Image.fromarray(i).filter(ImageFilter.GaussianBlur(5)).point(lambda c: max(0, min(255, (c - 127) * 5 + 127)))) # round corners, without spurs
    y = np.arange(H)[:, None] / H; soft = np.array(Image.fromarray(i).filter(ImageFilter.GaussianBlur(9))) / 255; v = np.clip((.36 + .12 * np.clip((y - .5) * 2, 0, 1)) * (.7 + .3 * soft), 0, 1) * 255; v = np.broadcast_to(v, i.shape).astype(np.uint8); return Image.fromarray(np.dstack([v, v, v, i]))


def pieces():
    small, wear = {}, {}
    for s in WIDE:
        im = load(f'pieces_{s}')
        for i, slot in enumerate(('hat', 'wings', 'tail', 'body', 'hands', 'legs', 'feet')):
            p = trim(cut(im, 4, 2, i)); small[f'pc_{s}_{slot}'] = fit(p, 144, 144, 7)
            if slot == 'hat':
                k = p.width / 342; m = Image.new('L', (p.width * 3, p.height * 3), 255); ImageDraw.Draw(m).polygon([(x * k * 3, y * k * 3) for x, y in INSIDE[s]], fill=0); a = np.array(p); a[..., 3] = (a[..., 3] * (np.array(m.resize(p.size, Image.LANCZOS)) / 255)).astype(np.uint8); p = Image.fromarray(a)
            if slot == 'hat': wear[f'on_{s}_hat'] = size(p, WIDE[s], p.height * WIDE[s] / p.width); q = lining(p, s); wear[f'in_{s}_hat'] = size(q, WIDE[s], q.height * WIDE[s] / q.width) # taller than the hat: the sag
            if slot in JOINT: p, wear[f'on_{s}_{slot}'] = joined(s, slot, cut(im, 4, 2, i)); small[f'pc_{s}_{slot}'] = fit(p, 144, 144, 7)
    pack('pieces', small, 1168); pack('wear', wear, 1200)


# ---- second round: small things, effects, mini-game parts, emotions and interface frames (Design/prototype-art-v0.5)
def cells(name, c, r): im = load(name); return [cut(im, c, r, i) for i in range(c * r)]


def clean(im, cut_at=110): # drops the grey haze that was left around a few pictures
    a = np.array(im); a[..., 3] = np.clip((a[..., 3].astype(float) - cut_at) * 255 / (255 - cut_at), 0, 255).astype(np.uint8); return Image.fromarray(a)


def longest(im, n): im = trim(im); k = n / max(im.size); return size(im, im.width * k, im.height * k)


BED_LIP = [(0, 260), (20, 243), (55, 235), (90, 250), (112, 272), (135, 310), (180, 340), (250, 367), (330, 381), (405, 386), (480, 381), (560, 367), (630, 340), (675, 310), (700, 272), (720, 250), (755, 235), (790, 243), (810, 260), (810, 556), (0, 556)]


def extras():
    it = {}
    # the bed: whole, and the front rim on its own so that a pet can lie inside
    for n, im in zip(('bed', 'bed_fire'), cells('bed_nest', 1, 2)):
        b = im.crop((222, 36, 1032, 591)); m = Image.new('L', (2430, 1665)); ImageDraw.Draw(m).polygon([(x * 3, y * 3) for x, y in BED_LIP], fill=255); a = np.array(b); a[..., 3] = (a[..., 3] * (np.array(m.resize(b.size, Image.LANCZOS)) / 255)).astype(np.uint8)
        if n == 'bed': it['bed_back'] = size(b, 800, 548)
        it[n + '_front'] = size(Image.fromarray(a), 800, 548)
    for n, im in zip(('cotton', 'picked', 'feather', 'stone', 'wood', 'petal'), cells('ground_1', 3, 2)): it['gr_' + n] = fit(im, 240, 240, 6, True)
    for n, im in zip(('spark', 'star', 'heart', 'z', 'flame', 'leaf', 'petal', 'drop', 'splash', 'dust', 'mist', 'confetti'), cells('fx_1', 4, 3)): it['fx_' + n] = longest(im, 300 if n == 'mist' else 128)
    for n, im in zip(('star_on', 'star_off', 'ring', 'gem_0', 'gem_1', 'gem_2', 'gem_3', 'gem_4', 'gem_5'), cells('mini_1', 3, 3)): it['mi_' + n] = longest(im, 240)
    for n, im in zip(('hole_0', 'hole_1', 'hole_2', 'lane', 'catch', 'gauge', 'heat', 'pointer', 'knob'), cells('props_3', 3, 3)): it['mi_' + n] = longest(clean(im) if n.startswith('hole') else im, 90 if n.startswith('hole') else 376 if n in ('lane', 'gauge') else 200)
    f = cells('fire_1', 4, 1); b = [solid(i) for i in f]; x0, y0, x1, y1 = min(q[0] for q in b), min(q[1] for q in b), max(q[2] for q in b), max(q[3] for q in b)
    for i, im in enumerate(f): it[f'mi_fire_{i}'] = size(im.crop((x0, y0, x1, y1)), (x1 - x0) * .8, (y1 - y0) * .8)
    for n, im in zip(('smile', 'grin', 'laugh', 'joy', 'loving', 'eyes', 'wow', 'wave', 'thumb', 'clap', 'hands', 'heart'), cells('emotes_1', 4, 3)): it['em_' + n] = fit(im, 128, 128, 3)
    for n, im in zip(('sparkles', 'star', 'party', 'blossom', 'berry', 'carrot', 'music'), cells('emotes_2', 4, 2)): it['em_' + n] = fit(im, 128, 128, 3)
    kit = cells('icons_3', 3, 2); b = trim(kit[4]); it['ui_bubble'] = b.crop((0, 0, 200, 141)); it['ui_bubble'].paste(b.crop((b.width - 100, 0, b.width, 141)), (100, 0)); it['ui_tail'] = b.crop((214, 130, 248, b.height)); it['fx_stage'] = longest(kit[5], 300)
    pack('extra', it, 1640)
    # frames used by the style sheet are files of their own
    kit = cells('ui_kit', 3, 2)
    for n, im, w in (('green', kit[0], 160), ('gold', kit[1], 220), ('slot', kit[2], 300), ('ring', kit[5], 200), ('bar', kit[4], 300)): longest(im, w).save(OUT / f'ui_{n}.webp', quality=88, method=6)
    it['ui_bubble'].save(OUT / 'ui_bubble.webp', quality=90, method=6); it['ui_tail'].save(OUT / 'ui_tail.webp', quality=90, method=6)
    load('sew_cloth').convert('RGB').resize((768, 256), Image.LANCZOS).save(OUT / 'cloth.webp', quality=80, method=6)
    for s in ('sew', 'cook', 'wood'): load(f'scene_{s}').convert('RGB').resize((1200, 800), Image.LANCZOS).save(OUT / f'scene_{s}.webp', quality=80, method=6)
    load('home_backdrop').convert('RGB').resize((1200, 800), Image.LANCZOS).save(OUT / 'home.webp', quality=80, method=6)


def scenes():
    for s in ('meadow', 'forest', 'river', 'cave', 'hill'): load(f'scene_{s}').convert('RGB').resize((1200, 800), Image.LANCZOS).save(OUT / f'scene_{s}.webp', quality=80, method=6)
    load('world_map').convert('RGB').crop((0, 51, 1536, 972)).resize((1400, 840), Image.LANCZOS).save(OUT / 'map.webp', quality=80, method=6)
    load('farm_ground').convert('RGB').resize((1500, 793), Image.LANCZOS).save(OUT / 'farm.webp', quality=82, method=6)
    for s in ('wall', 'floor'): load(f'room_{s}').convert('RGB').resize((640, 640), Image.LANCZOS).save(OUT / f'room_{s}.webp', quality=82, method=6)


# ---- walking maps, fairies and their trails (Design/prototype-art-v0.6 and v0.7)
def explore():
    for s in ('meadow', 'forest', 'river', 'cave', 'hill'): load(f'map_{s}').convert('RGB').save(OUT / f'map_{s}.webp', quality=82, method=6)
    sheet = Image.new('RGBA', (780, 1300))
    for r, n in enumerate(('flower', 'mermaid', 'miner', 'moth', 'mushroom')):
        f = cells(f'fairy_{n}', 2, 2)[:3]; b = [solid(i) for i in f]; x0, y0, x1, y1 = min(q[0] for q in b), min(q[1] for q in b), max(q[2] for q in b), max(q[3] for q in b); k = min(256 / (x1 - x0), 240 / (y1 - y0))
        for c, im in enumerate(f): p = size(im.crop((x0, y0, x1, y1)), (x1 - x0) * k, (y1 - y0) * k); sheet.paste(p, (c * 260 + (260 - p.width) // 2, r * 260 + (260 - p.height) // 2))
    sheet.save(OUT / 'fairies.webp', quality=90, method=6)
    fx = Image.new('RGBA', (384, 64))
    for i, im in enumerate(cells('fairy_fx', 3, 2)): fx.paste(fit(im, 64, 64, 2), (i * 64, 0))
    fx.save(OUT / 'fairy_fx.webp', quality=90, method=6)


# ---- the guide's hand: lifted, pressing. The pressing fingertip is at (110, 90) of its 512 px cell, so at (10, 75) after this cut.
def hand():
    o = Image.new('RGBA', (600, 280))
    for i, im in enumerate(cells('guide_hand', 2, 1)): o.paste(im.crop((100, 15, 400, 295)), (i * 300, 0))
    o.save(OUT / 'guide_hand.webp', quality=90, method=6)


# ---- rare finds, the mischief-makers of the mini-games and furniture made with two or three stars (Design/prototype-art-v0.16 and v0.17)
def rare():
    it = {}
    for s, names in (('rare_1', ('nectar', 'glowcap', 'opal', '', 'stardust')), ('rare_2', ('', 'amber', 'blackpearl', 'heartgem', 'moonpiece'))):
        for n, im in zip(names, cells(s, 3, 2)):
            if n: it['ic_' + n] = fit(im, 192, 192, 7)
    for n, im in zip(('rainbow', 'starstone'), cells('rare_fix_1', 2, 1)): it['ic_' + n] = fit(im, 192, 192, 7)
    f = cells('traps_2', 4, 2)
    for n, fr in (('bee', f[0:2]), ('spiky', f[2:4]), ('urchin', f[4:6]), ('spider', f[6:7]), ('redbud', f[7:8])): # one box for both frames, so the body does not jump
        b = [solid(i) for i in fr]; q = (min(i[0] for i in b), min(i[1] for i in b), max(i[2] for i in b), max(i[3] for i in b)); k = 240 / max(q[2] - q[0], q[3] - q[1])
        for i, im in enumerate(fr): it[f'tr_{n}_{i}'] = size(im.crop(q), (q[2] - q[0]) * k, (q[3] - q[1]) * k)
    pack('rare', it, 1168, 86)


# sheets of furniture made with two (left column) and three stars (right). One name: its front, then its back if it has one. Two names: a row each.
CRAFT = ('stool', 'shelf', 'sofa', 'bed', 'hearth', 'carrotc', 'mailbox', 'cushion_table', 'rug_mat', 'picture_window', 'garland_clock', 'planter_tank', 'lotusl')


def crafted():
    """Painted over a copy of the plain piece whose longer side was `long` px and which stood on y = 700, centred in a 768 px cell (tools/craft_templates.py), so the same scale puts them in the same place."""
    it = {}; at = META['furn']
    def add(p, view, two, long):
        x, y, w, h = at[p + '_' + view]; u = max(w, h) / long; back = 'b' if view == 'r1' else ''
        for s, im in zip((2, 3), two): a, b, c, d = solid(im); k = f'{p}_s{s}{back}'; it['f_' + k] = size(im.crop((a, b, c, d)), (c - a) * u * 2.6, (d - b) * u * 2.6); at[k] = [round(x + w / 2 + (a - 384) * u, 1), round(y + h + (b - 700) * u, 1), round((c - a) * u, 1), round((d - b) * u, 1)]
    add('pot', 'r0', cells('premium_plant', 2, 1), 640); add('lampf', 'r0', cells('premium_sample', 2, 2)[2:], 640)
    for name in CRAFT:
        if not (RAW / f'craft_{name}.png').exists(): continue
        rows = craft_rows(name, at); im = cells('craft_' + name, 2, len(rows))
        for i, (p, view) in enumerate(rows): add(p, view, im[i * 2:i * 2 + 2], 560)
    pack('crafted', it, 1700, 88)


def craft_rows(name, at): ids = name.split('_'); return [(p, v) for p in ids for v in ('r0', 'r1') if f'{p}_{v}' in at]


# the garden: one, two and three stars side by side, a row for each view. How wide the plain piece is drawn, and how far below its corner cell it touches the ground.
GARDEN = {'garden_bench': [('bench', 'r0'), ('bench', 'r1')], 'garden_swing': [('swing', 'r0'), ('swing', 'r1')], 'garden_fence_stones': [('fence', 'r0'), ('stones', 'r0')], 'garden_campfire_birdhouse': [('campfire', 'r0'), ('birdhouse', 'r0')], 'garden_arch_fountain': [('arch', 'r0'), ('fountain', 'r0')]}
STANDS = {'bench': (112, 58), 'swing': (116, 58), 'fence': (101, 57), 'stones': (97, 55), 'campfire': (64, 37), 'birdhouse': (58, 31), 'arch': (104, 55), 'fountain': (150, 78)}


def lean(q, k):
    """Slide each column down by k px per px, posts staying upright: the rails were painted flatter than the grid, so a row of fences made steps."""
    return q.transform(q.size, Image.Transform.AFFINE, (1, 0, 0, -k, 1, k * q.width / 2), Image.Resampling.BICUBIC)


def garden():
    it = {}; at = META['furn']
    for name, rows in GARDEN.items():
        if not (RAW / f'{name}.png').exists(): continue
        im = cells(name, 3, 2)
        for i, (p, view) in enumerate(rows):
            if p == 'fence': im[i * 3:i * 3 + 3] = [lean(q, .15) for q in im[i * 3:i * 3 + 3]]
            box = [solid(q) for q in im[i * 3:i * 3 + 3]]; wide, foot = STANDS[p]; u = wide / (box[0][2] - box[0][0]); mid = 0 if p in ('campfire', 'birdhouse', 'fountain') else 20; mid = -mid if view == 'r1' else mid
            for s, (q, b) in enumerate(zip(im[i * 3:i * 3 + 3], box), 1): # one scale for all three, so better work may be a little larger
                w, h = (b[2] - b[0]) * u, (b[3] - b[1]) * u; k = f'{p}_{view}' if s == 1 else f"{p}_s{s}{'b' if view == 'r1' else ''}"; it['f_' + k] = size(q.crop(b), w * 2.6, h * 2.6); at[k] = [round(mid - w / 2, 1), round(foot - h, 1), round(w, 1), round(h, 1)]
    if it: pack('garden', it, 1700, 88)


# designs that take several skills, laid out like the garden, and the skill icons the game had no picture for. wide, foot, middle
ARTS = {'skill_shelf': [('shelfc', 'r0'), ('shelfc', 'r1')], 'skill_screen': [('screen', 'r0'), ('screen', 'r1')], 'skill_vase_icons': [('vase', 'r0')]}
LEANS = {'shelfc': .12, 'screen': .25} # painted flatter than the grid, like the fence
ART_STANDS = {'shelfc': (106, 56, 22), 'screen': (114, 54, 20), 'vase': (46, 28, 0)}


def skills():
    it = {}; at = META['furn']
    for name, rows in ARTS.items():
        im = cells(name, 3, 2)
        for i, (p, view) in enumerate(rows):
            row = [ImageOps.expand(q, 80) for q in im[i * 3:i * 3 + 3]]
            if p == 'screen' and view == 'r1': row = [ImageOps.mirror(q) for q in row] # both views were painted leaning the same way; the back runs up to the right
            if p in LEANS: row = [lean(q, -LEANS[p] if view == 'r1' else LEANS[p]) for q in row]
            box = [solid(q) for q in row]; wide, foot, mid = ART_STANDS[p]; u = wide / (box[0][2] - box[0][0]); mid = -mid if view == 'r1' else mid
            for s, (q, b) in enumerate(zip(row, box), 1):
                w, h = (b[2] - b[0]) * u, (b[3] - b[1]) * u; k = f'{p}_{view}' if s == 1 else f"{p}_s{s}{'b' if view == 'r1' else ''}"; it['f_' + k] = size(q.crop(b), w * 2.6, h * 2.6); at[k] = [round(mid - w / 2, 1), round(foot - h, 1), round(w, 1), round(h, 1)]
        if name == 'skill_vase_icons':
            for n, q in zip(('carve', 'paint', 'clay'), im[3:]): it['ic_k_' + n] = fit(q, 192, 192, 7)
    pack('skills', it, 1400, 88)


# where the pets sleep: a row for each, one to three stars. LIP is the upper edge of the front rim, left to right, on a 512 px cell; what lies below it goes over the pet.
BEDS = {'petbed_mandro_purr': ['nestm', 'nestp'], 'petbed_loto': ['nestl']}
LIP = {
    'nestm': [(30, 262), (75, 262), (92, 270), (110, 286), (145, 304), (200, 319), (256, 323), (312, 319), (367, 304), (402, 286), (420, 270), (437, 262), (482, 262)],
    'nestp': [(30, 232), (80, 232), (97, 242), (112, 262), (140, 284), (190, 303), (256, 310), (322, 303), (372, 284), (400, 262), (415, 242), (432, 232), (482, 232)],
    'nestl': [(30, 268), (90, 268), (98, 288), (120, 302), (165, 314), (210, 319), (256, 320), (302, 319), (347, 314), (392, 302), (414, 288), (422, 268), (482, 268)],
}


def nests():
    it = {}; at = META['furn']
    for name, ids in BEDS.items():
        im = cells(name, 3, 2)
        for i, p in enumerate(ids):
            row = im[i * 3:i * 3 + 3]; box = [solid(q) for q in row]; u = 112 / (box[0][2] - box[0][0])
            for s, (q, b) in enumerate(zip(row, box), 1):
                w, h = (b[2] - b[0]) * u, (b[3] - b[1]) * u; k = f'{p}_r0' if s == 1 else f'{p}_s{s}'; at[k] = [round(-w / 2, 1), round(70 - h, 1), round(w, 1), round(h, 1)]
                m = Image.new('L', (2048, 2048)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in LIP[p] + [(512, 512), (0, 512)]], fill=255); a = np.array(q); a[..., 3] = (a[..., 3] * (np.array(m.resize(q.size, Image.LANCZOS)) / 255)).astype(np.uint8)
                it['f_' + k] = size(q.crop(b), w * 2.6, h * 2.6); it[f'f_{k}_rim'] = size(Image.fromarray(a).crop(b), w * 2.6, h * 2.6)
    pack('nests', it, 1400, 88)


def sky(): # the little sky god by the clock: open, smile, blink / asleep, sun, moon. All faces keep one scale and place, so nothing jumps when it blinks. sky_god_<event>.png adds a dress for an event
    it = {}
    for f in sorted(RAW.glob('sky_god*.png')):
        if f.stem.endswith('_v2'): continue
        tag = f.stem[len('sky_god'):].strip('_'); im = cells(f.stem, 3, 2); b = [solid(q) for q in im[:4]]; x0, y0, x1, y1 = min(q[0] for q in b), min(q[1] for q in b), max(q[2] for q in b), max(q[3] for q in b); k = 192 / max(x1 - x0, y1 - y0)
        for n, q in zip(('open', 'smile', 'blink', 'sleep'), im): it['sky_' + (tag + '_' if tag else '') + n] = size(q.crop((x0, y0, x1, y1)), (x1 - x0) * k, (y1 - y0) * k)
        if not tag: it['sky_sun'], it['sky_moon'] = (fit(q, 96, 96, 2) for q in im[4:6])
    if it: pack('sky', it, 1000, 90)


# ---- the pouting face, and the little butterfly round three-star flowers: wings open, wings half closed, cut alike so the body stays put (Design/prototype-art-v0.25)
def small():
    face, wide, half = cells('small_faces_butterfly', 3, 2)[:3]; x0, y0, x1, y1 = solid(wide); k = 96 / (x1 - x0)
    pack('small', {'em_sulk': fit(face, 128, 128, 3), **{f'fly_{i}': size(im.crop((x0, y0, x1, y1)), 96, (y1 - y0) * k) for i, im in enumerate((wide, half))}}, 400, 88)


# ---- the benches of the workshop: front view only, mirrored for the other wall. All six keep one scale and one floor line (Design/prototype-art-v0.26)
def benches():
    it = {}; at = META['furn']; im = cells('workshop_benches', 3, 2); u = 114 / max(b[2] - b[0] for b in map(solid, im))
    for k, q in zip(('wood', 'carve', 'paint', 'clay', 'sew', 'cook'), im):
        b = solid(q); w, h = (b[2] - b[0]) * u, (b[3] - b[1]) * u; it['f_bench_' + k] = size(q.crop(b), w * 2.6, h * 2.6); at[f'bench_{k}_at'] = [round(20 - w / 2, 1), round(57 - h, 1), round(w, 1), round(h, 1)]
    pack('benches', it, 1000, 88)


# ---- the potter's corner: a block of clay the game squeezes row by row, the empty wheel, and the knife with its point at the left edge (Design/prototype-art-v0.27)
def clay():
    load('scene_clay').convert('RGB').resize((1200, 800), Image.LANCZOS).save(OUT / 'scene_clay.webp', quality=80, method=6)
    pack('clay', {n: trim(q) for n, q in zip(('p_clay', 'p_wheel', 'p_carver'), cells('clay_props', 3, 1))}, 1300, 88)


# ---- the carver's and the painter's corners, their tools, and the framed sheet the picture is painted on (Design/prototype-art-v0.28)
def handwork():
    for s in ('carve', 'paint'): load(f'scene_{s}').convert('RGB').resize((1200, 800), Image.LANCZOS).save(OUT / f'scene_{s}.webp', quality=80, method=6)
    pack('handwork', {n: trim(q) for n, q in zip(('p_chisel', 'p_mallet', 'p_brush', 'p_pot', 'p_easel'), cells('carve_paint_props', 3, 2))}, 1300, 88)


# ---- tools and tableware of woodwork, sewing, cooking and carving. Cut at fixed places, because the game draws on, in and under them (Design/prototype-art-v0.35)
def crafts():
    t, d = cells('craft_tools', 3, 2), cells('craft_dishes', 2, 2); b, g = cells('craft_tables', 1, 2)
    pack('crafts', {'p_saw': t[0].crop((34, 152, 472, 304)), 'p_hoop': t[1].crop((36, 8, 476, 492)), 'p_spoon': trim(t[2]), 'ic_salt': longest(t[3], 200), 'ic_herb': longest(t[4], 200), 'ic_milk': longest(t[5], 200),
                    'p_cook_pot': d[0].crop((6, 42, 506, 494)), 'p_bowl': d[1].crop((6, 42, 506, 494)), 'p_dish': longest(d[2], 220), 'p_slab': trim(d[3]), 'p_board': b.crop((226, 19, 1310, 494)), 'p_grill': trim(g)}, 1536, 86)


# ---- the table without its little vase, for when something else stands on it: wood is taken from beside the vase, along the grain
TABLES = {'r0': [(196, 30, 66, 45), (199, 84, 42, 36), (190, 110, 68, 44)], 's2': [(197, 34, 72, 46), (192, 90, 44, 40), (192, 114, 70, 44)], 's3': [(206, 34, 76, 46), (190, 108, 62, 58), (200, 128, 74, 46)]} # where the vase is
def bare():
    it = {}
    for k, holes in TABLES.items():
        s, x, y, w, h = ATLAS['f_table_' + k]; im = np.array(Image.open(OUT / f'{s}.webp').convert('RGBA').crop((x, y, x + w, y + h))).astype(float)
        rim_y = (im[..., 3] > 128).argmax(0); (ml, cl), (mr, cr) = (np.polyfit(q, rim_y[q], 1) for q in (np.arange(25, 95), np.arange(w - 95, w - 25))); bx = (cr - cl) / (ml - mr); L, B, R = (3, 3 * ml + cl), (bx, bx * ml + cl), (w - 3, (w - 3) * mr + cr) # the two far edges
        yy, xx = np.mgrid[0:h, 0:w].astype(float); U = np.array(B, float) - L; V = np.array(R, float) - B; det = U[0] * V[1] - U[1] * V[0]
        A = ((xx - L[0]) * V[1] - (yy - L[1]) * V[0]) / det; C = (U[0] * (yy - L[1]) - U[1] * (xx - L[0])) / det
        hole = np.zeros((h, w), bool)
        for cx, cy, rx, ry in holes: hole |= ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1
        hole |= (yy < 60) & ((C < 0) | (A > 1))
        def get(a, c):
            px = L[0] + a * U[0] + c * V[0]; py = L[1] + a * U[1] + c * V[1]; x0 = np.clip(np.floor(px).astype(int), 0, w - 2); y0 = np.clip(np.floor(py).astype(int), 0, h - 2); fx = np.clip(px - x0, 0, 1)[:, None]; fy = np.clip(py - y0, 0, 1)[:, None]
            return (im[y0, x0] * (1 - fx) + im[y0, x0 + 1] * fx) * (1 - fy) + (im[y0 + 1, x0] * (1 - fx) + im[y0 + 1, x0 + 1] * fx) * fy
        out = im.copy(); ys, xs = np.nonzero(hole); a, c = A[ys, xs], C[ys, xs]
        def edge(line, other, lo): # where the hole starts, for every line of the wood
            b = np.round(line * 100).astype(int); d = {}
            for q, o in zip(b, other): d[q] = (min if lo else max)(d.get(q, 9 if lo else -9), o)
            return np.array([d[q] for q in b])
        a0 = edge(c, a, True) - 0.02; a1 = edge(c, a, False) + 0.02; c1 = edge(a, c, False) + 0.02; rim = (a > 0.8) & (1 - a < c); back = lambda d, n: n - np.abs(d % (2 * n) - n)
        one = get(np.where(rim, a, a0 - back(a - a0, np.clip(a0 - 0.2, 0.05, 0.22))), np.where(rim, c1 + back(c1 - c, 0.22), c)); two = get(a1 + back(a1 - a, 0.12), c); t = np.where(rim | (a1 > 0.76), 0, np.clip((a - a0) / (a1 - a0), 0, 1))[:, None]; out[ys, xs] = one * (1 - t) + two * t
        tip = (np.abs(xx - bx) < 16) & (yy < B[1] + 5 + 0.012 * (xx - bx) ** 2); out[..., 3] = np.where(tip, 0, out[..., 3]) # the far corner is rounded
        it['f_table_' + k + '_bare'] = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    pack('bare', it, 1200, 88)


# ---- glazed pottery: uncut bodies for each star, and what goes with the teapot (Design/prototype-art-v0.29). Nearly white: the game adds the glaze
def pottery():
    a, b = cells('pottery_parts', 3, 2), cells('pottery_fine', 3, 2); half = lambda im, x0, x1: im.crop((x0, 0, x1, im.height))
    it = {f'w_{n}_{s}': trim(q) for s, row in ((1, a[:3]), (2, b[:3]), (3, b[3:])) for n, q in zip(('vased', 'jar', 'teaset'), row)}
    it |= {'w_lid': trim(a[3]), 'w_spout': trim(half(a[4], 0, 256)), 'w_handle': trim(half(a[4], 256, 512)), 'w_tray': trim(a[5])}
    pack('pottery', {k: size(q, q.width * 0.6, q.height * 0.6) for k, q in it.items()}, 1100, 88)


# ---- the God of Art, four faces cut alike so it does not jump, and its altar: a base of 2 x 2 floor tiles (Design/prototype-art-v0.30)
def god():
    im = cells('god_art', 4, 1); b = [solid(q) for q in im]; x0, y0, x1, y1 = (f(q[i] for q in b) for i, f in enumerate((min, min, max, max))); k = 360 / (x1 - x0)
    it = {'god_' + n: size(q.crop((x0, y0, x1, y1)), 360, (y1 - y0) * k) for n, q in zip(('open', 'blink', 'happy', 'bless'), im)}
    a = load('altar_art'); b = solid(a); w, h = (b[2] - b[0]) * 0.2, (b[3] - b[1]) * 0.2; it['f_altar_r0'] = size(a.crop(b), w * 2.6, h * 2.6); META['furn']['altar_r0'] = [round(-w / 2, 1), round(80 - h, 1), round(w, 1), round(h, 1)]
    pack('god', it, 1100, 88)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    parts = [icons, critters, pets, furniture, crops, props, pieces, extras, scenes, explore, hand, rare, crafted, garden, skills, nests, sky, small, benches, clay, handwork, crafts, bare, pottery, god]
    if sys.argv[1:]: old = json.loads((APP / 'src/data/atlas.json').read_text()); ATLAS.update(old['at']); META.update(old['meta']); parts = [f for f in parts if f.__name__ in sys.argv[1:]]
    for f in parts: f()
    (APP / 'src/data/atlas.json').write_text(json.dumps({'at': ATLAS, 'meta': META}, separators=(',', ':')) + '\n')
