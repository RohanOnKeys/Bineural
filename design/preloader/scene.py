"""
The preloader's scenery: the owner's clip of a meadow between two trees, as light for the page to dither
white on the sage (the owner tried sage on white and went back): the edges and texture brightest, the clouds and the sunlit grass filled, the trees in
their shades, the sky only a faint grain that thickens toward the horizon.
The planet in the sky is taken out. One seamless eight-second loop (public/plates/preload-scene.mp4,
grey, 640 x 360) and a dithered still of its first frame (public/plates/preload-scene.png, one
pixel per dot) to stand in until the film plays.

  python scene.py <clip.mp4> <public/plates> <ffmpeg>
"""
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

CLIP, OUT, FF = sys.argv[1:4]
W, H = 640, 360
FPS, LOOP, FADE = 24, 8.0, 1.5

raw = subprocess.run(
    [FF, "-v", "error", "-i", CLIP, "-t", str(LOOP + FADE + 0.2), "-vf", f"fps={FPS},scale={W}:{H}:flags=area",
     "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
    capture_output=True, check=True,
).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32) / 255
need = int((LOOP + FADE) * FPS)
assert len(frames) >= need, len(frames)

# the planet: lighter than a smooth fit of the clear sky, found on the still middle of the clip
still = np.median(frames[:: FPS // 2], 0)
g0 = still @ np.array([0.299, 0.587, 0.114], np.float32)
sky = (still[..., 2] - still[..., 0] > 0.25) & (np.arange(H)[:, None] < H * 0.56)
yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
A = np.stack([np.ones_like(xx), xx, yy, xx * xx, yy * yy, xx * yy], -1)
flat = A @ np.linalg.lstsq(A[sky], g0[sky], rcond=None)[0]
arc = nd.binary_opening(sky & (g0 - flat > 0.025))
lab, n = nd.label(arc)
boxes = nd.find_objects(lab)
arc = np.isin(lab, [i + 1 for i, b in enumerate(boxes) if b[1].start > W * 0.3 and b[1].stop < W * 0.68 and b[0].start < H * 0.15])
arc = nd.binary_dilation(arc, iterations=6)
assert arc.sum() > 500, "planet not found"


# how much of each place is open sky; the sky is lit faintly, more toward the horizon
open_sky = nd.gaussian_filter(np.clip((still[..., 2] - still[..., 0] - 0.12) / 0.2, 0, 1), 1.5)
toward = (0.35 + 0.65 * (np.arange(H)[:, None] / H) / 0.55).clip(0, 1)


def light(rgb):
    g = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    d = np.abs(g - nd.gaussian_filter(g, 1.2)) * 5 + np.hypot(nd.sobel(g, 0), nd.sobel(g, 1)) * 0.6
    d = np.clip((d - 0.06) / 0.64, 0, 1)
    sky = 0.28 * toward * np.clip((g - 0.45) / 0.4, 0.2, 1)
    land = np.clip((g - 0.12) / 0.75, 0, 1) ** 1.2 * 0.75
    out = np.clip(open_sky * sky + (1 - open_sky) * land + d * 0.55, 0, 1)
    out[arc] = (open_sky * sky)[arc]
    return out


maps = np.stack([light(f) for f in frames[:need]])
n, f = int(LOOP * FPS), int(FADE * FPS)
loop = maps[:n].copy()
for t in range(f):  # the end runs into the start
    w = t / f
    loop[t] = maps[n + t] * (1 - w) + maps[t] * w

enc = subprocess.Popen(
    [FF, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
     "-c:v", "libx264", "-preset", "slow", "-crf", "34", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
     f"{OUT}/preload-scene.mp4"],
    stdin=subprocess.PIPE,
)
enc.stdin.write((loop * 255).astype(np.uint8).tobytes())
enc.stdin.close()
enc.wait()

# the still, dithered as the page does: blue noise, sage / light green / white
noise = np.asarray(Image.open(f"{OUT}/blue-noise.png").convert("L")).astype(np.float32) / 255
grain = np.tile(noise, (H // 64 + 1, W // 64 + 1))[:H, :W]
lv = np.minimum(2, np.floor(loop[0] * 2 + grain * 0.98)).astype(np.uint8)
im = Image.fromarray(lv, "P")
im.putpalette([111, 143, 121, 180, 200, 185, 255, 255, 255])
im.save(f"{OUT}/preload-scene.png", optimize=True)
print("frames", n, "arc px", int(arc.sum()))
