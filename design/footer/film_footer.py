"""The footer's turning brain: the owner's clip of a glowing wireframe brain, cut to one exact turn,
cropped round the brain, its light only, the glow and the dark round it taken down to black, so
film-dither.tsx shows the brain alone as white dots on the footer.

Writes public/plates/footer-spin.mp4. Source: the owner's download, kept in .preload-ref/ (not in git).
"""

import subprocess
from pathlib import Path

import cv2
import numpy as np
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / ".preload-ref" / "footer-brain-source.mp4"
OUT = ROOT / "public" / "plates" / "footer-spin.mp4"

TURN = 300  # frames in one whole turn at 15 fps: frame 300 is frame 0 again
X0, X1, Y0, Y1 = 150, 552, 30, 386  # round every frame's brain with room to spare
BLACK, WHITE = 46, 235  # the glow lies below BLACK; the clip's own scan lines stay (the owner likes them)


def frames():
    cap = cv2.VideoCapture(str(SRC))
    for _ in range(TURN):
        ok, f = cap.read()
        if not ok:
            break
        yield (shade(f) * 255).astype(np.uint8)


def shade(f):
    """The clip's light only, the glow round the brain taken down to black."""
    light = f[Y0:Y1, X0:X1].max(axis=2).astype(np.float32)
    return np.clip((light - BLACK) / (WHITE - BLACK), 0, 1) ** 1.1


def main():
    w, h = X1 - X0, Y1 - Y0
    cmd = [
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{w}x{h}", "-r", "15", "-i", "-",
        "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", str(OUT),
    ]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in frames():
        p.stdin.write(f.tobytes())
    p.stdin.close()
    p.wait()
    print(OUT, OUT.stat().st_size, "bytes", f"{w}x{h}")


if __name__ == "__main__":
    main()
