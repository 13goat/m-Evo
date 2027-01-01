"""Cuts the six Naru sheets into head, body, hands, legs and feet, so pieces of different outfits can be mixed.

Run from anywhere: python3 tools/build_naru.py   (needs Pillow and numpy)
Reads Raw-Assets, never writes there. A file named *_v2.png wins over the first one.

All six sheets hold the same poses, so the green outfit, whose gloves and boots are bright orange, tells where
hands and feet are in every frame. Each outfit keeps its own hem and boot height; what it does not cover is
filled in below, so a short boot under long trousers shows cloth and not a hole.
"""
import json, sys
from collections import deque
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[3]; RAW = ROOT / 'Raw-Assets/_Inbox'; OUT = Path(__file__).resolve().parents[1] / 'public/art/v4'
SETS = ['plain', 'fox', 'slime', 'garden', 'post', 'lotus']; PARTS = ['body', 'hands', 'legs', 'feet']
CW, CH = 313, 418
# towards the elbow and towards the knee, per frame
NEAR = {4: (20, -28), 5: (-18, -24), 6: (22, -20), 7: (25, -22), 8: (21, -26), 9: (-23, -21), 10: (25, -20), 11: (25, -21)}
FAR = {4: (-13, 22), 5: (-8, 20), 6: (-17, 20), 7: (-17, 19), 8: (-13, 22), 9: (-9, 21), 10: (-15, 22), 11: (-17, 21)}
KNEE = {4: (-20, -36), 5: (4, -30), 6: (12, -30), 7: (-30, -22), 8: (-20, -36), 9: (0, -30), 10: (14, -30), 11: (-30, -20)}
BACK = {4: (32, -4), 5: (22, -20), 6: (12, -26), 7: (32, -6), 8: (32, -6), 9: (22, -20), 10: (12, -26), 11: (32, -4)}
LEG_FROM = {'plain': 5, 'fox': 5, 'slime': 4, 'garden': 4, 'post': 4, 'lotus': 10} # how far under the hem clean leg colour starts
BOOT = {'plain': 24, 'fox': 13, 'slime': 32, 'garden': 40, 'post': 34, 'lotus': 14}


def src(name):
    v2 = RAW / f'{name}_v2.png'; return v2 if v2.exists() else RAW / f'{name}.png'


def cell(a, k):
    x, y = int(k % 4 * 313.5), int(k // 4 * 418); return a[y:y + CH, x:x + CW]


def comps(m, least):
    seen = np.zeros_like(m); out = []
    for y, x in zip(*np.where(m)):
        if seen[y, x]: continue
        q = deque([(y, x)]); seen[y, x] = True; p = []
        while q:
            i, j = q.popleft(); p.append((i, j))
            for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if 0 <= a < m.shape[0] and 0 <= b < m.shape[1] and m[a, b] and not seen[a, b]: seen[a, b] = True; q.append((a, b))
        if len(p) >= least: out.append(np.array(p))
    return sorted(out, key=lambda p: -len(p))


def grow(m, n):
    for _ in range(n):
        o = m.copy(); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; m = o
    return m


def mask(p):
    m = np.zeros((CH, CW), bool); m[p[:, 0], p[:, 1]] = True; return m


Y, X = np.mgrid[0:CH, 0:CW]


def along(c, d):
    n = np.hypot(*d); u = (d[0] / n, d[1] / n); return (X - c[0]) * u[0] + (Y - c[1]) * u[1], np.abs(-(X - c[0]) * u[1] + (Y - c[1]) * u[0]), u


def hem_colour(s, c):
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    if s == 'plain': return (r < 226) & (r - b > 40)
    if s == 'fox': return r < 175
    if s == 'slime': return (r > 110) & (g < 105) & (b < 120)
    if s == 'garden': return (r > 185) & (r - b > 95) & (g < 190)
    if s == 'post': return ((r - b > 75) & (r < 245)) | (b > r + 15)
    return (r > 205) & (g > 150) & (r - b > 75)


def bleed(rgb, have, want, n=5):
    """Fills `want` next to `have` with neighbouring colour, a few pixels deep."""
    rgb = rgb.astype(float).copy(); have = have.copy()
    for _ in range(n):
        s = np.zeros_like(rgb); w = np.zeros(have.shape)
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            h = np.roll(have, d, ax); s += np.roll(rgb, d, ax) * h[..., None]; w += h
        new = want & ~have & (w > 0); rgb[new] = s[new] / w[new][:, None]; have |= new
    return rgb, have


def tidy(m):
    """Without slivers under 3 px wide and islands under 90 px, which show as crumbs when outfits are mixed."""
    core = np.zeros_like(m); o = grow(~grow(~m, 1), 2) & m
    for p in comps(o, 90): core |= mask(p)
    return grow(core, 1)


def frame(A, k):
    c = {s: cell(A[s], k).astype(int) for s in SETS}; al = {s: c[s][..., 3] for s in SETS}; g = c['garden']
    # head: identical on all sheets, plus the hair and neck just below the paste line
    same = al['plain'] > 30
    for s in SETS[1:]: same &= np.abs(c[s] - c['plain']).max(2) <= 2
    head = mask(comps(same, 500)[0]); low = np.where(head.any(1))[0][-1]
    soft = al['plain'] > 30
    for s in ('post', 'lotus', 'slime'): soft &= np.abs(c[s][..., :3] - c['plain'][..., :3]).max(2) < 34
    soft &= (Y > low - 8) & (Y < low + 28); m = head | soft; head = mask(comps(m, 500)[0]); head = ~grow(~grow(head, 2), 2)
    # orange gloves, boots and hem of the green outfit
    r, gg, b = g[..., 0], g[..., 1], g[..., 2]
    orange = (al['garden'] > 150) & (r > 190) & (r - b > 95) & (gg < 190) & (gg > 85) & ~grow(head, 3) & (Y > 192)
    cs = comps(orange, 130)
    if k == 5: # hem and back boot touch here
        both = next(p for p in cs if np.ptp(p[:, 1]) > 100); cut = (both[:, 0] > 298) | (both[:, 1] < 101); cs = [p for p in cs if p is not both] + [both[cut], both[~cut]]
    hems = [p for p in cs if np.ptp(p[:, 1]) > 70 and np.ptp(p[:, 0]) < 48 and p[:, 0].mean() < 310]; 
    assert hems, (k, [(len(p), p.min(0), p.max(0)) for p in cs]); hem = max(hems, key=len)
    blobs = [p for p in cs if p is not hem and len(p) > 330]
    if k == 2: # the two boots touch here
        both = next(p for p in blobs if p[:, 0].mean() > 340); blobs = [p for p in blobs if p is not both] + [both[both[:, 1] < 166], both[both[:, 1] >= 166]]
    boots = sorted([p for p in blobs if p[:, 0].mean() > 295], key=lambda p: p[:, 1].mean()); gloves = sorted([p for p in blobs if p[:, 0].mean() <= 295], key=lambda p: p[:, 1].mean())
    boots = sorted(sorted(boots, key=len)[-2:], key=lambda p: p[:, 1].mean()); gloves = sorted(sorted(gloves, key=len)[-2:], key=lambda p: p[:, 1].mean())
    assert len(boots) == (1 if k == 10 else 2) and len(gloves) == 2, (k, len(boots), len(gloves))
    mid = lambda p: (p[:, 1].mean(), p[:, 0].mean())
    hand = np.zeros((CH, CW), bool)
    for p, d in zip(gloves, [NEAR.get(k, (20, -44)), FAR.get(k, (-20, -40))]):
        t, w, _ = along(mid(p), d); hand |= grow(mask(p), 4) | ((t > 0) & (t < 27) & (w < 17))
    hand &= ~head
    # bare arm between glove and sleeve: towards the elbow, as long and as wide as asked
    def arm(far, wide):
        o = np.zeros((CH, CW), bool)
        for p, d in zip(gloves, [NEAR.get(k, (20, -44)), FAR.get(k, (-20, -40))]): t, w, _ = along(mid(p), d); o |= (t > 2) & (t < far) & (w < wide)
        return o & ~head
    feet = []
    for p, d in zip(boots, [BACK.get(k, (0, -30)), KNEE.get(k, (0, -30))][-len(boots):]):
        t, w, u = along(mid(p), d); cuff = (r > 215) & (b > 165) & (t > 8) & (t < 46) & (w < 32) & (al['garden'] > 100); feet.append((grow(mask(p), 5) | ~grow(~grow(cuff, 2), 1), t, w, u))
    boot = np.zeros((CH, CW), bool)
    for full, *_ in feet: boot |= grow(full, 6)
    # hem line per outfit
    base = np.full(CW, np.nan)
    for x in range(CW):
        q = hem[hem[:, 1] == x, 0]
        if len(q): base[x] = q.max()
    ok = np.where(~np.isnan(base))[0]; base = np.interp(np.arange(CW), ok, base[ok]); line = {}
    for s in SETS:
        h = hem_colour(s, c[s]) & (al[s] > 120) & ~hand & ~head; y = np.full(CW, np.nan)
        for x in range(ok[0] - 6, ok[-1] + 7):
            lo, hi = int(base[x]) - 14, int(base[x]) + (22 if s in ('fox', 'lotus', 'plain') else 13); q = np.where(h[lo:hi, x])[0]
            if len(q): y[x] = lo + q.max() + 1
            if s == 'fox' and k > 3 and len(q): # these shorts reach further down the thigh
                yy = int(y[x])
                while yy < 330 and c[s][yy:yy + 3, x, 0].min() < 175 and al[s][yy, x] > 120 and not boot[yy, x]: yy += 1
                y[x] = yy
        o = np.where(~np.isnan(y))[0]; y = np.interp(np.arange(CW), o, y[o]); pad = np.pad(y, 5, 'edge'); line[s] = np.array([np.median(pad[i:i + 11]) for i in range(CW)])
        if k > 3: # beside the hem only a stretched leg is left, below the hand on one side and the arm on the other
            line[s][:ok[0] - 7] = gloves[0][:, 0].max() + 5 if len(gloves[0]) else 0; line[s][ok[-1] + 8:] = base[ok[-1]] - 22
    top = np.min([line[s] for s in SETS], 0) - 3
    out = {}
    for s in SETS:
        rgb, a = c[s][..., :3], al[s] > 0; foot = np.zeros((CH, CW), bool); under = np.zeros((CH, CW), bool); legpix = rgb.astype(float).copy(); good = np.ones((CH, CW), bool); down = Y > line[s][None, :]
        for full, t, w, u in feet:
            f = (grow(full, 3) & (t <= BOOT[s]) | ((t < 4) & (t > -60) & (w < (46 if u is feet[-1][3] else 26)))) & down
            if s == 'garden': f &= ~((t > 12) & (rgb[..., 1] > rgb[..., 0]))
            if s == 'slime': f &= ~((t > 12) & (rgb[..., 0] - rgb[..., 1] > 70) & (rgb[..., 1] < 115))
            foot |= f
            need = f & (t > 9); under |= need; sh = BOOT[s] + 3 - t; sx = np.clip((X + u[0] * sh).round().astype(int), 0, CW - 1); sy = np.clip((Y + u[1] * sh).round().astype(int), 0, CH - 1); legpix[need] = rgb[sy, sx][need]; good &= ~need | (al[s][sy, sx] > 200)
        foot &= ~hand
        body = a & ~down & ~head & ~hand; legs = a & (Y > line[s][None, :] + LEG_FROM[s]) & ~foot & ~hand & ~head
        up = a & (Y > top[None, :]) & (Y <= line[s][None, :] + LEG_FROM[s]) & ~head & ~hand; ref = np.clip(line[s].astype(int) + LEG_FROM[s] + 1, 0, CH - 1); okc = legs[ref, np.arange(CW)] & (al[s][ref, np.arange(CW)] > 200)
        if okc.any():
            near = np.array([np.where(okc)[0][np.abs(np.where(okc)[0] - x).argmin()] for x in range(CW)]); wide = np.where(okc)[0]; up &= (X >= max(wide[0], ok[0])) & (X <= min(wide[-1], ok[-1])); legpix[up] = rgb[ref[near], near][X[up]]
        if s == 'fox': # shorts and their shadow stay with the body; the leg below is skin
            dark = (legpix[..., 0] < 205) & (Y < np.maximum(base, line[s])[None, :] + 45) & ~foot; legpix[dark] = (243, 190, 165)
        L = legs | up | (under & good & a & ~hand)
        for name, pix, have, room in (('body', rgb, body, head | hand), ('hands', rgb, a & hand, np.zeros_like(a)), ('legs', legpix, L, foot | hand | ~down | grow(foot, 4)), ('feet', rgb, foot & a, hand)):
            q, h = bleed(pix, have, room & a, 9 if name == 'legs' else 4); im = np.zeros((CH, CW, 4), np.uint8); im[..., :3] = np.clip(q, 0, 255); im[..., 3] = np.where(h, al[s], 0); im[..., 3] = np.where(tidy(im[..., 3] > 60), im[..., 3], 0); im[im[..., :3].max(2) < 40, 3] = 0; out[s, name] = im
    im = c['plain'].astype(np.uint8).copy(); im[..., 3] = np.where(head, im[..., 3], 0); out['head'] = im
    e = (c['plain'][..., 0] > 200) & (c['plain'][..., 2] < 90) & (c['plain'][..., 1] > 80) & head & (Y > 95) & (Y < 165)
    def sock(far): return np.any([(t > -60) & (t < far) & (w < 27) for _, t, w, _ in feet], 0) # lower leg and foot, up to the top of the leg warmers
    return out, e, head, {'arm': {q: arm(*q) for q in ((46, 13), (18, 17), (54, 15), (44, 15))}, 'sock': {q: sock(q) for q in (36, 47, 49, 60)}}


SKIN_ROWS = [('plain', p) for p in PARTS] + [(s, 'body') for s in SETS[1:]] + [(s, 'hands') for s in ('fox', 'slime', 'garden', 'lotus')] + [('fox', 'legs')]


def bare(im, s, part, k, G, at):
    """Where bare skin shows on one part. Cream cloth has almost the same colour, so the place counts as much as the colour."""
    a = im[..., 3] > 60; none = np.zeros_like(a)
    if s == 'plain' and part != 'body': return ~none
    q = np.array(Image.fromarray(im).convert('RGBa').filter(ImageFilter.GaussianBlur(1.2)).convert('RGBA')).astype(int); r, g, b = q[..., 0], q[..., 1], q[..., 2]
    if part == 'legs': return a & ~G['sock'][47 if k < 4 else 49] | a & G['sock'][60] & (r > 228) & (r - g > 41) & ~G['sock'][36] # all of it above the leg warmers
    neck = (np.abs(X - at[0] - 18) < 17) & (np.abs(Y - at[1] - 49) < 11)
    arm = G['arm'][46, 13] if s == 'plain' and k < 4 else G['arm'][18, 17] if s == 'plain' else G['arm'][54, 15] if k < 4 else G['arm'][44, 15] if s in ('garden', 'slime') else none
    m = a & (r > (200 if s == 'fox' else 178)) & (r - g > 33) & (g - b > 6) & (r - b < (.5 if s in ('slime', 'fox') else .6) * r) & (g - b < .72 * (r - g))
    if k > 3 and s != 'plain': m &= r - g > 42
    thigh = (Y > at[1] + 146) & (r > 228) & (r - g > 40) & (r - b < 130) if part == 'body' and s in ('plain', 'fox') else none # slivers under the hem
    room = neck if s == 'post' else arm | thigh | (neck if part == 'body' else none)
    m &= room; m = grow(~grow(~m, 1), 1) & m; keep = none.copy()
    for p in comps(m, 40): keep |= mask(p)
    light = a & room & (r - g > 24) & (r > 235) & (g - b < .62 * (r - g)) # pale highlights inside the skin
    for _ in range(5 if s == 'slime' else 9): keep |= grow(keep, 1) & light
    keep = ~grow(~grow(keep, 2), 2) & a
    ys, xs = np.where(keep) # small holes
    if len(ys):
        y0, x0 = max(0, ys.min() - 1), max(0, xs.min() - 1); box = np.s_[y0:ys.max() + 2, x0:xs.max() + 2]; h, w = keep[box].shape
        for p in comps(~keep[box], 1):
            if len(p) < 260 and p[:, 0].min() > 0 and p[:, 1].min() > 0 and p[:, 0].max() < h - 1 and p[:, 1].max() < w - 1: keep[p[:, 0] + y0, p[:, 1] + x0] = True
    return keep & a


def no_hair(F, A, k, at):
    """Takes the last curls of the painted hair off the shoulders. Hair is the same on all six sheets and cloth is not."""
    c = [cell(A[s], k).astype(int)[..., :3] for s in SETS]; same = np.max([np.abs(q - c[0]).max(2) for q in c[1:]], 0) < 46
    neck = (X > at[0] + 3) & (X < at[0] + 30) & (Y > at[1] + 36); drop = grow(same, 1) & (Y < at[1] + 74) & ~neck | (Y < at[1] + 36)
    for s in SETS:
        im = F[s, 'body']; o = (im[..., 3] > 60) & ~drop; o &= grow(~grow(~o, 3), 3); keep = np.zeros_like(o); cs = comps(o, 60)
        for p in cs:
            if p[:, 0].max() > at[1] + 78 or len(p) > 900: keep |= mask(p)
        rim = im[..., :3].astype(int); rim = (rim[..., 0] < (228 if s != 'fox' else 200)) & (rim[..., 0] - rim[..., 2] > 55) & (Y < at[1] + 74) & ~neck & (rim[..., 0] > rim[..., 1] + 28)
        for _ in range(7): keep &= ~(rim & grow(~keep, 1)) # peels the shade of the old curls off the shoulders
        for p in comps(keep, 1)[1:]:
            if len(p) < 60: keep &= ~mask(p)
        im[..., 3] = np.where((Y < at[1] + 74) & ~keep, 0, im[..., 3])


def finish(f, A, k, at, layers):
    o = f[0]; masks = []
    if layers: no_hair(o, A, k, at)
    for s, part in SKIN_ROWS: q = np.full((CH, CW, 4), 255, np.uint8); q[..., 3] = bare(o[s, part], s, part, k, f[3], at) * 255; masks.append(Image.fromarray(q).filter(ImageFilter.GaussianBlur(.7)))
    return o, masks


def main():
    A = {s: np.array(Image.open(src('naru_' + s)).convert('RGBA')) for s in SETS}
    if (RAW / 'naru_plain_v2.png').exists(): # the redrawn leg kept a black rim where the sock was
        a = A['plain']; q = a[836 + 270:836 + 400, 627 + 70:627 + 200]; q[(q[..., :3].max(2) < 105) & (q[..., 3] > 0)] = 0
    if not (RAW / 'naru_plain_v2.png').exists(): # until the redraw arrives: one bare leg has a stray sock, painted over in skin colour
        a = A['plain']; x, y = int(2 * 313.5), 836; q = a[y + 270:y + 345, x + 88:x + 158].astype(float); q0 = q[..., :3]; sock = (q0[..., 0] > 225) & (q0[..., 2] > 178) & (q0[..., 0] - q0[..., 2] < 62); a[y + 270:y + 345, x + 88:x + 158, :3] = np.where(sock[..., None], q0 * [1.0, .885, .80], q0).clip(0, 255).astype(np.uint8)
    F = list(POOL.map(frame, [A] * 12, range(12))); names = ['head'] + [(s, p) for s in SETS for p in PARTS]
    if not (RAW / 'naru_lotus_v2.png').exists(): # until the redraw arrives: these gloves are bare hands, tinted pink
        for o, *_ in F: h = o['lotus', 'hands']; v = h[..., :3].astype(float); skin = v[..., 0] - v[..., 2] > 32; h[..., :3] = np.where(skin[..., None], v * [.99, .74, .86], v).astype(np.uint8)
    # where the head is in each frame, measured by the two eyes
    P = []
    for k, (_, e, head, _) in enumerate(F):
        if k == 2: P.append(None); continue
        ys, xs = np.where(e); m = (xs.min() + xs.max()) / 2; P.append([(xs[q].mean(), ys[q].mean()) for q in (xs < m, xs >= m)])
    top = lambda k: (np.where(F[k][2].any(0))[0][0], np.where(F[k][2].any(1))[0][0])
    dx, dy = np.subtract(top(2), top(0)); P[2] = [(x + dx, y + dy) for x, y in P[0]]
    ang = lambda p: float(np.arctan2(p[1][1] - p[0][1], p[1][0] - p[0][0])); heads = [[round((p[0][0] + p[1][0]) / 2, 1), round((p[0][1] + p[1][1]) / 2, 1), round(ang(p) - ang(P[0]), 3)] for p in P]
    layers = (RAW / 'head_base.png').exists() or '--layers' in sys.argv # heads in layers: nothing of the old hair may stay behind
    sm = (150, 200); sheet = Image.new('RGBA', (sm[0] * 12, sm[1] * len(SKIN_ROWS)))
    for k, (o, masks) in enumerate(POOL.map(finish, F, [A] * 12, range(12), heads, [layers] * 12)):
        F[k] = (o, *F[k][1:])
        for j, m in enumerate(masks): sheet.paste(m.resize(sm, Image.LANCZOS), (k * sm[0], j * sm[1]))
    sheet.save(OUT / 'naru_skin.webp', quality=70, method=6)
    lo = (200, 267); (OUT).mkdir(parents=True, exist_ok=True)
    for s in SETS:
        rows = [(s, p) for p in PARTS]; im = Image.new('RGBA', (lo[0] * 12, lo[1] * len(rows)))
        for j, n in enumerate(rows):
            for k in range(12): im.paste(Image.fromarray(F[k][0][n]).convert('RGBa').resize(lo, Image.LANCZOS).convert('RGBA'), (k * lo[0], j * lo[1]))
        im.save(OUT / f'naru_{s}.webp', quality=80, method=6)
    (OUT.parents[2] / 'src/data/naru.json').write_text(json.dumps({'heads': heads, 'skin': [f'{s}_{p}' for s, p in SKIN_ROWS]}) + '\n')
    hi = Image.new('RGBA', (CW * 10, CH * 5))
    for i, n in enumerate(names):
        for j, k in enumerate((0, 2)): q = i * 2 + j; hi.paste(Image.fromarray(F[k][0][n]), (q % 10 * CW, q // 10 * CH))
    hi.save(OUT / 'naru_big.webp', quality=84, method=6); return F


if __name__ == '__main__':
    with ProcessPoolExecutor(6) as POOL: main()
