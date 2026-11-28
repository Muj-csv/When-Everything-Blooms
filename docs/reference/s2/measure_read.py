"""Player readability numbers from the s2-read-* stills (run after capture_s2.py):  python3 -I docs/reference/s2/measure_read.py
For each ground tile: the player mask = pixels that differ from the ground-only still (noactor). Reports the WCAG contrast of
(a) the outer edge ring (the pixels a thumb-sized glance finds first) and (b) the silhouette median, vs the ground behind them."""
import os
import numpy as np
from PIL import Image

OUT = os.path.dirname(os.path.abspath(__file__))
GROUNDS = ["grass", "tilled soil", "snow", "red roof", "grey stone"]


def lum(a):
    c = a / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]


def cr(a, b):
    la, lb = lum(a), lum(b)
    return (np.maximum(la, lb) + 0.05) / (np.minimum(la, lb) + 0.05)


def load(n):
    return np.asarray(Image.open(os.path.join(OUT, n)).convert("RGB")).astype(float)


def hexs(c):
    return "#%02x%02x%02x" % tuple(int(round(v)) for v in c)


def mode(px):
    vals, counts = np.unique(px.astype(int), axis=0, return_counts=True)
    return vals[np.argmax(counts)].astype(float)


def clusters(diff):
    ys, xs = np.nonzero(diff)
    order = np.argsort(xs)
    cuts = np.nonzero(np.diff(xs[order]) > 40)[0]
    out = []
    for g in np.split(order, cuts + 1):
        m = np.zeros_like(diff)
        m[ys[g], xs[g]] = True
        out.append(m)
    return out


def main():
    ground = load("s2-read-ground-z12.png")
    v2 = load("s2-read-nohalo-z12.png")
    v3 = load("s2-read-z12.png")
    d2 = np.abs(v2 - ground).sum(axis=2) > 24
    d3 = np.abs(v3 - ground).sum(axis=2) > 24
    d2[412:, :] = d3[412:, :] = False
    print("%-12s %-8s | v2 body | v2 edge(ink) | v3 body | v3 edge best (ink / halo)" % ("ground", "px"))
    for m2, m3, label in zip(clusters(d2), clusters(d3), GROUNDS):
        g = mode(ground[m3])
        body2 = np.median(cr(v2[m2], ground[m2]))
        body3 = np.median(cr(v3[m3], ground[m3]))
        dark = m2 & (lum(v2) < 0.03)
        ink = mode(v2[dark])
        ring = m3 & ~m2
        halo = mode(v3[ring & (lum(v3) > 0.5)])
        ci, ch = cr(ink, g), cr(halo, g)
        print("%-12s %s | %.2f | %.2f | %.2f | %.2f (%.2f / %.2f)  ink %s halo %s" % (label, hexs(g), body2, ci, body3, max(ci, ch), ci, ch, hexs(ink), hexs(halo)))


if __name__ == "__main__":
    main()
