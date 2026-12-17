"""
The preloader's sun: a tall strip of frames (public/plates/preload-pics.png, stacked top to bottom,
one pixel per dot): the three pictures played after the site's own mark, each cut out in its own
shape, all three the owner's: a brain seen from above, a leaf skeleton stood upright and a brain
drawn as a circuit. Atkinson-dithered in the site's three tones on the sage; around each shape it is
clear.

  python sun.py <folder with brain-top.jpg, circuit.png, leaf.png> <public/plates>
"""
import sys

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC, OUT = sys.argv[1], sys.argv[2]
W, H = 208, 237  # the mark's proportions (viewBox 0 0 568 647)

SAGE, PALE, WHITE = (111, 143, 121), (180, 200, 185), (255, 255, 255)



def atkinson(tone):
    """tone 0..1 -> levels 0 (sage), 1 (light green), 2 (white)"""
    t = tone.astype(np.float32) * 2
    h, w = t.shape
    out = np.zeros((h, w), np.uint8)
    for y in range(h):
        for x in range(w):
            old = t[y, x]
            new = min(2, max(0, round(old)))
            out[y, x] = new
            e = (old - new) / 8
            for dx, dy in ((1, 0), (2, 0), (-1, 1), (0, 1), (1, 1), (0, 2)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and yy < h:
                    t[yy, xx] += e
    return out


def fit(rgba, margin=8):
    """an RGBA cut-out, scaled to sit whole in the frame, centred"""
    im = Image.fromarray(rgba, "RGBA")
    s = min((W - 2 * margin) / im.width, (H - 2 * margin) / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    out.alpha_composite(im, ((W - im.width) // 2, (H - im.height) // 2))
    a = np.asarray(out).astype(np.float32) / 255
    return a[..., :3], a[..., 3] > 0.5


def cut_dark_ground(name, thresh):
    """a picture on a dark ground: everything clearly lighter than it, holes filled"""
    rgb = np.asarray(Image.open(f"{SRC}/{name}").convert("RGB"))
    g = rgb.astype(np.float32).mean(-1) / 255
    m = nd.binary_fill_holes(nd.binary_closing(g > thresh, iterations=3))
    lab, n = nd.label(m)
    m = lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1)))
    m = nd.binary_opening(m, iterations=2)
    ys, xs = np.nonzero(m)
    box = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    return np.dstack([rgb, m * 255]).astype(np.uint8)[box]


def tone(rgb, lo, hi, gamma=1.0):
    g = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    return np.clip((g - lo) / (hi - lo), 0, 1) ** gamma


def frame(levels, solid):
    """levels: 0/1/2 per pixel; solid: what is not see-through"""
    rgb = np.array([SAGE, PALE, WHITE], np.uint8)[levels]
    return np.dstack([rgb, np.where(solid, 255, 0).astype(np.uint8)])


# the brain from above, in false colour on black: every fold light whatever its colour, the grooves dark
brain_rgb, brain_in = fit(cut_dark_ground("brain-top.jpg", 0.12), margin=4)
brain = atkinson(np.where(brain_in, tone(brain_rgb.max(-1, keepdims=True).repeat(3, -1), 0.38, 0.9, 1.25), 0))
brain = np.where(brain_in & ~nd.binary_erosion(brain_in, iterations=1), 2, brain)

# the brain drawn as a circuit, black lines on white: the lines turn white, a little thickened so they
# hold together this small; the faint grey behind them drops out
g = np.asarray(Image.open(f"{SRC}/circuit.png").convert("L"))
lines = nd.binary_dilation(g < 128, iterations=1)
ys, xs = np.nonzero(lines)
lines = lines[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
ink = np.repeat((lines * 255).astype(np.uint8)[..., None], 3, -1)
circuit_rgb, circuit_box = fit(np.dstack([ink, np.full(lines.shape, 255, np.uint8)]), margin=6)
circuit = atkinson(np.where(circuit_box, tone(circuit_rgb, 0.15, 0.7), 0))
circuit_in = circuit > 0

# the leaf skeleton, cut off its grey checkered ground by colour, stood upright on its midrib
img = np.asarray(Image.open(f"{SRC}/leaf.png").convert("RGB"))
sat = cv2.cvtColor(img, cv2.COLOR_RGB2HSV)[..., 1]
m = nd.binary_fill_holes(nd.binary_closing(sat > 40, iterations=2))
lab, n = nd.label(m)
m = nd.binary_opening(lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1))), iterations=1)
leaf = Image.fromarray(np.dstack([img, m * 255]).astype(np.uint8), "RGBA")
base, tip = (235, 515), (590, 112)  # where the stalk meets the blade, and the tip
leaf = leaf.rotate(np.degrees(np.arctan2(tip[0] - base[0], base[1] - tip[1])), expand=True, resample=Image.BICUBIC)
leaf = leaf.crop(leaf.getbbox())
leaf_rgb, leaf_in = fit(np.asarray(leaf), margin=6)
# the veins light, the thin skin between them a faint light green
veins = 1 - tone(leaf_rgb, 0.25, 0.85)
leaf_lv = atkinson(np.where(leaf_in, np.clip(veins * 1.15 + 0.12, 0, 1), 0))
leaf_lv = np.where(leaf_in & ~nd.binary_erosion(leaf_in, iterations=1), 2, leaf_lv)

frames = [frame(brain, brain_in), frame(leaf_lv, leaf_in), frame(circuit, circuit_in)]
Image.fromarray(np.concatenate(frames, 0), "RGBA").save(f"{OUT}/preload-pics.png", optimize=True)
print("frames", len(frames), "size", W, H)
