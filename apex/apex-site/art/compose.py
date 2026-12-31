"""Puts the ibex on a ledge in front of a rendered scene.
   python3 compose.py <scene.png> <ibex.png> <out> x y height [face] : x,y are where the feet stand, as parts of the picture."""
import sys, numpy as np
from PIL import Image, ImageFilter
src, ib, out, x, y, h = sys.argv[1:7]; x, y, h = float(x), float(y), float(h); flip = sys.argv[7:8] == ["right"]
im = Image.open(src).convert("RGB"); W, H = im.size; rng = np.random.default_rng(7)
def noise1(n, oct, seed):
    r = np.random.default_rng(seed); o = np.zeros(n); a = 1
    for k in range(oct):
        m = 3 * 2 ** k + 1; p = r.uniform(-1, 1, m); t = np.linspace(0, m - 1, n); i = np.minimum(t.astype(int), m - 2); f = t - i
        o += a * (p[i] * (1 - f) + p[i + 1] * f); a *= .5
    return o
def noise2(w, h, oct, seed, sx=6):
    r = np.random.default_rng(seed); o = np.zeros((h, w)); a = 1
    for k in range(oct):
        g = Image.fromarray(r.uniform(-1, 1, (int(sx * 2 ** k * h / w) + 2, sx * 2 ** k + 2)).astype("f4")); o += a * np.asarray(g.resize((w, h), Image.BICUBIC)); a *= .55
    return o
s = H * h; u = (np.arange(W) - x * W) / s                       # the ledge is measured in ibexes
top = y * H + s * (.012 * noise1(W, 9, 3) * 2 + np.where(u < -.75, np.clip(-.75 - u, 0, None) ** 1.25 * 1.5, 0) + np.where(u > .8, np.clip(u - .8, 0, None) ** 1.4 * .62, 0))
flat = np.clip(1 - np.abs(u) / .9, 0, 1); top = top + s * (.13 * noise1(W, 8, 11) + .05 * noise1(W, 10, 21)) * (1 - np.minimum(1, flat * 2.2)) + s * .012 * noise1(W, 10, 31)
Y = np.arange(H)[:, None]; d = (Y - top[None]) / s
n = noise2(W, H, 9, 5, 9); n2 = noise2(W, H, 8, 9, 14); gy, gx = np.gradient(n * .6 + n2 * .5); lit = np.clip((-gy * 1.0 + (gx if flip else -gx) * .8) * s * .05, -1, 1)
base = np.array([30, 21, 17]); warm = np.array([214, 132, 70])
rim = np.exp(-np.clip(d, 0, None) * 26)[..., None] * (.35 + .65 * np.clip(.5 + n[..., None] * .8, 0, 1)); tex = np.clip(.5 + .5 * lit, 0, 1)[..., None]
rock = base * (.55 + .9 * tex) + warm * (rim * .38 + np.clip(lit, 0, 1)[..., None] * .20 * np.exp(-np.clip(d, 0, None) * 2.2)[..., None])
a = np.clip(d * s / 1.6, 0, 1)[..., None]; bg = np.asarray(im).astype(float)
pic = Image.fromarray(np.clip(bg * (1 - a) + rock * a, 0, 255).astype("uint8"))
g = Image.open(ib).convert("RGBA"); g = g.crop(g.getbbox()); g = g.transpose(Image.FLIP_LEFT_RIGHT) if flip else g
g = g.resize((int(g.width * s / g.height), int(s)), Image.LANCZOS); px, py = int(x * W - g.width * .5), int(np.median(top[int(x * W - s * .3):int(x * W + s * .3)]) - s + s * .02)
glow = Image.new("RGBA", pic.size, (255, 190, 110, 0)); m = Image.new("L", pic.size); m.paste(g.getchannel("A"), (px, py)); glow.putalpha(m.filter(ImageFilter.GaussianBlur(s * .03)).point(lambda v: int(v * .35)))
pic = Image.alpha_composite(pic.convert("RGBA"), glow); pic.alpha_composite(g, (px, py)); pic.convert("RGB").save(out, quality=88, method=6) if out.endswith("webp") else pic.convert("RGB").save(out)
