"""python3 compose.py <orca.png> <out dir> : trims the orca and makes the breath it blows. The page places both."""
import sys, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]
im = Image.open(src).convert("RGBA"); w, h = im.size; im = im.crop((int(w * .14), int(h * .24), int(w * .95), int(h * .70))); im.save(f"{out}/sea-orca.webp", quality=88, method=6, alpha_quality=95)
W, H = 220, 260; r = np.random.default_rng(4); a = np.zeros((H, W)); Y, X = np.mgrid[0:H, 0:W]
for i in range(420):                                            # a bushy plume: narrow at the blowhole, wide and thin above
    t = r.random() ** .7; x = W * .5 + r.normal() * (4 + 44 * t ** 1.3) - 26 * t * t; y = H - 8 - t * (H - 60) + r.normal() * 5; s = 3 + 15 * t * r.uniform(.4, 1.1)
    a += np.exp(-((X - x) ** 2 + (Y - y) ** 2) / (2 * s * s)) * r.uniform(.05, .17) * (1.15 - t)
for i in range(240):                                            # drops
    t = r.random(); x = W * .5 + r.normal() * (5 + 50 * t) - 22 * t * t; y = H - 8 - t * (H - 40); s = r.uniform(.5, 1.1); a += np.exp(-((X - x) ** 2 + (Y - y) ** 2) / (2 * s * s)) * r.uniform(.2, .7) * (1.1 - t)
a = np.clip(a * .34, 0, .8) * np.clip(np.minimum(X, W - 1 - X) / 40, 0, 1) * np.clip(Y / 40, 0, 1); Image.fromarray(np.dstack([np.full((H, W), 250), np.full((H, W), 248), np.full((H, W), 246), a * 255]).astype("uint8"), "RGBA").save(f"{out}/sea-breath.webp", quality=80, method=6)
