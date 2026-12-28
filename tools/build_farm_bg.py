"""Makes public/art/farm.webp (the farm ground) from the prototype's bg2.webp: its tree line and hedge stay, the middle becomes clean grass.
Usage: python3 tools/build_farm_bg.py <path to bg2.webp> public/art/farm.webp"""
import random, sys
from PIL import Image, ImageDraw, ImageFilter
src = Image.open(sys.argv[1]).convert('RGB'); random.seed(4); W, H = 1500, 793; X0 = 1883
CLEAN = [(1000, 195, 1130, 255), (420, 230, 560, 290), (830, 300, 960, 350), (1240, 470, 1400, 520)]
sample = [src.crop(b).resize((1, 1), Image.BOX).getpixel((0, 0)) for b in CLEAN]
out = Image.new('RGB', (W, H), tuple(sum(c) // len(c) for c in zip(*sample)))
for _ in range(900):
    x0, y0, x1, y1 = random.choice(CLEAN); w, h = x1 - x0, y1 - y0
    p = src.crop((x0, y0, x1, y1)); p = p.transpose(Image.FLIP_LEFT_RIGHT) if random.random() < .5 else p
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).ellipse((w * .12, h * .12, w * .88, h * .88), fill=220); m = m.filter(ImageFilter.GaussianBlur(9))
    out.paste(p, (random.randint(-60, W - 40), random.randint(60, H - 80)), m)
def strip(y0, y1, fade_top, fade_bot):
    s = src.crop((X0, y0, X0 + W, y1)); m = Image.new('L', s.size, 255); d = ImageDraw.Draw(m); h = y1 - y0
    for y in range(h):
        a = 255
        if fade_top: a = min(a, int(255 * y / fade_top))
        if fade_bot: a = min(a, int(255 * (h - 1 - y) / fade_bot))
        d.line((0, y, W, y), fill=a)
    out.paste(s, (0, y0), m)
strip(0, 150, 0, 40); strip(640, H, 34, 0)
# the source hedge has two bare patches of path: turn those pixels back into grass
px = out.load(); grass = out.copy().load()
for x in range(W):
    for y in range(630, 725):
        r, g, b = px[x, y]
        if r > 175 and 18 < r - g < 80 and g - b > 15 and b > 95 and (680 < x < 850 or x > 1385): px[x, y] = grass[x, y - 210]
out.save(sys.argv[2], quality=82, method=6)
