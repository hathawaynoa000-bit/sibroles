#!/usr/bin/env python3
"""Bangun sheet petarung kecil dari paket CraftPix Free Pixel Art Tiny Hero.

Setiap animasi di paket itu berupa satu baris bingkai 32x32, jadi cukup
disusun ulang menjadi empat baris: idle, attack, hurt, die. Bingkai tidak
dipotong satu per satu supaya posisi kaki tetap sama saat animasi jalan.
"""
import json
import os
import sys

from PIL import Image

FRAME = 32
SCALE = 4
CARD = 128
COLORS = 64

# Pakai: python3 build_tiny_sprites.py <folder-hasil-ekstrak> [folder-keluaran]
BASE = sys.argv[1] if len(sys.argv) > 1 else "tiny"
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.abspath(__file__))

JOBS = [
    ("1 Pink_Monster/Pink_Monster", "hero-gembul"),
    ("2 Owlet_Monster/Owlet_Monster", "hero-bulu"),
    ("3 Dude_Monster/Dude_Monster", "hero-bocah"),
]

ANIMS = [
    ("idle", "Idle_4"),
    ("attack", "Attack2_6"),
    ("hurt", "Hurt_4"),
    ("die", "Death_8"),
]


def strip(path):
    img = Image.open(path).convert("RGBA")
    count = img.width // FRAME
    return [img.crop((i * FRAME, 0, (i + 1) * FRAME, FRAME)) for i in range(count)]


def build(prefix, name, manifest):
    rows = [(anim, strip(os.path.join(BASE, f"{prefix}_{suffix}.png"))) for anim, suffix in ANIMS]

    cell = FRAME * SCALE
    max_frames = max(len(frames) for _, frames in rows)
    sheet = Image.new("RGBA", (cell * max_frames, cell * len(rows)), (0, 0, 0, 0))
    meta = {"w": cell, "h": cell, "max": max_frames, "rows": {}}

    for r, (anim, frames) in enumerate(rows):
        for c, frame in enumerate(frames):
            sheet.paste(frame.resize((cell, cell), Image.NEAREST), (c * cell, r * cell))
        meta["rows"][anim] = {"row": r, "frames": len(frames)}

    sheet_path = os.path.join(OUT, f"{name}.png")
    sheet.quantize(colors=COLORS, method=Image.FASTOCTREE, dither=Image.Dither.NONE).save(
        sheet_path, optimize=True
    )

    card = rows[0][1][0].resize((CARD, CARD), Image.NEAREST)
    card_path = os.path.join(OUT, f"{name}-kartu.png")
    card.quantize(colors=COLORS, method=Image.FASTOCTREE, dither=Image.Dither.NONE).save(
        card_path, optimize=True
    )

    manifest[name] = meta
    total = os.path.getsize(sheet_path) + os.path.getsize(card_path)
    print(f"{name:14s} sel {cell} baris { {k: v['frames'] for k, v in meta['rows'].items()} } {total / 1024:.0f} KB")
    return total


if __name__ == "__main__":
    manifest_path = os.path.join(OUT, "manifest.json")
    manifest = {}
    if os.path.exists(manifest_path):
        with open(manifest_path) as fh:
            manifest = json.load(fh)

    grand = 0
    for folder, name in JOBS:
        grand += build(folder, name, manifest)
    print(f"semua berkas: {grand / 1024:.0f} KB")

    with open(manifest_path, "w") as fh:
        json.dump(manifest, fh, indent=1, sort_keys=True)
