"""Builds the player's figure below the head from ChatGPT's outfit sheets: one standing pose and four running ones.

Run: python3 tools/build_outfits.py   (needs Pillow, numpy, scipy and scikit-image). The head comes from tools/build_head.py, the chin from tools/build_char.py.
Reads Design and Raw-Assets, never writes there. Writes public/art/v4/fig_*.webp, pieces_boy.webp, pieces_girl.webp and src/data/fig.json.

A sheet is `_Inbox/set_<boy|girl>_<set>.png` (the highest `_vN` wins): 1536x1024, six cells of 512, painted on the approved figure
`base_pose_5_master.png`. Top, gloves, trousers and shoes are found from fixed points on that figure and parted at the painted lines.
Below everything lies the bare figure, so a gap between two pieces of different outfits shows skin and never a hole.
"""
import json, re
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from skimage.color import rgb2lab
from skimage.filters import sobel
from skimage.segmentation import watershed

APP = Path(__file__).resolve().parents[1]; ROOT = APP.parents[1]; OUT = APP / 'public/art/v4'; RAW = ROOT / 'Raw-Assets/_Inbox'
MASTER = ROOT / 'Design/prototype-art-v0.36/reference/base_pose_5_master.png'
SETS = ['fox', 'slime', 'garden', 'post', 'lotus', 'potchomp', 'tapillow', 'pangem', 'axorain']; PARTS = ['body', 'hands', 'legs', 'feet']; POSES = 5
W, H, TOP = 384, 512, 176; BIG, SMALL, MASK = (384, 336), (216, 189), (144, 126)
SCALE, NECK_X, NECK_Y = 268 / 330, [268.5, 256, 255.5, 255.5, 256], [204, 204, 201, 204, 201] # of a cell, its neck there, and the height the neck gets on the figure
OLD = [0, 4, 6, 4, 6] # the pose of tools/build_char.py whose head and chin shadow each pose uses
# points that are surely top (and arm), glove, trousers, shoe in each pose, for every outfit painted on the master
SEEDS = [{1: [(260, 220), (212, 175), (192, 230), (325, 180), (343, 235), (262, 262), (305, 262), (290, 208), (290, 238)], 2: [(172, 272), (358, 270)], 3: [(230, 320), (295, 320), (220, 375), (292, 374)], 4: [(225, 412), (300, 410), (220, 392), (292, 391)]},
         {1: [(245, 200), (208, 165), (165, 185), (322, 207), (305, 180), (230, 242), (272, 203), (270, 230)], 2: [(156, 218), (336, 172), (350, 160), (345, 190)], 3: [(250, 270), (175, 290), (288, 343)], 4: [(143, 280), (295, 375), (118, 285), (325, 385)]},
         {1: [(245, 200), (200, 165), (155, 185), (325, 205), (310, 180), (235, 245), (269, 203), (264, 229)], 2: [(143, 210), (347, 172), (337, 160), (352, 188), (362, 165), (345, 195), (326, 166)], 3: [(235, 275), (260, 300), (210, 369)], 4: [(172, 275), (200, 387), (155, 285), (213, 408)]},
         {1: [(245, 160), (262, 170), (200, 245), (270, 270), (287, 190), (208, 170), (212, 215), (302, 178), (270, 242), (220, 268)], 2: [(174, 200), (265, 210), (275, 200), (255, 220)], 3: [(210, 300), (300, 300), (330, 345)], 4: [(153, 297), (340, 367), (135, 300), (365, 385)]},
         {1: [(248, 165), (258, 175), (240, 160), (272, 162), (266, 180), (200, 245), (275, 265), (297, 160), (216, 175), (235, 225), (307, 170), (276, 245), (215, 265)], 2: [(290, 205), (300, 190), (300, 215), (275, 215)], 3: [(200, 300), (300, 310), (292, 374)], 4: [(155, 298), (288, 388), (140, 315), (300, 405)]}]
ID = {'body': 1, 'hands': 2, 'legs': 3, 'feet': 4}
near = lambda m: nd.distance_transform_edt(~m) # how far each pixel is from the marked ones
blur = lambda m, s: nd.gaussian_filter(m.astype(float), s)


def cells(p):
    im = Image.open(p).convert('RGBA'); assert im.size == (1536, 1024), (p, im.size); out = []
    for i in range(POSES):
        a = np.array(im.crop((i % 3 * 512, i // 3 * 512, i % 3 * 512 + 512, i // 3 * 512 + 512))); on = a[..., 3] > 8; lab, n = nd.label(on); size = nd.sum(on, lab, range(n + 1)); a[(size < 400)[lab]] = 0; out.append(a)
    return out


def solid(a, ok=None):
    """Every pixel takes the colour of the nearest full one, so edges carry no background."""
    j = nd.distance_transform_edt(~(a[..., 3] > 200 if ok is None else ok), return_distances=False, return_indices=True); return a[..., :3][tuple(j)]


def patches(a):
    """The painted figure in small patches that end at lines and where the colour changes."""
    on = a[..., 3] > 8; rgb = solid(a); lab = nd.gaussian_filter(rgb2lab(rgb), (.8, .8, 0)); edge = np.sqrt(sum(sobel(lab[..., k]) ** 2 for k in range(3))) + np.clip(50 - lab[..., 0], 0, None) * .15
    mark, n = nd.label((edge < 4) & on); size = nd.sum(mark > 0, mark, range(n + 1)); mark[(size < 25)[mark]] = 0; return watershed(edge, mark, mask=on), lab[..., 0]


def seeded(a, i):
    """Labels spread from the seeds and meet at the painted lines. Right for the first outfit, whose pieces have one colour each."""
    on = a[..., 3] > 8; lab = nd.gaussian_filter(rgb2lab(solid(a)), (1, 1, 0)); edge = np.sqrt(sum(sobel(lab[..., k]) ** 2 for k in range(3))) + np.clip(45 - lab[..., 0], 0, None) * .02; mark = np.zeros(on.shape, int)
    for k, ps in SEEDS[i].items():
        for x, y in ps: mark[y - 4:y + 5, x - 4:x + 5] = k
    mark[~on] = 0; return tidy(watershed(edge, mark, mask=on), on)


def tidy(l, on):
    keep = np.zeros_like(l); disk = np.hypot(*np.mgrid[-4:5, -4:5]) <= 4
    for k in range(1, 5): keep[nd.binary_opening(l == k, disk)] = k
    l = keep[tuple(nd.distance_transform_edt(keep == 0, return_distances=False, return_indices=True))]
    return (np.argmax([blur(l == k, 1.6) for k in range(1, 5)], 0) + 1) * on # an even line instead of steps


def label(a, i, first, fixes=()):
    """Which piece each pixel belongs to: each patch goes where most of it lies on the first outfit, but for the patches named by hand in `outfit_cuts.json`. The line between two pieces goes with the upper one."""
    on = a[..., 3] > 8; reg, light = patches(a); n = reg.max() + 1; vote = np.stack([np.bincount(reg.ravel(), (first == k).ravel(), n) for k in range(1, 5)]); to = vote.argmax(0) + 1; fixes = [f for f in fixes if f[2] < 5]; green = nd.gaussian_filter(rgb2lab(solid(a))[..., 1], .8) < -1
    for x, y, k, *r in fixes:
        if not r: to[reg[y, x]] = k
    l = to[reg]; Y, X = np.mgrid[0:512, 0:512]
    for x, y, k, *r in fixes: # a button that touches a glove of its own colour: a disc
        if r: l[np.hypot(X - x, Y - y) < r[0]] = k
    l = tidy(l * on, on); leg = green & (l == 3) & (light > 20); leaf = leg.sum() > .5 * (l == 3).sum(); l[(l == 4) & (near(l == 3) < 12) & (green | leaf & (light < 62))] = 3 # green trousers keep their own line
    line = (light < 62) & (light < np.where(on, nd.uniform_filter(light, 13), 99) - 5)
    for k in (4, 1, 2): grab = (near(l == k) < 5) & line & on & np.isin(l, {4: [3], 1: [3, 4], 2: [1, 3, 4]}[k]) & ~((green | leaf) & (k == 4)); l[grab] = k
    return tidy(l, on)


def pieces(a, l, bare, i, fixes=()):
    """The four pieces of one pose. What another piece covers is filled in, as the outfit beside it may cover less."""
    on = a[..., 3] > 8; figure = nd.binary_erosion(bare[..., 3] > 128, iterations=2); rgb = solid(a).astype(float); out = {}
    Y, X = np.mgrid[0:512, 0:512]; long = np.any([np.zeros(on.shape, bool)] + [np.hypot(X - x, Y - y) < r[0] for x, y, k, *r in fixes if k == 6], 0) # a long glove hides this much of the arm: a disc named by hand, label 6
    sk = skin(a, bare, l, fixes) > .5; cloth = nd.binary_opening((l == 1) & ~sk & (rgb2lab(rgb / 255)[..., 0] > 50), iterations=2); far = near(sk) if sk.any() else np.full(on.shape, 99.) # a painted line goes with the nearer of arm and cloth
    flesh = nd.binary_closing((rgb2lab(solid(bare))[..., 1] > 11) & (bare[..., 3] > 128), iterations=3); limb = flesh[tuple(nd.distance_transform_edt(bare[..., 3] <= 128, return_distances=False, return_indices=True))] & (l == 1) & (far < 11) & (far < near(cloth)) # the arm, and not the top beside the glove
    fade = np.where(limb & (i < 3), np.clip((near(l == 2) - 2) / 6, 0, 1), 1) # towards the glove the arm becomes the bare one, as a shorter glove shows its end
    for n, k in ID.items():
        m = l == k; full = m & (a[..., 3] > 200); inner = nd.binary_erosion(full, iterations=4) if n != 'feet' else full
        deep = {'legs': (l == 1) & (near(m) < 40) & figure | (l == 4) & (near(m) < 12), 'body': (l == 2) & (near(m) < 30) & figure & (i > 2), # an arm in front of the chest; elsewhere the bare arm shows
                'hands': m & False, 'feet': m & False}[n] | nd.binary_dilation(m, iterations=3) & on & ((l < k) if n in ('legs', 'feet') else (l == 2) & ((i > 2) | (near(limb) > 5)) if n == 'body' else m)
        o = np.zeros_like(a); c = rgb.copy(); arm = (l == 2) & ((near(limb) < 18) | long) & (bare[..., 3] > 200) & (n == 'body') & (i < 3)
        if deep.any() and inner.any(): t = np.stack([nd.gaussian_filter(solid(a, inner)[..., j].astype(float), 2.5) for j in range(3)], 2); c[deep & ~m] = t[deep & ~m]
        c[arm & ~m] = bare[arm & ~m, :3]; deep = deep | arm
        if n == 'body': c = c * fade[..., None] + solid(bare) * (1 - fade[..., None])
        if n == 'legs': end = (l == 4) & (near(m) >= 9) & (near(m) < 12); c[end] *= .62 # the end of the trouser leg, seen above a lower shoe
        seam = np.clip(blur(m, .8) * 2, 0, 1) if n in ('body', 'hands', 'feet') else m.astype(float) # soft where it lies on another piece
        o[..., :3] = c; o[..., 3] = np.where(m, a[..., 3], np.where(deep, 255, a[..., 3] * seam * (near(m) < 1.5) * .5))
        if n == 'body': o[..., 3] = np.where(m, o[..., 3] * fade + bare[..., 3] * (1 - fade), o[..., 3])
        out[n] = o
    return out


def skin(a, bare, l, fixes=(), low=13):
    """Where bare skin shows, patch by patch, with its outline. A dye must not reach it. Cream cloth is paler and less red."""
    reg, light = patches(a); lab, was = rgb2lab(solid(a)), rgb2lab(solid(bare)); n = reg.max() + 1; on = a[..., 3] > 8; flesh = (was[..., 1] > 11) & (bare[..., 3] > 8); ok = np.zeros(n, bool)
    for k, at in enumerate(nd.find_objects(reg), 1):
        m = (reg[at] == k) & (light[at] > 50) if at else np.zeros(1, bool)
        if m.sum() > 60: L, A, B = np.median(lab[at][m], 0); legs = np.median(l[at][m]) > 2; ok[k] = L > 60 and (low if legs else 10.5) < A < (27 if legs else 36) and 8 < B < 37 and B > .7 * A and flesh[at][m].mean() > .45
    core = ok[reg] & on & (light > 55); Y, X = np.mgrid[0:512, 0:512]
    for x, y, k, *r in fixes: # an arm in one patch with a cream cuff: a disc named by hand, label 5
        if k == 5: core |= (np.hypot(X - x, Y - y) < r[0]) & (lab[..., 1] > 11.5) & (light > 55) & on & flesh
    return blur(core | (near(core) < 5) & on & (light < 62), .7)


def lay(a, i, size):
    """A cell of the sheet on the cell of the game."""
    im = Image.fromarray(a); q = im.convert('RGBa') if im.mode == 'RGBA' else im; k = size[0] / W; s = SCALE * k; x, y = 207 - NECK_X[i] * SCALE, NECK_Y[i] - 100 * SCALE - TOP
    q = shrink(q, s, x * k, y * k, size)
    return q.convert('RGBA') if im.mode == 'RGBA' else q


def shrink(q, s, x, y, size): # placed to a fraction of a pixel, so the same neck stands still in every pose
    box = (-x / s, -y / s, (size[0] - x) / s, (size[1] - y) / s); pad = 200; big = Image.new(q.mode, (q.width + pad * 2, q.height + pad * 2)); big.paste(q, (pad, pad)); return big.resize(size, Image.LANCZOS, box=tuple(v + pad for v in box))


def bled(im):
    """The colour of each edge runs on under what is clear, so that saving does not tint the seams."""
    a = np.array(im); a[..., :3] = np.where((a[..., 3] > 200)[..., None], a[..., :3], solid(a)); a[..., :3][near(a[..., 3] > 0) > 6] = 0; return Image.fromarray(a)


def latest(who, s):
    ps = [p for p in RAW.glob(f'set_{who}_{s}*.png') if re.fullmatch(rf'set_{who}_{s}(_v\d+)?', p.stem)]; return max(ps, key=lambda p: int((re.search(r'_v(\d+)$', p.stem) or [0, 1])[1]), default=None)


def icon(a, l, n):
    """One piece for the wardrobe, 144 square, without what is only there to be covered."""
    m = nd.binary_opening(l == ID[n], np.hypot(*np.mgrid[-7:8, -7:8]) <= 7); lab, c = nd.label(m); m &= (nd.sum(m, lab, range(c + 1)) > 600)[lab]; a = np.dstack([solid(a), np.where(m, a[..., 3], 0)]).astype(np.uint8); im = Image.fromarray(a); im = im.crop(im.getbbox())
    if n == 'hands': # closer together than on the figure
        mid = im.width // 2; l_, r = im.crop((0, 0, mid, im.height)), im.crop((mid, 0, im.width, im.height)); l_, r = l_.crop(l_.getbbox()), r.crop(r.getbbox()); im = Image.new('RGBA', (l_.width + r.width + 12, max(l_.height, r.height))); im.paste(l_, (0, im.height - l_.height)); im.paste(r, (l_.width + 12, im.height - r.height))
    k = min(130 / im.width, 126 / im.height); im = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA'); o = Image.new('RGBA', (144, 144)); o.paste(im, ((144 - im.width) // 2, (144 - im.height) // 2)); return o


def main():
    import build_char as old
    base = cells(MASTER); found = {('boy_' if w == 'boy' else '') + s: p for w in ('girl', 'boy') for s in SETS if (p := latest(w, s))}; assert found, 'no outfit sheets'
    sheets = {n: cells(p) for n, p in found.items()}; cuts = json.loads((APP / 'tools/outfit_cuts.json').read_text())
    zero = [seeded(a, i) for i, a in enumerate(cells(RAW / 'set_boy_fox_v2.png'))]; zero = [l[tuple(nd.distance_transform_edt(l == 0, return_distances=False, return_indices=True))] for l in zero]; labs = {n: [label(a, i, zero[i], cuts.get(n, [[]] * 5)[i]) for i, a in enumerate(c)] for n, c in sheets.items()}
    figs = {n: [pieces(a, l, b, i, cuts.get(n, [[]] * 5)[i]) for i, (a, l, b) in enumerate(zip(sheets[n], labs[n], base))] for n in sheets}; first = next(iter(labs)); rows = []
    figs['bare'] = []; room = [np.min([c[i][..., 3] for c in sheets.values()], 0) > 128 for i in range(POSES)] # where every outfit has something
    for i, b in enumerate(base): # the bare figure, parted where the first outfit is, and whole but a little slimmer to lie below
        on = b[..., 3] > 8; l = labs[first][i]; l = l[tuple(nd.distance_transform_edt(l == 0, return_distances=False, return_indices=True))] * on; p = {n: np.dstack([b[..., :3], np.where(l == k, b[..., 3], 0)]).astype(np.uint8) for n, k in ID.items()}
        slim = np.minimum(b[..., 3], 255 * np.clip(blur(nd.binary_erosion((b[..., 3] > 128) & room[i], iterations=2), .7), 0, 1)); mid = slice(round(NECK_X[i]) - 34, round(NECK_X[i]) + 34); slim[:165, mid] = b[:165, mid, 3]; p['under'] = np.dstack([b[..., :3], slim]).astype(np.uint8); figs['bare'].append(p)
    who = ['bare'] + list(sheets); masks = {}
    for n in sheets:
        for part, k in ID.items():
            ms = [skin(a, b, l, cuts.get(n, [[]] * 5)[i], 14 if n.removeprefix('boy_') in SETS[5:] else 13) * (l == k) * (part in ('body', 'legs')) for i, (a, l, b) in enumerate(zip(sheets[n], labs[n], base))]
            if (ms[0] > .5).sum() > 500: # seen on the standing figure
                rows.append(f'{n}_{part}'); masks[rows[-1]] = ms
    save = lambda im, n, q=88: bled(im).save(OUT / n, quality=q, method=6, exact=True)
    for n in who:
        ps = PARTS + ['under'] * (n == 'bare'); im = Image.new('RGBA', (SMALL[0] * POSES, SMALL[1] * len(ps)))
        for i in range(POSES):
            for j, p in enumerate(ps): im.paste(lay(figs[n][i][p], i, SMALL), (i * SMALL[0], j * SMALL[1]))
        save(im, f'fig_{n}.webp')
    im = Image.new('RGBA', (BIG[0] * 5, BIG[1] * len(who)))
    for r, n in enumerate(who):
        for j, p in enumerate(PARTS + ['under'] * (n == 'bare')): im.paste(lay(figs[n][0][p], 0, BIG), (j * BIG[0], r * BIG[1]))
    save(im, 'fig_big.webp')
    hd = old.sheet(old.BASE / 'head_girl.png'); im = Image.new('L', (MASK[0] * POSES, MASK[1] * (len(rows) + 1))) # row 0: the shadow of the chin; then the bare skin of each piece that shows some
    for i, q in enumerate(OLD):
        nx, ny = old.neck(q); o = Image.new('L', (W, H)); o.paste(old.moved(hd, q).getchannel('A'), (-2, 11)); s = np.array(o.filter(ImageFilter.GaussianBlur(3.2))) * np.clip((36 - np.abs(old.X - nx)) / 8, 0, 1) * (old.Y > ny - 24) * .72; im.paste(old.small(s.astype(np.uint8), MASK), (i * MASK[0], 0))
        for j, r in enumerate(rows): im.paste(lay((masks[r][i] * 255).clip(0, 255).astype(np.uint8), i, MASK), (i * MASK[0], (j + 1) * MASK[1]))
    w = Image.new('RGBA', im.size, (255, 255, 255, 0)); w.putalpha(im); w.save(OUT / 'fig_skin.webp', quality=72, method=6)
    for w, pre in (('boy', 'boy_'), ('girl', '')):
        mine = [n for n in sheets if n.startswith('boy_') == (w == 'boy')]
        if not mine: continue
        o = Image.new('RGBA', (144 * 4, 144 * len(SETS)))
        for n in mine:
            for j, p in enumerate(PARTS): o.paste(icon(sheets[n][0], labs[n][0], p), (j * 144, SETS.index(n.removeprefix('boy_')) * 144))
        o.save(OUT / f'pieces_{w}.webp', quality=88, method=6)
    (APP / 'src/data/fig.json').write_text(json.dumps({'who': who, 'skin': rows}) + '\n'); print(found, rows)


if __name__ == '__main__': main()
