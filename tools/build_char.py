"""Builds the player's figure below the head: the base body, five costumes in four pieces each, and the shadow of the chin.

Run: python3 tools/build_char.py   (needs Pillow and numpy, takes about 20 s). The head comes from tools/build_head.py.
Reads Design and Raw-Assets, never writes there. Writes public/art/v4/fig_*.webp and src/data/fig.json.

Every drawing uses the base figure's cell of 384x512, where one figure unit is 1.15 px and unit (0, 0) is at (12, 15).
The sheets leave out the rows above TOP, which only the head reaches. A new costume picture with the same name is picked up as it is.
"""
import heapq, json
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import build_naru as old

APP = Path(__file__).resolve().parents[1]; ROOT = APP.parents[1]; OUT = APP / 'public/art/v4'
BASE = ROOT / 'Design/prototype-art-v0.12/base'; NEW = ROOT / 'Design/prototype-art-v0.13'
W, H, TOP = 384, 512, 176; BIG, SMALL, MASK = (384, 336), (216, 189), (144, 126)
Y, X = np.mgrid[0:H, 0:W]; PARTS = ['body', 'hands', 'legs', 'feet']; SETS = old.SETS[1:]; UNDER = ['legs', 'feet', 'body', 'hands'] # drawn in this order
BOYS = [s for s in SETS if (old.RAW / f'boy_run_{s}.png').exists()] # costumes that have a cut for the boy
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


def boy_dressed(s, f):
    """A costume in the boy's own cut: one standing picture at four times the cell, and a sheet with the eight running poses."""
    if f > 3: a = cut(sheet(old.RAW / f'boy_run_{s}.png'), f - 4)
    else:
        if s == 'fox': im = sheet(old.RAW / 'boy_stand_fox.png')
        else: x, y = {'slime': (0, 0), 'garden': (512, 0), 'post': (0, 512), 'lotus': (512, 512)}[s]; im = sheet(old.RAW / 'boy_stand_4.png').crop((x, y, x + 512, y + 512))
        o = Image.new('RGBA', (W, H)); o.paste(im.convert('RGBa').resize((256, 256), Image.LANCZOS).convert('RGBA'), (76, 224)); a = np.array(o)
    a[a[..., 3] < 12] = 0; return a


def flood(seed, want, cost):
    """Labels spread from the seeds over `want` along the cheapest way, so two pieces of one colour meet at the dark line between them."""
    lab = np.where(want, seed, -1); best = np.where(lab >= 0, 0., np.inf); q = [(0., y, x) for y, x in zip(*np.where(lab >= 0))]; heapq.heapify(q)
    while q:
        d, y, x = heapq.heappop(q)
        if d > best[y, x]: continue
        for v, u in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= v < H and 0 <= u < W and want[v, u] and d + cost[v, u] < best[v, u]: best[v, u] = d + cost[v, u]; lab[v, u] = lab[y, x]; heapq.heappush(q, (best[v, u], v, u))
    return lab


def waist(nx, ny, stand): return Y < ny + (106 if stand else 101) + 6 * (1 - ((X - nx + 10) / 46) ** 2).clip(-.6, 1)


def boy_label(s, a, parts, ny, nx, stand):
    """Which piece each pixel of the four later costumes belongs to. Pieces differ in colour or meet at a painted line, so labels spread from the middle of the old pieces and stop at the edges."""
    on = a[..., 3] > 0; q = np.array(Image.fromarray(a[..., :3]).filter(ImageFilter.GaussianBlur(.8))).astype(float); r, g, b = np.moveaxis(a[..., :3].astype(int), 2, 0); old_lab = np.full((H, W), -1)
    for i, n in enumerate(UNDER): old_lab[parts[n][..., 3] > 128] = i
    gy = np.abs(np.roll(q, -1, 0) - np.roll(q, 1, 0)).sum(2); gx = np.abs(np.roll(q, -1, 1) - np.roll(q, 1, 1)).sum(2); cost = 1 + (np.minimum(gx + gy, 260) / 22) ** 2
    core = lambda m, k: ~old.grow(~m, k); lab = np.full((H, W), -1); skin = on & (r > 205) & (r - g > 38) & (b > 128) & (r - b < 105) & (Y < ny + (112 if stand else 84)) & (s != 'lotus') | on & (s == 'lotus') & (r > 215) & (g > 148) & (b > 118) & (r - b < 105) & (g >= b) & (Y < ny + (112 if stand else 84))
    lab[core(old_lab == 2, 9) & (Y < ny + 74) & (np.abs(X - nx + 4) < 34)] = 2; lab[core(old_lab == 0, 6) & (Y > ny + 112)] = 0
    if s == 'post': skin &= (Y < ny + 74) | (np.abs(X - nx) > (44 if stand else 70)) & (Y < ny + 84 + 28 * stand)
    tight = s == 'post' # its cape, gloves and boots kept their shape
    if tight: lab[core(old_lab == 2, 4) & ~((a[..., 0] > 190) & (r - b < 92) & (Y > ny + 70))] = 2
    lab[core(old_lab == 3, 4 if tight else 7)] = 3; lab[core(old_lab == 1, 8)] = 1
    R, Gr, B = np.moveaxis(q, 2, 0); cream = on & (R > 196) & (R - Gr < 40) & (R - B < 92); mid = (X > nx - 62) & (X < nx + 52); hip = Y < ny + (112 if stand else 104); arms = Y < ny + (112 if stand else 72)
    if s == 'slime':
        for p in old.comps(core(on & (R > 120) & (Gr < 92) & (B > 44) & (R - Gr > 70) & (Gr - B < 16), 1), 12):
            if p[:, 0].mean() < ny + 122 and p[:, 1].mean() > nx - (62 if p[:, 0].mean() > ny + 96 else 80): lab[p[:, 0], p[:, 1]] = 2 # the berry band of the shirt, not that of the trousers
        lab[core(cream, 1) & (Y > ny + 124) & ~old.grow(old_lab == 1, 3)] = 0
    if s == 'garden':
        green = on & (Gr > R + 4) & (Gr > B + 30); lab[core(green, 1)] = np.where(Y < ny + 84, 2, 0)[core(green, 1)]
        for p in old.comps(cream & (Y > ny + 74), 1): # a boot top, or a leaf on the trousers
            m = np.zeros_like(on); m[p[:, 0], p[:, 1]] = True
            if len(p) > 200 and (m & old.grow(old_lab == 1, 6)).sum() > 60: lab[m] = 1
            elif len(p) > 12 and not (m & arms).any(): lab[m] = 0
    if s == 'post':
        lab[core(cream, 2) & (Y > ny + 92)] = 0; lab[core(on & (B > R + 8), 1) & ~old.grow(old_lab == 3, 5)] = 2; gold = on & (R - B > 85) & (R > 120) & (Y > ny + 74)
        lab[core(gold, 1) & ~old.grow(old_lab == 2, 4) & old.grow(old_lab == 1, 7)] = 1
    if s == 'lotus':
        gold = on & (R > 190) & (Gr > 125) & (B < 125); lab[core(gold, 1) & (Y > ny + 74) & mid & hip & ~old.grow(old_lab == 1, 5)] = 2; lab[core(on & (R > 205) & (Gr < 140) & (B > 105), 1) & ~old.grow(old_lab == 3, 3) & hip & mid] = 2
        lab[core(on & (R < 196) & (R > 120) & (Gr < 92), 2) & (Y > ny + 92) & ~old.grow(old_lab == 1, 2) & ~old.grow(old_lab == 3, 12)] = 0
    if s in ('slime', 'garden'): lab[core(cream, 1) & arms] = 2; lab[core(on & (R - B > 100) & (R - Gr > 45) & (R > 150), 1) & core(old_lab == 3, 3)] = 3
    lab[core(skin, 1)] = 2; lab[~on] = -1
    lab = flood(lab, on, cost)
    if s == 'garden': green = on & (R - Gr < 16) & (B < 112); lab[(lab == 3) & green] = 2; lab[(lab == 1) & green] = 0; cloth = green & ((lab == 2) | (lab == 0)); lab[cloth] = np.where(waist(nx, ny, stand), 2, 0)[cloth]
    if s == 'lotus': far = (lab == 3) & ~old.grow(old_lab == 3, 4); lab[far & (Y > ny + 62)] = 2; gold = on & (R > 145) & (R - Gr < 78) & (Gr - B > 18); lab[gold & (lab != 2) & (Y > ny + 76) & hip & ~old.grow(old_lab == 1, 10) & ~old.grow(old_lab == 3, 1)] = 2
    if s == 'post': lab[(lab == 2) & (R - B < 96) & (R > B + 8) & (R > 105) & (Y > ny + (100 if stand else 80)) & ((np.abs(X - nx) < 47) if stand else on)] = 0; lab[(lab == 2) & (R - B > 80) & (Y > ny + 84) & (X < nx - 60) & (not stand) & old.grow(old_lab == 1, 8)] = 1
    return whole(lab, on), skin


def fox_label(a, parts, nx, ny, stand):
    """The same for the brown outfit, where trousers, gloves and shoes have one colour."""
    on = a[..., 3] > 0; q = a[..., :3].astype(int); r, g, b = np.moveaxis(q, 2, 0); pale = on & (r > 196) & (b > 118) & (r - b < 112); bare = pale & (r - g > 42)
    old_lab = np.full((H, W), -1)
    for i, n in enumerate(UNDER): old_lab[parts[n][..., 3] > 128] = i
    if not stand: shine = (b < 162) & (r < 240) & (r - g > 30) & ~old.grow(~((old_lab == 3) | (old_lab == 1)), 1); pale &= ~shine; bare &= ~shine # light on leather
    near = spread(old_lab, np.ones((H, W), bool), 90); lab = np.full((H, W), -1); hands, feet = old_lab == 3, old_lab == 1
    dark = np.array(Image.fromarray(a[..., :3]).filter(ImageFilter.GaussianBlur(.7))).astype(float).sum(2) / 3; cost = 1 + np.clip((92 - dark) / 9, 0, 6) ** 2
    lab[on & ~pale & ~old.grow(hands, 9) & ~old.grow(feet, 14)] = 0 # cloth that is surely neither glove nor shoe
    lab[on & ~pale & ~old.grow(~hands, 9)] = 3; lab[on & ~pale & ~old.grow(~feet, 7)] = 1
    lab[on & (r > 205) & (g > 125) & (b < 105)] = 2 # brass buttons
    lab = flood(lab, on & ~pale, cost); lab[on & ~pale & (lab < 0)] = -1; lab = spread(lab, on & ~pale); low = Y > ny + (110 if stand else 66)
    for p in old.comps(pale, 1): # a sock goes with the shoe, sleeve and arm with the body, a light spot with what is round it
        m = np.zeros_like(on); m[p[:, 0], p[:, 1]] = True; at = lab[old.grow(m, 1) & (lab >= 0)]
        if len(p) < 45 and len(at): lab[m] = np.bincount(at).argmax(); pale &= ~m
        else: lab[m] = 1 if low[m].mean() > .5 else 2
    torso = np.abs(X - nx + 8) < 50; cloth = ((lab == 0) | (lab == 2)) & ~pale; lab[cloth] = np.where(waist(nx, ny, stand), 2, 0)[cloth]; lab[cloth & (Y < ny + 60) & ~torso] = 3
    lab = whole(lab, on); brown = on & ~pale
    for i, to, most in ((2, 3, 900), (0, 1, 420)): # loose brown bits at a cuff are glove, at a trouser leg shoe, so a dye stops where it should
        mine = (lab == i) & brown & ~((r > 205) & (g > 125)); core = ~old.grow(~mine, 2); cores = sorted(old.comps(core, 1), key=len, reverse=True); main = np.zeros_like(on)
        for k, p in enumerate(cores):
            m = np.zeros_like(on); m[p[:, 0], p[:, 1]] = True
            if not k or len(p) > most or not (old.grow(m, 5) & (lab == to)).any(): main |= m
        lab[mine & ~old.grow(main, 4) & old.grow(lab == to, 14)] = to
    return lab, bare & (lab == 2)


def boy_split(s, a, parts, base, nx, ny, stand):
    """One costume of the boy in pieces. Dungarees are one cloth down to the ankle: they are cut at the hip, and `hem` closes the upper half when other trousers are worn."""
    on = a[..., 3] > 0; full = a[..., 3] > 200; r, g, b = np.moveaxis(a[..., :3].astype(int), 2, 0); lab, bare = fox_label(a, parts, nx, ny, stand) if s == 'fox' else boy_label(s, a, parts, ny, nx, stand); bare &= lab == 2
    for i in (0, 1, 3): # a loose bit far from its piece belongs to what is beside it
        for p in sorted(old.comps(lab == i, 1), key=len)[:-2 if i != 0 else -1]:
            if len(p) < 260: lab[p[:, 0], p[:, 1]] = -1
    lab = spread(lab, on); bare &= lab == 2
    cloth = on & ((g > r) if s == 'garden' else (r > g + 30) & (r - b > 40) & (g < 130) if s == 'fox' else np.zeros_like(on)) & ((lab == 2) | (lab == 0)); figure = np.zeros_like(on); out = {}
    for n in ('body', 'legs', 'feet'): figure |= base[n][..., 3] > 128
    figure = old.grow(figure, 3); soft = lambda m, n: np.array(Image.fromarray(push(a[..., :3].astype(float), m, n).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)))
    side = lambda m, ax: (np.cumsum(m, ax) > 0) & (np.flip(np.cumsum(np.flip(m, ax), ax), ax) > 0)
    out['own'] = lab, bare, cloth
    for i, n in enumerate(UNDER):
        mine = lab == i; o = np.zeros((H, W, 4), np.uint8); m = mine.copy() if n == 'legs' else mine | old.grow(mine, 2) & (lab > i); fills = []
        if n == 'legs': # on up under a shorter top, and down into another shoe
            m |= cloth & (Y > ny + 64) & (np.abs(X - nx + 8) < 62); inner = mine & full & ~old.grow(lab == 1, 3) & ~old.grow(lab == 2, 4)
            fills = [(inner, (old.grow(mine, 3) & (lab > 0) | figure & on & ((lab == 2) & (Y > ny + 64) & ~bare & (np.abs(X - nx + 8) < 50) | (lab == 1) & old.grow(mine, 34))), 52)]
        if n == 'body': # behind a smaller hand, and on along the arm into a shorter glove
            inner = mine & full & ~bare; core = inner & ~old.grow(bare, 3); arm = mine & full & old.grow(lab == 3, 12) & ~old.grow(lab == 3, 2) & (np.abs(X - nx + 8) > 44)
            fills = [(inner, (lab == 3) & side(core, 1) & side(core, 0), 30), (arm, (lab == 3) & old.grow(arm, 16) & old.grow(figure, 2), 18)]
        for seed, deep, reach in fills:
            deep &= ~m & (o[..., 3] == 0)
            if deep.any() and seed.any(): t = soft(seed, reach); got = deep & (t.sum(2) > 60); o[got, :3] = t[got]; o[got, 3] = 255
        o[m] = a[m]; out[n] = o
    # bare neck down to the collar, over the vest of the base figure
    hole = ~on & (np.abs(X - nx) < 34) & (Y > ny) & (Y < ny + 46) & (np.cumsum(on[::-1], 0)[::-1] > 0) & (np.cumsum(on, 1) > 0) & (np.cumsum(on[:, ::-1], 1)[:, ::-1] > 0)
    c = base['body'][..., :3].astype(int); skin = (base['body'][..., 3] > 200) & (c[..., 0] - c[..., 1] > 42) & (np.abs(X - nx) < 15) & (Y > ny + 6) & (Y < ny + 24)
    tone = push(base['body'][..., :3].astype(float), skin, 46); tone = np.array(Image.fromarray(tone.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))); hole = old.grow(hole, 2) & ~(a[..., 3] > 250) & (base['body'][..., 3] > 128) & (Y > ny + 16)
    under = np.zeros((H, W, 4), np.uint8); under[hole, :3] = tone[hole]; under[hole, 3] = 255; out['body'] = np.array(Image.alpha_composite(Image.fromarray(under), Image.fromarray(out['body'])))
    edge = (lab == 2) & cloth & old.grow(lab == 0, 3); fold = (lab == 2) & cloth & old.grow(lab == 0, 10); h = np.zeros((H, W, 4), np.uint8); ink = (52, 66, 14) if s == 'garden' else (78, 38, 22); h[fold] = (*ink, 34); h[edge] = (*ink, 235); out['hem'] = h
    return out, bare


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
    for s in BOYS:
        figs['boy_' + s], skin = boy_split(s, boy_dressed(s, f), parts(s), figs['girl'], nx, ny, f < 4); skins['boy_' + s, 'body'] = np.array(Image.fromarray((skin * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)))
    return figs, skins


def moved(im, f):
    """A 768x1024 head layer moved and tilted to a pose, 7 px lower: a quarter of the neck (Gotch, 2026-12-31)."""
    x0, y0, _ = HEADS[0]; x, y, a = HEADS[f]; r = im.rotate(-np.degrees(a), resample=Image.BICUBIC, center=(x0 * 2.3 + 24, y0 * 2.3 + 30)) if a else im
    o = Image.new('RGBA', im.size); o.paste(r, (round((x - x0) * 2.3), round((y - y0) * 2.3) + 14)); return o.convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA')


def small(a, size):
    im = Image.fromarray(a[TOP:]); return im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA') if im.mode == 'RGBA' else im.resize(size, Image.LANCZOS)


def bled(im):
    """The colour of each edge runs on under what is clear, so that saving does not tint the seams."""
    a = np.array(im); on = a[..., 3] > 160; c = a[..., :3].astype(float); got = on.copy()
    for _ in range(5):
        w = np.array(Image.fromarray((got * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(1))).astype(float) / 255; ring = (w > 0) & ~got
        t = np.stack([np.array(Image.fromarray(np.where(got, c[..., k], 0).astype(np.uint8)).filter(ImageFilter.BoxBlur(1))).astype(float) for k in range(3)], 2); c[ring] = (t[ring] / w[ring][:, None]).clip(0, 255); got |= ring
    a[..., :3] = np.where(got[..., None], c, a[..., :3]).astype(np.uint8); return Image.fromarray(a)


def icon(f, s, n):
    """One piece of the boy's for the wardrobe, 144 square, from the standing figure, without what is only there to be covered."""
    lab, bare, cloth = f[s]['own']; nx, ny = neck(0); i = UNDER.index(n); m = lab == i; a = f[s][n].copy()
    if n == 'body':
        arm = np.zeros_like(m); core = old.grow(~old.grow(~(bare & (np.abs(X - nx) > 34) & (Y > ny + 40)), 2), 2)
        for p in old.comps(core, 140): arm[p[:, 0], p[:, 1]] = True
        m &= ~old.grow(arm, 4); a = np.array(Image.alpha_composite(Image.fromarray(a), Image.fromarray(f[s]['hem'])))
    if n == 'legs':
        m |= cloth & (Y > ny + 76) & (np.abs(X - nx + 8) < 62)
        if not cloth.any(): # the waist is hidden by the top: the cloth goes on up
            cols = np.where(m.any(0))[0]; top = np.array([np.where(m[:, x])[0][0] for x in cols]); line = np.median(top); near = cols[top < line + 10]; ok = (cols >= near.min()) & (cols <= near.max()); cols, top = cols[ok], top[ok]; tone = np.array([a[max(int(t), int(line)) + 15, x, :3] for x, t in zip(cols, top)]).astype(float); tone = np.stack([np.convolve(np.pad(tone[:, k], 6, 'edge'), np.ones(13) / 13, 'valid') for k in range(3)], 1)
            for x, t, q in zip(cols, top, tone): lo = max(int(t), int(line)) + 6; hi = int(line - 20 + 3 * ((x - nx + 8) / 50) ** 2); a[hi:lo, x, :3] = q; a[hi:lo, x, 3] = 255; m[hi:lo, x] = True
    m = old.grow(~old.grow(~m, 2), 2) & m; keep = np.zeros_like(m)
    for p in sorted(old.comps(m, 60), key=len)[-(1 if n == 'body' else 2):]: keep[p[:, 0], p[:, 1]] = True
    rim = keep & old.grow(~keep, 1) & (a[..., :3].sum(2) > 300); a[rim, :3] = (a[rim, :3] * .6).astype(np.uint8); al = np.array(Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7))); a[..., 3] = np.where(keep, np.minimum(np.maximum(al, 120), a[..., 3]), 0); im = Image.fromarray(a)
    if n == 'hands': # closer together than on the figure
        l, r = im.crop((0, 0, round(nx), H)), im.crop((round(nx), 0, W, H)); l, r = l.crop(l.getbbox()), r.crop(r.getbbox()); im = Image.new('RGBA', (l.width + r.width + 10, max(l.height, r.height))); im.paste(l, (0, im.height - l.height)); im.paste(r, (l.width + 10, im.height - r.height))
    im = im.crop(im.getbbox()); k = min(130 / im.width, 126 / im.height, 1.5); im = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA'); o = Image.new('RGBA', (144, 144)); o.paste(im, ((144 - im.width) // 2, (144 - im.height) // 2)); return o


def figures():
    A = {s: np.array(Image.open(old.src('naru_' + s)).convert('RGBA')) for s in old.SETS}
    with ProcessPoolExecutor(6) as P: R = list(P.map(pose, range(12), [A] * 12))
    who = ['girl'] + SETS + ['boy_' + s for s in BOYS]; rows = [r for r in R[0][1]]; T = ThreadPoolExecutor(6); jobs = []; save = lambda im, n, q: jobs.append(T.submit(im.save, OUT / n, quality=q, method=6))
    for s in who:
        mine = PARTS + ['hem'] * s.startswith('boy_'); im = Image.new('RGBA', (SMALL[0] * 12, SMALL[1] * len(mine)))
        for f in range(12):
            for j, n in enumerate(mine):
                a = R[f][0][s][n]; assert not (a[:TOP, :, 3] > 40).any(), (s, n, f); im.paste(small(a, SMALL), (f * SMALL[0], j * SMALL[1]))
        if s.startswith('boy_'): jobs.append(T.submit(bled(im).save, OUT / f'fig_{s}.webp', quality=88, method=6, exact=True))
        else: save(im, f'fig_{s}.webp', 84)
    im = Image.new('RGBA', (BIG[0] * 8, BIG[1] * len(who)))
    for i, s in enumerate(who):
        for j, n in enumerate(PARTS):
            im.paste(small(R[0][0][s][n], BIG), (j * 2 * BIG[0], i * BIG[1]))
        if s.startswith('boy_'): im.paste(small(R[0][0][s]['hem'], BIG), (BIG[0], i * BIG[1]))
    jobs.append(T.submit(bled(im).save, OUT / 'fig_big.webp', quality=88, method=6, exact=True))
    # row 0: the shadow of the chin; then the bare skin of each piece that shows some
    hd = sheet(BASE / 'head_girl.png'); im = Image.new('L', (MASK[0] * 12, MASK[1] * (len(rows) + 1)))
    for f in range(12):
        q = 0 if f < 4 else f; nx, ny = neck(q); o = Image.new('L', (W, H)); o.paste(moved(hd, q).getchannel('A'), (-2, 11)); s = np.array(o.filter(ImageFilter.GaussianBlur(3.2))) * np.clip((36 - np.abs(X - nx)) / 8, 0, 1) * (Y > ny - 24) * .72
        im.paste(small(s.astype(np.uint8), MASK), (f * MASK[0], 0))
        for j, r in enumerate(rows): im.paste(small(R[f][1][r], MASK), (f * MASK[0], (j + 1) * MASK[1]))
    w = Image.new('RGBA', im.size, (255, 255, 255, 0)); w.putalpha(im); save(w, 'fig_skin.webp', 72)
    (APP / 'src/data/fig.json').write_text(json.dumps({'neck': [[round((v - o) / 1.15, 1) for v, o in zip(neck(0 if f < 4 else f), (12, 15))] for f in range(12)], 'skin': [f'{s}_{n}' for s, n in rows], 'boy': BOYS}) + '\n')
    o = Image.new('RGBA', (144 * 4, 144 * len(BOYS)))
    for i, s in enumerate(BOYS):
        for j, n in enumerate(PARTS): o.paste(icon(R[0][0], 'boy_' + s, n), (j * 144, i * 144))
    save(o, 'pieces_boy.webp', 88)
    for j in jobs: j.result()


if __name__ == '__main__': figures()
