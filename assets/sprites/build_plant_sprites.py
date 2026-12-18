#!/usr/bin/env python3
"""Bangun sheet bos tanaman dari paket CraftPix Free Predator Plant Mobs.

Tiap berkas animasi di paket itu berisi bingkai 64x64 yang tersusun
mendatar, dengan empat baris variasi tanaman. Yang dipakai baris pertama
supaya satu tanaman tampil konsisten di semua animasinya.

Bingkai aslinya menyisakan ruang kosong di bawah tanaman, jadi sheet
dipotong dulu secara tegak dari puncak tertinggi sampai alas tanaman.
Tanpa potongan itu tanaman tampak melayang di atas lantai arena.

Pakai: python3 build_plant_sprites.py <folder-hasil-ekstrak> [folder-keluaran]
"""
import json
import os
import sys

from PIL import Image

FRAME = 64
SCALE = 4
CARD = 128
COLORS = 64

BASE = sys.argv[1] if len(sys.argv) > 1 else "plant"
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.abspath(__file__))

JOBS = [
    ("Plant1", "lawan-kuncup"),
    ("Plant2", "lawan-bunga"),
    ("Plant3", "lawan-akar"),
]

ANIMS = [
    ("idle", "Idle"),
    ("attack", "Attack"),
    ("hurt", "Hurt"),
    ("die", "Death"),
]


def sheet_of(plant, anim):
    path = os.path.join(BASE, "PNG", plant, anim, f"{plant}_{anim}_full.png")
    return Image.open(path).convert("RGBA")


def frames_of(plant, anim):
    sheet = sheet_of(plant, anim)
    count = sheet.width // FRAME
    # baris pertama saja, jadi cukup satu baris bingkai
    return [sheet.crop((i * FRAME, 0, (i + 1) * FRAME, FRAME)) for i in range(count)]


def vertical_span(plant):
    """Puncak tertinggi tanaman dan garis alasnya.

    Garis alas diambil dari lapisan bayangan, bukan dari bingkai
    gabungan. Pada bingkai serangan ada efek yang jatuh di bawah alas,
    dan kalau ikut dipakai tanaman akan tampak melayang di atas lantai
    arena. Efek yang lewat alas dipotong saja, jadi terlihat seperti
    mengenai lantai.
    """
    atas = FRAME
    for _, folder in ANIMS:
        sheet = sheet_of(plant, folder)
        for i in range(sheet.width // FRAME):
            kotak = sheet.crop((i * FRAME, 0, (i + 1) * FRAME, FRAME)).getbbox()
            if kotak:
                atas = min(atas, kotak[1])

    bayangan = Image.open(
        os.path.join(BASE, "PNG", plant, "Idle", f"{plant}_Idle_shadow.png")
    ).convert("RGBA")
    alas = bayangan.crop((0, 0, FRAME, FRAME)).getbbox()[3]
    return atas, alas


def build(plant, name, manifest):
    atas, bawah = vertical_span(plant)
    tinggi = bawah - atas

    rows = []
    for anim, folder in ANIMS:
        bingkai = [f.crop((0, atas, FRAME, bawah)) for f in frames_of(plant, folder)]
        rows.append((anim, bingkai))

    sel_w, sel_h = FRAME * SCALE, tinggi * SCALE
    max_frames = max(len(frames) for _, frames in rows)
    sheet = Image.new("RGBA", (sel_w * max_frames, sel_h * len(rows)), (0, 0, 0, 0))
    meta = {"w": sel_w, "h": sel_h, "max": max_frames, "rows": {}}

    for r, (anim, frames) in enumerate(rows):
        for c, frame in enumerate(frames):
            sheet.paste(frame.resize((sel_w, sel_h), Image.NEAREST), (c * sel_w, r * sel_h))
        meta["rows"][anim] = {"row": r, "frames": len(frames)}

    sheet_path = os.path.join(OUT, f"{name}.png")
    sheet.quantize(colors=COLORS, method=Image.FASTOCTREE, dither=Image.Dither.NONE).save(
        sheet_path, optimize=True
    )

    # kartu: satu bingkai idle dipotong rapat lalu ditaruh di tengah kanvas persegi
    idle = rows[0][1][0]
    kotak = idle.getbbox() or (0, 0, FRAME, tinggi)
    potong = idle.crop(kotak)
    skala = CARD / max(potong.width, potong.height)
    kecil = potong.resize(
        (max(1, round(potong.width * skala)), max(1, round(potong.height * skala))), Image.NEAREST
    )
    card = Image.new("RGBA", (CARD, CARD), (0, 0, 0, 0))
    card.paste(kecil, ((CARD - kecil.width) // 2, CARD - kecil.height))
    card_path = os.path.join(OUT, f"{name}-kartu.png")
    card.quantize(colors=COLORS, method=Image.FASTOCTREE, dither=Image.Dither.NONE).save(
        card_path, optimize=True
    )

    manifest[name] = meta
    total = os.path.getsize(sheet_path) + os.path.getsize(card_path)
    print(
        f"{name:14s} sel {sel_w}x{sel_h} potong y {atas}..{bawah} baris "
        f"{ {k: v['frames'] for k, v in meta['rows'].items()} } {total / 1024:.0f} KB"
    )
    return total


if __name__ == "__main__":
    manifest_path = os.path.join(OUT, "manifest.json")
    manifest = {}
    if os.path.exists(manifest_path):
        with open(manifest_path) as fh:
            manifest = json.load(fh)

    grand = 0
    for plant, name in JOBS:
        grand += build(plant, name, manifest)
    print(f"semua berkas: {grand / 1024:.0f} KB")

    with open(manifest_path, "w") as fh:
        json.dump(manifest, fh, indent=1, sort_keys=True)
