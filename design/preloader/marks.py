"""
The preloader's mark in eighteen treatments (public/plates/preload-marks.png, frames stacked top to
bottom), after a reference the owner sent: one logo flicking through ways of being drawn. Each frame
is our mark, white and light green, clear around it, so the sage shows through. The solid mark that
opens every round is the real SVG, not a frame here.

The frame is the mark's viewBox grown by a tenth on every side, so outlines and textures that reach
past the solid shape still fit, and the mark itself sits exactly where the SVG draws it.

  python marks.py
"""
import math
import re
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/plates/preload-marks.png"
TSX = (ROOT / "src/components/logo-mark.tsx").read_text(encoding="utf-8")
D = re.search(r"const MARK = `([^`]+)`", TSX).group(1)
VW, VH = map(float, re.search(r'MARK_VIEWBOX = "0 0 ([\d.]+) ([\d.]+)"', TSX).groups())

PAD = 0.1
OW, OH = 206, 236  # two pixels per css pixel of the preloader's box
SS = 4  # drawn this much larger, then reduced
W, H = OW * SS, OH * SS
K = min(W / (VW * (1 + 2 * PAD)), H / (VH * (1 + 2 * PAD)))
OX, OY = (W - VW * K) / 2, (H - VH * K) / 2
SW = 64 * K  # the width of the mark's strokes

WHITE, PALE = (255, 255, 255), (180, 200, 185)
rng = np.random.default_rng(7)


# ---------------------------------------------------------------- the mark's geometry

POLYS = [
    [(OX + x * K, OY + y * K) for x, y in (map(float, q.split()) for q in seg.rstrip("Z").split("L"))]
    for seg in D.split("M")[1:]
]


def blank():
    im = Image.new("L", (W, H), 0)
    return im, ImageDraw.Draw(im)


def silhouette():
    im, d = blank()
    for p in POLYS:
        d.polygon(p, fill=255)
    return np.asarray(im) > 127


SIL = silhouette()


def grow(mask, r):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(r) + 1, 2 * int(r) + 1))
    return cv2.dilate(mask.astype(np.uint8), k) > 0


def shrink(mask, r):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(r) + 1, 2 * int(r) + 1))
    return cv2.erode(mask.astype(np.uint8), k) > 0


FAT = grow(SIL, 0.12 * SW)


def contours(mask):
    cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    return [c[:, 0, :].astype(np.float32) for c in cs if len(c) > 20]


def skeleton_branches():
    """the strokes' centre lines, as ordered pixel paths between ends and joins, spurs pruned"""
    sk = skeletonize(SIL)
    pts = set(zip(*np.nonzero(sk)))

    def nbrs(p):
        y, x = p
        return [(y + a, x + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and (y + a, x + b) in pts]

    for _ in range(3):
        deg = {p: len(nbrs(p)) for p in pts}
        nodes = {p for p, n in deg.items() if n != 2}
        seen, out = set(), []
        for n in nodes:
            for q in nbrs(n):
                if (n, q) in seen:
                    continue
                path, prev, cur = [n, q], n, q
                seen |= {(n, q), (q, n)}
                while cur not in nodes:
                    nx = [r for r in nbrs(cur) if r != prev and (cur, r) not in seen]
                    if not nx:
                        break
                    seen |= {(cur, nx[0]), (nx[0], cur)}
                    path.append(nx[0])
                    prev, cur = cur, nx[0]
                out.append(path)
        spurs = [b for b in out if len(b) < 0.6 * SW and (deg[b[0]] == 1 or deg[b[-1]] == 1)]
        if not spurs:
            break
        for b in spurs:
            for p in b:
                if deg.get(p, 0) <= 2 or p in (b[0], b[-1]) and deg[p] == 1:
                    pts.discard(p)
    ends = [(x, y) for (y, x), n in deg.items() if n == 1]
    lines = []
    for b in out:
        if len(b) < 4:
            continue
        a = np.array([(x, y) for y, x in b], np.float32)
        lines.append(cv2.approxPolyDP(a, 2.5 * SS, False)[:, 0, :])
    return lines, ends


LINES, ENDS = skeleton_branches()


def dedupe(points, r):
    kept = []
    for p in points:
        if all(math.dist(p, q) > r for q in kept):
            kept.append(tuple(map(float, p)))
    return kept


NODES = dedupe(ENDS + [tuple(v) for line in LINES for v in line], 0.95 * SW)


def walk(poly, step, closed=False):
    """points every `step` along a polyline, with the direction there"""
    p = np.asarray(poly, np.float32)
    if closed:
        p = np.vstack([p, p[:1]])
    seg = np.diff(p, axis=0)
    ln = np.hypot(seg[:, 0], seg[:, 1])
    cum = np.concatenate([[0], np.cumsum(ln)])
    out = []
    for s in np.arange(0, cum[-1], step):
        i = min(np.searchsorted(cum, s, "right") - 1, len(seg) - 1)
        t = (s - cum[i]) / max(ln[i], 1e-6)
        out.append((p[i] + seg[i] * t, seg[i] / max(ln[i], 1e-6)))
    return out


def dashes(poly, dash, gap, closed=False):
    pts = walk(poly, max(1.0, SS * 0.75), closed)
    out, cur, s, on = [], [], 0.0, True
    for q, _ in pts:
        cur.append(tuple(q))
        s += SS * 0.75
        if s >= (dash if on else gap):
            if on and len(cur) > 1:
                out.append(cur)
            cur, s, on = [tuple(q)], 0.0, not on
    if on and len(cur) > 1:
        out.append(cur)
    return out


def line(d, pts, w):
    pts = [tuple(map(float, q)) for q in pts]
    if len(pts) > 1:
        d.line(pts, fill=255, width=max(1, int(round(w))), joint="curve")
    for x, y in (pts[0], pts[-1]):
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)


def ring(d, x, y, r, w):
    d.ellipse([x - r, y - r, x + r, y + r], outline=255, width=max(1, int(round(w))))


def disc(d, x, y, r):
    d.ellipse([x - r, y - r, x + r, y + r], fill=255)


def arr(im):
    return np.asarray(im) > 127


def clip(im, mask):
    return arr(im) & mask


# ---------------------------------------------------------------- the treatments: (white, pale)


def beads():
    """the mark strung as round beads along its strokes"""
    w, dw = blank()
    p, dp = blank()
    r = 0.5 * SW
    for ln in LINES:
        for q, _ in walk(ln, 1.75 * r):
            rr = r * rng.uniform(0.85, 1.1)
            disc(dw, q[0], q[1], rr)
            disc(dp, q[0] - rr * 0.25, q[1] - rr * 0.25, rr * 0.35)
    for x, y in ENDS:
        disc(dw, x, y, r)
    wm = arr(w)
    return wm & ~arr(p), wm & arr(p)


def broken():
    """the outline, thick, in pieces"""
    w, d = blank()
    for c in contours(grow(SIL, 0.12 * SW)):
        for seg in dashes(c, 1.9 * SW, 0.45 * SW, closed=True):
            line(d, seg, 0.3 * SW)
    return arr(w), None


def sketch():
    """the outline traced over and over by a loose hand, little loops at the ends"""
    w, d = blank()
    for c in contours(SIL):
        n = len(c)
        s = np.arange(n) / n * 2 * math.pi
        for _ in range(3):
            a = 0.1 * SW
            off = sum(np.sin(s * f + rng.uniform(0, 6.3)) * a / f ** 0.5 for f in (3, 7, 13))
            nrm = np.gradient(c, axis=0)[:, ::-1] * [1, -1]
            nrm /= np.maximum(np.hypot(*nrm.T), 1e-6)[:, None]
            q = c + nrm * off[:, None]
            line(d, list(q[:: SS]) + [q[0]], 0.09 * SW)
    for x, y in ENDS:
        for _ in range(2):
            ring(d, x + rng.normal(0, 0.08 * SW), y + rng.normal(0, 0.08 * SW), 0.42 * SW, 0.085 * SW)
    return arr(w), None


def scribble():
    """filled in with quick heavy zigzags"""
    w, d = blank()
    ys, xs = np.nonzero(FAT)
    for _ in range(220):
        i = rng.integers(len(xs))
        cx, cy = xs[i], ys[i]
        th = rng.uniform(0, math.pi)
        u, v = np.array([math.cos(th), math.sin(th)]), np.array([-math.sin(th), math.cos(th)])
        pts = [np.array([cx, cy]) + u * (t - 1.5) * 0.45 * SW + v * (0.55 if t % 2 else -0.55) * SW for t in range(4)]
        line(d, pts, 0.15 * SW)
    return clip(w, grow(SIL, 0.06 * SW)), None


def hatch():
    """filled in with fast parallel strokes"""
    w, d = blank()
    step = 0.21 * SW
    for c in np.arange(-H, W + H, step):
        j = rng.normal(0, 0.05 * SW)
        a = (c + j, 0)
        b = (c + j - H * 0.6 + rng.normal(0, 0.1 * SW), H)
        line(d, [a, b], 0.085 * SW)
    return clip(w, FAT), None


def pads():
    """solid, every stroke end opened into a ring"""
    w, d = blank()
    m = grow(SIL, 0.1 * SW)
    h, dh = blank()
    for x, y in ENDS:
        disc(dh, x, y, 0.33 * SW)
    return m & ~arr(h), None


def wire():
    """drawn as a wire frame: straight hairlines between little circles"""
    w, d = blank()
    for ln in LINES:
        line(d, ln, 0.085 * SW)
    for x, y in NODES:
        ring(d, x, y, 0.24 * SW, 0.085 * SW)
        if rng.random() < 0.5:
            ring(d, x + rng.normal(0, 0.07 * SW), y + rng.normal(0, 0.07 * SW), 0.27 * SW, 0.07 * SW)
    return arr(w), None


def grain():
    """filled with the site's own dither, white and light green drifting across it"""
    m = cv2.resize(FAT.astype(np.float32), (OW, OH), interpolation=cv2.INTER_AREA) > 0.5
    noise = np.asarray(Image.open(ROOT / "public/plates/blue-noise.png").convert("L"), np.float32) / 255
    tile = np.tile(noise, (OH // noise.shape[0] + 1, OW // noise.shape[1] + 1))[:OH, :OW]
    yy, xx = np.mgrid[0:OH, 0:OW] / OW
    tone = 0.55 + 0.4 * np.sin(xx * 5.0 + yy * 3.0) * np.cos(yy * 4.0 - 1.0)
    lv = np.where(tone * 2 > tile + 1, 2, np.where(tone * 2 > tile, 1, 0))
    big = lambda a: np.kron(a, np.ones((SS, SS), bool))
    return big(m & (lv == 2)), big(m & (lv == 1))


def binary():
    """ones and noughts in little squares at the joints, hairlines between"""
    w, d = blank()
    for ln in LINES:
        line(d, ln, 0.085 * SW)
    g, dg = blank()
    s = 0.4 * SW
    font = ImageFont.truetype("consolab.ttf", int(0.62 * SW))
    for x, y in NODES:
        d.rounded_rectangle([x - s, y - s, x + s, y + s], radius=0.08 * SW, fill=255)
        dg.text((x, y), str(rng.integers(2)), fill=255, font=font, anchor="mm")
    return arr(w) & ~arr(g), None


def spots():
    """a heavy outline with round spots inside"""
    w, d = blank()
    outer = grow(SIL, 0.3 * SW)
    band = outer & ~shrink(outer, 0.2 * SW)
    for ln in LINES:
        for q, _ in walk(ln, 1.6 * SW)[1::]:
            if rng.random() < 0.8:
                disc(d, q[0], q[1], 0.24 * SW)
    return band | arr(w), None


def fade():
    """an outline, the inside drawn in falling light-green strokes, fewer toward the top"""
    outer = grow(SIL, 0.25 * SW)
    band = outer & ~shrink(outer, 0.14 * SW)
    p, d = blank()
    top, bottom = np.nonzero(outer.any(1))[0][[0, -1]]
    for x in np.arange(0, W, 0.26 * SW):
        y = top
        while y < bottom:
            ln = rng.uniform(0.3, 0.9) * SW
            keep = (y - top) / (bottom - top)
            if rng.random() < 0.15 + 0.85 * keep:
                line(d, [(x, y), (x, y + ln)], 0.06 * SW)
            y += ln + 0.2 * SW
    return band, clip(p, shrink(outer, 0.24 * SW))


def drafted():
    """drawn like a plan: two outlines, the centre lines, circles at the ends"""
    w, d = blank()
    for r in (0.08, 0.36):
        for c in contours(grow(SIL, r * SW)):
            line(d, list(c[:: SS]) + [c[0]], 0.08 * SW)
    for x, y in ENDS:
        ring(d, x, y, 0.3 * SW, 0.08 * SW)
        ring(d, x, y, 0.14 * SW, 0.08 * SW)
    p, dp = blank()
    for ln in LINES:
        for seg in dashes(ln, 0.3 * SW, 0.18 * SW):
            line(dp, seg, 0.07 * SW)
    return arr(w), arr(p)


def bricks():
    """laid in rows of rounded bricks"""
    w, d = blank()
    m = grow(SIL, 0.12 * SW)
    hgt, gap, ln = 0.25 * SW, 0.09 * SW, 0.62 * SW
    for row, y in enumerate(np.arange(0, H, hgt + gap)):
        for x in np.arange(-ln + (row % 2) * ln / 2, W, ln + gap):
            cx, cy = int(x + ln / 2), int(y + hgt / 2)
            if 0 <= cx < W and 0 <= cy < H and m[cy, cx]:
                d.rounded_rectangle([x, y, x + ln, y + hgt], radius=hgt / 2.5, fill=255)
    return arr(w), None


def hexes():
    """tiled in hexagons, a few light, a few missing"""
    w, dw = blank()
    p, dp = blank()
    m = grow(SIL, 0.12 * SW)
    r = 0.27 * SW
    dx, dy = math.sqrt(3) * r, 1.5 * r
    for j, y in enumerate(np.arange(0, H + dy, dy)):
        for x in np.arange((j % 2) * dx / 2, W + dx, dx):
            if 0 <= int(x) < W and 0 <= int(y) < H and m[int(y), int(x)]:
                u = rng.random()
                if u < 0.06:
                    continue
                hexa = [(x + r * 0.9 * math.cos(math.pi / 6 + a * math.pi / 3), y + r * 0.9 * math.sin(math.pi / 6 + a * math.pi / 3)) for a in range(6)]
                (dp if u < 0.16 else dw).polygon(hexa, fill=255)
    return arr(w), arr(p)


def brush():
    """the outline in one rough brush stroke, swelling and thinning"""
    w, d = blank()
    for c in contours(grow(SIL, 0.18 * SW)):
        n = len(c)
        s = np.arange(n) / n * 2 * math.pi
        th = 0.13 * SW * (1 + 0.7 * sum(np.sin(s * f + rng.uniform(0, 6.3)) / f ** 0.3 for f in (5, 11, 23)) / 2.2)
        for i in range(0, n, max(1, SS // 2)):
            disc(d, c[i, 0], c[i, 1], max(0.03 * SW, th[i]))
    return arr(w), None


def needles():
    """bristling with short strokes that stand out from the shape"""
    w, d = blank()
    dist = cv2.distanceTransform((~grow(SIL, 0.05 * SW)).astype(np.uint8), cv2.DIST_L2, 5)
    gy, gx = np.gradient(cv2.GaussianBlur(dist, (0, 0), SW * 0.3))
    reach = grow(SIL, 0.2 * SW)
    st = 0.24 * SW
    for y in np.arange(0, H, st):
        for x in np.arange(0, W, st):
            x2, y2 = int(x + rng.uniform(0, st)), int(y + rng.uniform(0, st))
            if not (0 <= x2 < W and 0 <= y2 < H and reach[y2, x2]):
                continue
            a = math.atan2(gy[y2, x2], gx[y2, x2]) + rng.normal(0, 0.35)
            if not (gx[y2, x2] or gy[y2, x2]):
                a = rng.uniform(0, math.pi)
            ln = rng.uniform(0.28, 0.42) * SW
            line(d, [(x2 - math.cos(a) * ln / 2, y2 - math.sin(a) * ln / 2), (x2 + math.cos(a) * ln / 2, y2 + math.sin(a) * ln / 2)], 0.085 * SW)
    return arr(w), None


def scan():
    """cut into thin scan lines, a few slipping sideways, a few stray"""
    w, dw = blank()
    p, dp = blank()
    m = grow(SIL, 0.1 * SW)
    pitch = 0.17 * SW
    top = np.nonzero(m.any(1))[0][0]
    for y in np.arange(0, H, pitch):
        row = m[int(y)]
        shift = rng.normal(0, 0.45 * SW) if rng.random() < 0.14 else 0
        dd = dp if rng.random() < 0.25 else dw
        xs = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(np.int8), [0]])))
        for a, b in zip(xs[::2], xs[1::2]):
            dd.rectangle([a + shift, y, b + shift, y + 0.085 * SW], fill=255)
    for _ in range(3):
        y = top - rng.uniform(0.3, 1.2) * SW
        a = rng.uniform(0.15, 0.5) * W
        dp.rectangle([a, y, a + rng.uniform(0.15, 0.4) * W, y + 0.07 * SW], fill=255)
    return arr(w), arr(p)


def print_():
    """faint, set in rows of tiny type"""
    p, d = blank()
    m = grow(SIL, 0.1 * SW)
    rowh = 0.15 * SW
    for y in np.arange(0, H, rowh):
        x = rng.uniform(0, 0.2 * SW)
        while x < W:
            ln = rng.uniform(0.08, 0.32) * SW
            d.rectangle([x, y, x + ln, y + 0.085 * SW], fill=255)
            x += ln + 0.06 * SW
    return None, clip(p, m)


# the order of the reference, beginning just after its solid frame (the SVG plays that one)
FRAMES = [print_, beads, broken, sketch, scribble, hatch, pads, wire, grain, binary, spots, fade, drafted, bricks, hexes, brush, needles, scan]


def render(white, pale):
    z = np.zeros((H, W), bool)
    white = z if white is None else white
    pale = (z if pale is None else pale) & ~white
    rgba = np.zeros((H, W, 4), np.uint8)
    rgba[pale] = (*PALE, 255)
    rgba[white] = (*WHITE, 255)
    return Image.fromarray(rgba, "RGBA").resize((OW, OH), Image.LANCZOS)


frames = [render(*f()) for f in FRAMES]
strip = Image.new("RGBA", (OW, OH * len(frames)))
for i, f in enumerate(frames):
    strip.paste(f, (0, i * OH))
strip.quantize(colors=24, method=Image.Quantize.FASTOCTREE).save(OUT, optimize=True)  # two inks and their soft edges
print("frames", len(frames), "size", OW, OH, "bytes", OUT.stat().st_size)
