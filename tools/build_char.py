"""Builds the player's figure below the head: the base body, five costumes in four pieces each, and the shadow of the chin.

Run: python3 tools/build_char.py   (needs Pillow and numpy, takes about 20 s). The head comes from tools/build_head.py.
Reads Design and Raw-Assets, never writes there. Writes public/art/v4/fig_*.webp and src/data/fig.json.

Every drawing uses the base figure's cell of 384x512, where one figure unit is 1.15 px and unit (0, 0) is at (12, 15).
The sheets leave out the rows above TOP, which only the head reaches. A new costume picture with the same name is picked up as it is.
"""
import json
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import build_naru as old

APP = Path(__file__).resolve().parents[1]; ROOT = APP.parents[1]; OUT = APP / 'public/art/v4'
BASE = ROOT / 'Design/prototype-art-v0.12/base'; NEW = ROOT / 'Design/prototype-art-v0.13'
W, H, TOP = 384, 512, 176; BIG, SMALL, MASK = (384, 336), (216, 189), (144, 126)
Y, X = np.mgrid[0:H, 0:W]; PARTS = ['body', 'hands', 'legs', 'feet']; SETS = old.SETS[1:]; UNDER = ['legs', 'feet', 'body', 'hands'] # drawn in this order
HEADS = json.loads((APP / 'src/data/naru.json').read_text())['heads']
cut = lambda im, f: np.array(im.crop((f % 4 * W, f // 4 * H, f % 4 * W + W, f // 4 * H + H)))
sheet = lambda p: Image.open(p).convert('RGBA')


def neck(f):
    x0, y0, _ = HEADS[0]; x, y, a = HEADS[f]; cx, cy = x0 * 2.3 + 24, y0 * 2.3 + 30; dx, dy = 420 - cx, 452 - cy; c, s = np.cos(a), np.sin(a)
    return ((cx + dx * c - dy * s) + (x - x0) * 2.3) / 2, ((cy + dx * s + dy * c) + (y - y0) * 2.3) / 2


def lay(im):
    """A 313x418 picture of the old sheets on the new cell."""
    o = Image.new(im.mode, (W, H)); k = Image.LANCZOS
    o.paste(im.convert('RGBa').resize((360, 481), k).convert('RGBA') if im.mode == 'RGBA' else im.resize((360, 481), k), (12, 15)); return np.array(o)


def spread(lab, want, n=60):
    """Every wanted pixel without a label takes the one of its nearest neighbour."""
    lab = lab.copy()
    for _ in range(n):
        left = want & (lab < 0)
        if not left.any(): break
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            q = np.roll(lab, d, ax); m = left & (lab < 0) & (q >= 0); lab[m] = q[m]
    return lab


def whole(lab, on):
    """Slivers and crumbs left along a seam go to the piece beside them."""
    keep = np.full_like(lab, -1)
    for i in range(4):
        core = ~old.grow(~(lab == i), 3)
        for p in old.comps(core, 60): m = np.zeros_like(on); m[p[:, 0], p[:, 1]] = True; keep[old.grow(m, 4) & (lab == i)] = i
    return spread(keep, on)


def push(t, ok, n):
    """Colours of the pixels marked ok, carried n pixels outward over the rest."""
    t, ok = t * ok[..., None], ok.astype(float)
    for _ in range(n):
        pad, w = np.pad(t, ((1, 1), (1, 1), (0, 0))), np.pad(ok, 1); c, m = 0, 0
        for y in (0, 1, 2):
            for x in (0, 1, 2): c = c + pad[y:y + H, x:x + W]; m = m + w[y:y + H, x:x + W]
        new = (ok == 0) & (m > 0); t[new] = c[new] / m[new][:, None]; ok[new] = 1
    return t


def split(new, parts, s, bare, arm, ny):
    """Cuts one dressed figure into its pieces. What lies under another piece comes from the old cut, so a short boot still shows cloth."""
    lab = np.full((H, W), -1); on = new[..., 3] > 0
    for i, n in enumerate(UNDER): lab[parts[n][..., 3] > 128] = i
    lab[~on] = -1; lab = whole(spread(lab, on), on); out = {}
    if s == 'post': # cream cloth under the golden hem is trousers
        q = new[..., :3].astype(int); teal = (lab == 2) & (q[..., 2] > q[..., 0] + 12) & (Y > ny + 60); has = teal.any(0); end = H - 1 - teal[::-1].argmax(0) + 10
        if has.any(): cols = np.arange(W); end = np.interp(cols, cols[has], end[has]).clip(ny + 94); near = (cols > cols[has].min() - 6) & (cols < cols[has].max() + 6); lab[(lab == 2) & (Y > end[None]) & near[None]] = 0
    if s == 'slime': # the red flames and what is above them are trousers, not boots
        r, g, b = np.moveaxis(new[..., :3].astype(int), 2, 0); foot = lab == 1; rest = foot & ~old.grow(foot & (r - g > 60) & (g < 135) & (b > g - 12), 3); lab[foot] = 0
        for p in sorted(old.comps(rest, 150), key=len)[-2:]: lab[p[:, 0], p[:, 1]] = 1
    q = new[..., :3].astype(int); r, g, b = np.moveaxis(q, 2, 0); pale = (r > 205) & (b > 140) & (r - b < 75) & on
    if s in ('garden', 'slime'): lab[(lab == 3) & old.grow((g > r - 6) if s == 'garden' else (r - g > 60) & (g < 112) & (b > 50), 1) & on] = 2
    lab[(lab == 3) & ~arm] = 2 # a wedge of skirt beside the far hand is not a glove
    if s == 'garden': # the pale cuff belongs to the boot, all of it
        c = pale & ((lab == 0) | (lab == 1)) & (Y > ny + 150)
        for p in old.comps(c, 12):
            m = np.zeros_like(on); m[p[:, 0], p[:, 1]] = True
            if (old.grow(m, 3) & (lab == 1)).sum() > 12: lab[old.grow(m, 1) & (lab == 0) & ~(g > r)] = 1
    if s in ('fox', 'post'): lab[(lab == 1) & pale & ~old.grow((lab == 1) & (r < 150), 2)] = 0 # sock and trouser leg are not the shoe
    if s == 'post': lab[(lab == 0) & (b > r + 12) & old.grow(lab == 2, 14)] = 2
    lab = whole(lab, on)
    for i, n in enumerate(UNDER):
        mine = lab == i; edge = old.grow(mine, 2) & (lab > i); o = np.zeros((H, W, 4), np.uint8); m = mine | edge
        if n == 'legs': # cloth goes on up under a longer skirt and down into a taller boot, as wide as the leg itself
            full = new[..., 3] > 200; hem = old.grow(lab == 2, 11) | old.grow(lab == 2, 30) & (r < 190) & (s == 'fox') | old.grow(lab == 1, 8 if s == 'garden' else 20) & old.grow({'garden': ~(g > r + 4), 'slime': pale, 'post': r - b > 72}.get(s, np.zeros_like(on)) & mine, 2); core = ~old.grow(~(mine & full), 3) & ~old.grow(lab == 2, 11); m = mine & ~hem | old.grow(mine, 2) & (lab == 1)
            lum = new[..., :3].sum(2); core &= lum > .86 * np.median(lum[core]) if s != 'slime' else on
            top = core & {'garden': g > r, 'post': r - b < 72, 'fox': r > 200}.get(s, on); foot = core & {'garden': g > r, 'post': r - b < 72, 'slime': (r - g > 60) & (g < 118)}.get(s, on)
            room = (bare & (Y > ny + 92) | mine) & ~m; low = old.grow(lab == 1, 12) & ~mine; rim = room & old.grow(~(bare | mine | (lab == 2)), 2) # the shade of the hem is thrown by the game, on whatever is worn below
            soft = lambda c: np.array(Image.fromarray(push(new[..., :3].astype(float), c, 60).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))).astype(float); up, down = soft(top), soft(foot)
            tone = np.where((low & (down.sum(2) > 200))[..., None], down, up); tone[rim] *= .74; o[room, :3] = tone[room].clip(0, 255); o[room, 3] = 255; o[tone.sum(2) == 0] = 0
        elif n == 'body': deep = (lab > i) & ~edge & (parts[n][..., 3] > 0) & old.grow(mine, 14); o[deep] = parts[n][deep]
        o[m] = new[m]; out[n] = o
    return out, lab


# The edge of the shorts around the front leg in each running pose, read by eye, from the neck. The light on the thigh is as pale as the cloth.
EDGE = {4: [(-42, 157), (-46, 149), (-42, 138), (-32, 128), (-20, 121), (-8, 120), (4, 124), (12, 133)], 5: [(-58, 150), (-60, 140), (-52, 127), (-40, 118), (-26, 114), (-12, 116), (-3, 123), (4, 132)],
        6: [(-46, 152), (-52, 143), (-48, 131), (-38, 122), (-26, 117), (-14, 116), (-3, 119), (4, 128), (8, 138)], 7: [(-12, 151), (-30, 148), (-38, 143), (-38, 133), (-32, 120), (-20, 109), (-4, 103), (10, 106), (20, 111)],
        8: [(-44, 156), (-53, 147), (-50, 134), (-40, 121), (-26, 114), (-14, 112), (-4, 115), (6, 124), (10, 131)], 9: [(-36, 153), (-43, 145), (-41, 134), (-33, 123), (-20, 116), (-6, 113), (8, 115), (16, 122), (20, 131)],
        10: [(-60, 126), (-52, 114), (-40, 106), (-24, 102), (-10, 105), (0, 113), (5, 124), (6, 135)], 11: [(-4, 147), (-22, 143), (-30, 137), (-28, 124), (-20, 111), (-8, 101), (6, 98), (18, 101), (28, 106)]}


def thigh(f):
    nx, ny = neck(f); p = EDGE[f]; p = p + [(170, p[-1][1]), (170, 300), (p[0][0], 300)]; im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon([(nx + x, ny + y) for x, y in p], fill=1); return np.array(im) > 0


def skin_of(a, f):
    """Bare skin of the base figure. Its vest and shorts are cream: less red over green."""
    q = np.array(Image.fromarray(a).convert('RGBa').filter(ImageFilter.GaussianBlur(1)).convert('RGBA')).astype(int); r, g, b = q[..., 0], q[..., 1], q[..., 2]; on = a[..., 3] > 60
    cloth = on & (r - g < 36) & (r > 200); cloth = old.grow(~old.grow(~cloth, 1), 1); nx, ny = neck(f); keep = np.zeros_like(on)
    for p in old.comps(cloth, 150):
        if p[:, 0].min() < ny + 118 and abs(p[:, 1].mean() - nx) < 60: keep[p[:, 0], p[:, 1]] = True # not the light on a knee
    if f > 3: keep &= ~thigh(f)
    else: keep |= on & (np.abs(X - nx) < 22) & (Y > ny + 112) & (Y < ny + 146) # the shade between the legs
    big = ~old.grow(~old.grow(keep, 6), 6) # over folds and seams
    if f > 3: big &= ~thigh(f)
    q = np.array(Image.fromarray((big * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5))) > 128; return on & ~q, q & on


def bare_parts(a, plain, f):
    """The base figure in pieces. The legs keep the shorts, for a top that is shorter than they are."""
    nx, ny = neck(f); on = a[..., 3] > 0; skin, cloth = skin_of(a, f); lab = np.full((H, W), -1)
    for i, n in enumerate(UNDER): lab[plain[n][..., 3] > 128] = i
    lab[~on] = -1; lab = spread(lab, on); low = Y > ny + 112
    trim = old.grow(cloth, 3) & on # with its outline
    lab[low & (lab == 2)] = 0; lab[~low & (lab == 0)] = 2; lab[trim & (lab != 3)] = 2; lab = whole(lab, on); out = {}
    for i, n in enumerate(UNDER):
        m = lab == i; m |= old.grow(m, 2) & (lab > i)
        if n == 'legs': m |= low & on & (lab == 2) | (Y > ny + 92) & (np.abs(X - nx) < 46) & on & ((lab == 0) | (lab == 2)) | old.grow(lab == 0, 14) & (lab == 1) # and run a little way into a boot
        o = a.copy(); o[~m] = 0; out[n] = o
    return out, skin


def dressed(s, f):
    """One costume in one pose: ChatGPT's finished sheets when they are there (one standing pose, eight running), else the draft."""
    run, stand = old.RAW / f'costume_run_{s}.png', old.RAW / 'costume_stand.png'
    if not (run.exists() and stand.exists()): return cut(sheet(NEW / f'costumes/costume_{s}_12.png'), f)
    a = cut(sheet(stand), SETS.index(s)) if f < 4 else cut(sheet(run), f - 4); al = np.clip((a[..., 3].astype(float) - 100) / 110, 0, 1) # without the faint ghost lines around gloves
    keep = np.zeros((H, W), bool)
    for p in old.comps(al > .5, 60): keep[p[:, 0], p[:, 1]] = True
    a[..., 3] = al * 255 * old.grow(keep, 2); a[a[..., 3] == 0] = 0; return a


def pose(f, A):
    f = 0 if f < 4 else f # one standing pose; the game makes it breathe
    F, masks = old.finish(old.frame(A, f), A, f, HEADS[f], True); nx, ny = neck(f); figs, skins = {}, {}; by = {row: m for row, m in zip(old.SKIN_ROWS, masks)}
    parts = lambda s: {n: lay(Image.fromarray(F[s, n])) for n in PARTS}
    girl = cut(sheet(BASE / 'body_girl_12.png'), f); body, skin = bare_parts(girl, parts('plain'), f); arm = old.grow(skin & (body['hands'][..., 3] > 128), 1) if f < 4 else np.ones((H, W), bool)
    leg = (body['legs'][..., 3] > 128); leg |= (body['feet'][..., 3] > 128) & old.grow(leg, 10)
    for s in SETS:
        figs[s], lab = split(dressed(s, f), parts(s), s, leg, arm, ny)
        for n in PARTS:
            if (s, n) in by and (s, n) != ('post', 'body'): # the neck belongs to the base figure
                m = lay(by[s, n].getchannel('A').convert('L')).astype(float); m[(np.abs(X - nx) < 34) & (Y < ny + 44)] = 0; skins[s, n] = m.astype(np.uint8)
    plain = parts('plain')
    for s in ('girl',): figs[s], skin = bare_parts(cut(sheet(BASE / f'body_{s}_12.png'), f), plain, f); skins[s, 'body'] = skins[s, 'legs'] = np.array(Image.fromarray((skin * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)))
    b = figs['girl']['body']; c = b[..., :3].astype(float); w = .8 * np.clip((c[..., 0] - 145) / 45, 0, 1) * np.clip((24 - np.abs(X - nx)) / 3, 0, 1) * (Y < ny + 34) # the neck was painted in deep shade; it only needs a light one (Gotch, 2026-12-31)
    b[..., :3] = c + np.maximum(0, np.array([244, 190, 164]) - c) * w[..., None]
    return figs, skins


def moved(im, f):
    """A 768x1024 head layer moved and tilted to a pose, 7 px lower: a quarter of the neck (Gotch, 2026-12-31)."""
    x0, y0, _ = HEADS[0]; x, y, a = HEADS[f]; r = im.rotate(-np.degrees(a), resample=Image.BICUBIC, center=(x0 * 2.3 + 24, y0 * 2.3 + 30)) if a else im
    o = Image.new('RGBA', im.size); o.paste(r, (round((x - x0) * 2.3), round((y - y0) * 2.3) + 14)); return o.convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA')


def small(a, size):
    im = Image.fromarray(a[TOP:]); return im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA') if im.mode == 'RGBA' else im.resize(size, Image.LANCZOS)


def figures():
    A = {s: np.array(Image.open(old.src('naru_' + s)).convert('RGBA')) for s in old.SETS}
    with ProcessPoolExecutor(6) as P: R = list(P.map(pose, range(12), [A] * 12))
    who = ['girl'] + SETS; rows = [r for r in R[0][1]]; T = ThreadPoolExecutor(6); jobs = []; save = lambda im, n, q: jobs.append(T.submit(im.save, OUT / n, quality=q, method=6))
    for s in who:
        im = Image.new('RGBA', (SMALL[0] * 12, SMALL[1] * 4))
        for f in range(12):
            for j, n in enumerate(PARTS):
                a = R[f][0][s][n]; assert not (a[:TOP, :, 3] > 40).any(), (s, n, f); im.paste(small(a, SMALL), (f * SMALL[0], j * SMALL[1]))
        save(im, f'fig_{s}.webp', 84)
    im = Image.new('RGBA', (BIG[0] * 8, BIG[1] * len(who)))
    for i, s in enumerate(who):
        for j, n in enumerate(PARTS):
            for q, f in enumerate((0, 2)): im.paste(small(R[f][0][s][n], BIG), ((j * 2 + q) * BIG[0], i * BIG[1]))
    save(im, 'fig_big.webp', 88)
    # row 0: the shadow of the chin; then the bare skin of each piece that shows some
    hd = sheet(BASE / 'head_girl.png'); im = Image.new('L', (MASK[0] * 12, MASK[1] * (len(rows) + 1)))
    for f in range(12):
        q = 0 if f < 4 else f; nx, ny = neck(q); o = Image.new('L', (W, H)); o.paste(moved(hd, q).getchannel('A'), (-2, 11)); s = np.array(o.filter(ImageFilter.GaussianBlur(3.2))) * np.clip((36 - np.abs(X - nx)) / 8, 0, 1) * (Y > ny - 24) * .72
        im.paste(small(s.astype(np.uint8), MASK), (f * MASK[0], 0))
        for j, r in enumerate(rows): im.paste(small(R[f][1][r], MASK), (f * MASK[0], (j + 1) * MASK[1]))
    w = Image.new('RGBA', im.size, (255, 255, 255, 0)); w.putalpha(im); save(w, 'fig_skin.webp', 72)
    (APP / 'src/data/fig.json').write_text(json.dumps({'neck': [[round((v - o) / 1.15, 1) for v, o in zip(neck(0 if f < 4 else f), (12, 15))] for f in range(12)], 'skin': [f'{s}_{n}' for s, n in rows]}) + '\n')
    for j in jobs: j.result()


if __name__ == '__main__': figures()
