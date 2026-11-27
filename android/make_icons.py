"""Render Taskly launcher icons from the app logo design.

Run this before building the APK (the workflow does it automatically):
    python3 android/make_icons.py
"""
import os

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "app", "src", "main", "res")

# The logo is drawn in a 96x96 coordinate space (same as logo.svg).
BASE = 96
SS = 4  # supersampling factor for smooth edges

STOPS = [(0.0, (0x63, 0x66, 0xF1)), (0.55, (0x4F, 0x46, 0xE5)), (1.0, (0x0E, 0xA5, 0xE9))]
STROKE = (255, 255, 255, 255)
STROKE_W = 6.5

CHECKS = [
    [(21, 33.5), (27.5, 40), (40, 27)],
    [(21, 57.5), (27.5, 64), (40, 51)],
]
LINES = [
    [(52, 34), (75, 34)],
    [(52, 58), (69, 58)],
]

TARGETS = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}


def gradient(size):
    """Diagonal gradient from top-left to bottom-right, like the SVG tile."""
    ramp = (np.add.outer(np.arange(size), np.arange(size)) / (2.0 * (size - 1))).astype(np.float32)
    out = np.zeros((size, size, 3), dtype=np.float32)
    for i in range(len(STOPS) - 1):
        start, c0 = STOPS[i]
        end, c1 = STOPS[i + 1]
        band = (ramp >= start) & (ramp <= end)
        local_t = np.clip((ramp - start) / (end - start), 0, 1)
        for ch in range(3):
            out[..., ch] = np.where(band, c0[ch] + (c1[ch] - c0[ch]) * local_t, out[..., ch])
    out = np.clip(out, 0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGB")


def render(master_size):
    size = master_size * SS
    scale = size / BASE

    tile = gradient(size).convert("RGBA")

    mask = Image.new("L", (size, size), 0)
    radius = 24 * scale
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)

    icon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    icon.paste(tile, (0, 0), mask)

    draw = ImageDraw.Draw(icon)
    width = max(1, round(STROKE_W * scale))
    for path in CHECKS + LINES:
        points = [(x * scale, y * scale) for x, y in path]
        draw.line(points, fill=STROKE, width=width, joint="curve")
        for px, py in (points[0], points[-1]):
            r = width / 2.0
            draw.ellipse([px - r, py - r, px + r, py + r], fill=STROKE)

    return icon.resize((master_size, master_size), Image.LANCZOS)


def main():
    for folder, px in TARGETS.items():
        os.makedirs(os.path.join(OUT, folder), exist_ok=True)
        path = os.path.join(OUT, folder, "ic_launcher.png")
        render(px).save(path, "PNG", optimize=True)
        print(f"{path} ({os.path.getsize(path)} bytes)")


if __name__ == "__main__":
    main()
