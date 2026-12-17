"""
The preloader's sun: a tall strip of frames (public/plates/preload-sun.png, stacked top to bottom,
one pixel per dot). The whole Bineural mark, braces and star, alternates with three pictures on
their own, each cut out in its own shape: a brain (the owner's scan), an orchid (the owner's) and a
pair of kidney beans facing each other like two halves of a brain (one bean from "Red kidney beans
2024-11-27", Wikimedia Commons, CC0, cut out and mirrored). Atkinson-dithered in the site's three
tones on the sage; around each shape it is clear.

  python sun.py <folder with brain.jpg, orchid.png, beans.jpg> <public/plates>
"""
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

SRC, OUT = sys.argv[1], sys.argv[2]
W, H = 208, 224  # half the mark's viewBox (416 x 448)
X0, Y0, K = 302, 272, 0.5
SS = 4  # drawn this much larger, then reduced, for clean edges

SAGE, PALE, WHITE = (111, 143, 121), (180, 200, 185), (255, 255, 255)


def path(d):
    return [[tuple(map(float, q.split())) for q in seg.split("L")] for seg in d.split("M")[1:]]


LEFT = path("M435 306L434 318L427 330L395 342L386 354L384 366L384 390L377 402L349 414L338 426L335 438L335 558L338 570L347 582L376 594L383 606L384 630L387 642L397 654L427 666L432 678L433 686")[0]
RIGHT = path("M584 306L585 318L592 330L624 342L633 354L635 366L635 390L642 402L670 414L681 426L684 438L684 558L681 570L672 582L643 594L636 606L635 630L632 642L622 654L592 666L587 678L586 686")[0]
ARMS = path("M405 447L442 447L470 458M462 392L462 430L470 458M405 553L442 553L470 542M462 608L462 570L470 542"
            "M615 447L578 447L550 458M558 392L558 430L550 458M615 553L578 553L550 542M558 608L558 570L550 542")
SPOKES = path("M470 458L510 500L550 458M470 542L510 500L550 542")
ENDS = [(435, 306), (433, 686), (584, 306), (586, 686)]


def to_px(p):
    return ((p[0] - X0) * K * SS, (p[1] - Y0) * K * SS)


def stroke(draw, line, width):
    q = [to_px(p) for p in line]
    w = width * K * SS
    draw.line(q, fill=255, width=int(round(w)), joint="curve")
    for x, y in (q[0], q[-1]):
        draw.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)


def mask(parts):
    im = Image.new("L", (W * SS, H * SS), 0)
    d = ImageDraw.Draw(im)
    if "fill" in parts:
        d.polygon([to_px(p) for p in LEFT + RIGHT[::-1]], fill=255)
    if "braces" in parts:
        stroke(d, LEFT, 46)
        stroke(d, RIGHT, 46)
        for p in ENDS:
            x, y = to_px(p)
            r = 26 * K * SS
            d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    if "star" in parts:
        for a in ARMS:
            stroke(d, a, 30)
        for s in SPOKES:
            stroke(d, s, 40)
    return np.asarray(im.resize((W, H), Image.BOX)) > 127


SIL = mask({"fill", "braces", "star"})
BRACES = mask({"braces"})
STAR = mask({"star"})
MARK = BRACES | STAR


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


# the brain: the head scan on its dark ground; the orange vessels and the bone light, the grey tissue dim
brain_rgb, brain_in = fit(cut_dark_ground("brain.jpg", 0.2), margin=4)
vessels = np.clip(brain_rgb[..., 0] * 1.1 - brain_rgb[..., 2] * 0.55, 0, 1) + (brain_rgb.min(-1) > 0.8) * 0.6
brain = atkinson(np.where(brain_in, np.clip((vessels - 0.05) / 0.65, 0, 1), 0))

# the orchid on black
orchid_rgb, orchid_in = fit(cut_dark_ground("orchid.png", 0.12), margin=4)
orchid = atkinson(np.where(orchid_in, tone(orchid_rgb, 0.12, 0.9), 0))

# one kidney bean, cut out of the pile, turned upright with its dent inward, and its mirror image
img = cv2.imread(f"{SRC}/beans.jpg")
x, y, w, h = 5, 225, 305, 205
m = np.zeros(img.shape[:2], np.uint8)
cv2.grabCut(img, m, (x, y, w, h), np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_RECT)
m = (m == 1) | (m == 3)
lab, n = nd.label(m)
m = nd.binary_opening(lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1))), iterations=2)
m = nd.gaussian_filter(m.astype(np.float32), 1.5) > 0.5
bean = Image.fromarray(np.dstack([img[..., ::-1], m * 255]).astype(np.uint8)[y : y + h, x : x + w], "RGBA")
# stood upright along its length
ys, xs = np.nonzero(np.asarray(bean)[..., 3] > 127)
evals, evecs = np.linalg.eigh(np.cov(np.stack([xs, ys])))
ax, ay = evecs[:, np.argmax(evals)]
bean = bean.rotate(np.degrees(np.arctan2(ay, ax)) - 90, expand=True, resample=Image.BICUBIC)
bean = bean.crop(bean.getbbox())
# its dent to the right, like the left half of a brain: the hollow side carries less of it
ys, xs = np.nonzero(np.asarray(bean)[..., 3] > 127)
if xs.mean() > bean.width / 2:
    bean = bean.transpose(Image.FLIP_LEFT_RIGHT)
pair = Image.new("RGBA", (bean.width * 2 + 6, bean.height), (0, 0, 0, 0))
pair.alpha_composite(bean, (0, 0))
pair.alpha_composite(bean.transpose(Image.FLIP_LEFT_RIGHT), (bean.width + 6, 0))
beans_rgb, beans_in = fit(np.asarray(pair), margin=14)
beans = atkinson(np.where(beans_in, tone(beans_rgb, 0.18, 0.62, 1.2), 0))
# its rim in white, so the dark red reads on the sage
beans = np.where(beans_in & ~nd.binary_erosion(beans_in, iterations=2), 2, beans)

# the whole mark, solid white, the meadow showing between its strokes
mark = frame(np.full((H, W), 2, np.uint8), MARK)
frames = [mark, frame(brain, brain_in), mark, frame(orchid, orchid_in), mark, frame(beans, beans_in)]
Image.fromarray(np.concatenate(frames, 0), "RGBA").save(f"{OUT}/preload-sun.png", optimize=True)
print("frames", len(frames), "size", W, H)
