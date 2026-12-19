#!/usr/bin/env python3
"""Uso: optimize-images.py <pasta-origem> <pasta-destino> --max-width N --quality N
Grava <nome>.webp (até max-width) e <nome>-800w.webp para cada .jpg/.png da origem."""
import argparse, pathlib
from PIL import Image, ImageOps

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("dst")
ap.add_argument("--max-width", type=int, required=True)
ap.add_argument("--quality", type=int, default=78)
a = ap.parse_args()
dst = pathlib.Path(a.dst); dst.mkdir(parents=True, exist_ok=True)
for f in sorted(pathlib.Path(a.src).iterdir()):
    if f.suffix.lower() not in (".jpg", ".jpeg", ".png"): continue
    im = ImageOps.exif_transpose(Image.open(f))
    im = im.convert("RGBA" if f.suffix.lower() == ".png" else "RGB")
    for width, suffix in ((a.max_width, ""), (800, "-800w")):
        w = min(width, im.width)
        out = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        out.save(dst / f"{f.stem}{suffix}.webp", "WEBP", quality=a.quality, method=6)
    print(f"{f.name} -> {f.stem}.webp ({im.width}x{im.height})")
