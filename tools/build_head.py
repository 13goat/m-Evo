"""Cuts Naru's whole head (face, hair and ear in one drawing) out of the six painted sheets: eyes open and eyes shut.

Run from anywhere: python3 tools/build_head.py   (needs Pillow and numpy)
Reads Raw-Assets, never writes there. The head is the same on all six sheets and the clothes are not, so what most
sheets agree on is the head. Writes public/art/v4/head.webp: open, shut, and the hair alone of both, side by side,
in cells of 313x230 that lie on the top of the figure's first frame. The second row is the short-haired boy.
"""
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import build_naru as B

H = 230
BOY = 3.2, -115.2, 118 # pixels of a finished head in one figure unit, and where unit (0, 0) lies: Design/prototype-art-v0.15/templates/cell.json
# everything on the head that is not hair
FACE = [[(133, 133), (143, 124), (157, 110), (164, 95), (171, 103), (176, 116), (184, 119), (196, 113), (203, 109), (207, 88), (216, 92), (222, 110), (224, 120), (226, 140), (228, 154), (225, 165), (214, 174), (195, 181), (175, 181), (158, 178), (147, 172), (149, 158), (150, 155), (138, 146)], [(156, 176), (185, 180), (190, 200), (170, 206), (152, 196)], [(104, 158), (110, 152), (116, 172), (106, 169)]]
# neck, collar and shoulder below chin and curls, read by eye on the first frame; they belong to the body
BELOW = [(130, 194.4), (137.5, 192.8), (143.8, 191.2), (148.8, 186.9), (156.2, 185), (156.5, 179), (167.5, 180.8), (181, 181.3), (181, 187.8), (190, 188.8), (198.8, 191), (208.1, 196.3), (212, 197.5), (212, 230), (130, 230)]


def head(A, k, dx, dy):
    c = [B.cell(A[s], k).astype(int) for s in B.SETS]; d = np.sort(np.stack([np.abs(q[..., :3] - c[0][..., :3]).max(2) for q in c[1:]]), 0)[3]
    n = Image.new('L', (B.CW * 4, B.CH * 4), 0); ImageDraw.Draw(n).polygon([((x + dx) * 4, (y + dy) * 4) for x, y in BELOW], fill=255); n = np.array(n.resize((B.CW, B.CH), Image.LANCZOS)) / 255
    near = (B.X >= 131 + dx) & (B.X < 211 + dx) & (B.Y > 160 + dy) & (B.Y < 200 + dy); m = (c[0][..., 3] > 20) & (d < 40) & (B.Y < 212)
    m = np.where(near, n < .5, m & (n < .5)); m = ~B.grow(~B.grow(m, 3), 3) & (c[0][..., 3] > 0) & (n < .5); m = B.mask(B.comps(m, 500)[0]); m = B.grow(~B.grow(~m, 1), 1) & m # closed, without loose crumbs
    soft = np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))); inside = ~B.grow(~m, 1)
    im = c[0].astype(np.uint8).copy(); im[..., 3] = np.where(inside, im[..., 3], np.minimum(im[..., 3], np.where(m, soft, 0))); return Image.fromarray(im)


def main():
    A = {s: np.array(Image.open(B.src('naru_' + s)).convert('RGBA')) for s in B.SETS}; at = json.loads((B.OUT.parents[2] / 'src/data/naru.json').read_text())['heads']; sheet = Image.new('RGBA', (B.CW * 4, H * 2))
    f = Image.new('L', (B.CW * 3, B.CH * 3), 255); d = ImageDraw.Draw(f)
    for q in FACE: d.polygon([(x * 3, y * 3) for x, y in q], fill=0)
    f = np.array(f.resize((B.CW, B.CH), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1))) / 255
    for i, k in enumerate((0, 2)):
        im = Image.new('RGBA', (B.CW, B.CH)); dx, dy = round(at[k][0] - at[0][0]), round(at[k][1] - at[0][1]); im.paste(head(A, k, dx, dy), (-dx, -dy)); sheet.paste(im, (i * B.CW, 0))
        a = np.array(im); a[..., 3] = (a[..., 3] * f).astype(np.uint8); sheet.paste(Image.fromarray(a), ((i + 2) * B.CW, 0))
    k, ox, oy = BOY; boy = Image.open(B.RAW / 'head_boy_short.png').convert('RGBA') # second row: a head drawn on its own, already transparent
    for i in range(2):
        c = boy.crop((i * 768, 0, i * 768 + 768, 1024)).convert('RGBa').resize((round(768 / k), round(1024 / k)), Image.LANCZOS); sheet.paste(c.transform((B.CW, H), Image.AFFINE, (1, 0, ox / k, 0, 1, oy / k), Image.BICUBIC).convert('RGBA'), (i * B.CW, H))
    sheet.save(B.OUT / 'head.webp', quality=90, method=6)


if __name__ == '__main__': main()
