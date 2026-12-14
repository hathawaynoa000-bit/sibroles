#!/usr/bin/env python3
"""Bangun sprite sheet dari paket CraftPix (royalty free) untuk les-matematika-sd.

Keluaran per karakter:
  <nama>.png        satu lembar, 4 baris animasi (idle, attack, hurt, die)
  <nama>-kartu.png  satu bingkai untuk kartu pilihan

Semua bingkai dalam satu karakter memakai kanvas yang sama supaya
posisi kaki dan tinggi badan tidak meloncat antar animasi.
"""
import glob
import json
import os
from PIL import Image

TARGET_H = 180
CARD_H = 132
COLORS = 64

ANIMS = {
    "knight": [("idle", "_IDLE"), ("attack", "_ATTACK"), ("hurt", "_HURT"), ("die", "_DIE")],
    "orc": [("idle", "IDLE"), ("attack", "ATTAK"), ("hurt", "HURT"), ("die", "DIE")],
}

OUT = os.path.dirname(os.path.abspath(__file__))

JOBS = [
    ("knight", "knight", 1, "hero-pedang"),
    ("knight", "knight", 2, "hero-kapak"),
    ("knight", "knight", 3, "hero-tombak"),
    ("orc", "orcs", 1, "lawan-gada"),
    ("orc", "orcs", 2, "lawan-pedang"),
    ("orc", "orcs", 3, "lawan-kapak"),
]


def save_palette(img, path):
    img.quantize(colors=COLORS, method=Image.FASTOCTREE, dither=Image.Dither.NONE).save(
        path, optimize=True
    )


def build(kind, root, index, name):
    char_dir = f"{index}_{'KNIGHT' if kind == 'knight' else 'ORK'}"
    rows = []
    for anim, dirname in ANIMS[kind]:
        files = sorted(glob.glob(os.path.join(root, "_PNG", char_dir, dirname, "*.png")))
        rows.append((anim, [Image.open(f).convert("RGBA") for f in files]))

    boxes = [im.getbbox() for _, imgs in rows for im in imgs]
    left = min(b[0] for b in boxes)
    top = min(b[1] for b in boxes)
    right = max(b[2] for b in boxes)
    bottom = max(b[3] for b in boxes)

    factor = TARGET_H / (bottom - top)
    cell_w = round((right - left) * factor)
    cell_h = TARGET_H
    max_frames = max(len(imgs) for _, imgs in rows)

    sheet = Image.new("RGBA", (cell_w * max_frames, cell_h * len(rows)), (0, 0, 0, 0))
    meta = {"w": cell_w, "h": cell_h, "max": max_frames, "rows": {}}

    for r, (anim, imgs) in enumerate(rows):
        for c, im in enumerate(imgs):
            cell = im.crop((left, top, right, bottom)).resize((cell_w, cell_h), Image.BOX)
            sheet.paste(cell, (c * cell_w, r * cell_h))
        meta["rows"][anim] = {"row": r, "frames": len(imgs)}

    path = os.path.join(OUT, f"{name}.png")
    save_palette(sheet, path)

    card = rows[0][1][0].crop((left, top, right, bottom))
    card = card.resize((round(card.width * CARD_H / card.height), CARD_H), Image.BOX)
    save_palette(card, os.path.join(OUT, f"{name}-kartu.png"))

    return meta, os.path.getsize(path), os.path.getsize(os.path.join(OUT, f"{name}-kartu.png"))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for old in glob.glob(os.path.join(OUT, "*.png")):
        os.remove(old)

    manifest = {}
    total = 0
    for kind, root, index, name in JOBS:
        meta, sheet_px, card_px = build(kind, root, index, name)
        manifest[name] = meta
        total += sheet_px + card_px
        print(
            f"{name:14s} sel {meta['w']}x{meta['h']} baris "
            f"{ {k: v['frames'] for k, v in meta['rows'].items()} } "
            f"sheet {sheet_px/1024:.0f} KB kartu {card_px/1024:.0f} KB"
        )
    print(f"total {total/1024:.0f} KB")
    with open(os.path.join(OUT, "manifest.json"), "w") as fh:
        json.dump(manifest, fh, indent=1, sort_keys=True)
