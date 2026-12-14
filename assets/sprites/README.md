# Sprite petarung dan lawan

Semua berkas di folder ini dibuat dari dua paket gratis CraftPix
lewat `build_sprites.py`. Paket aslinya tidak disertakan, hanya hasil
potongnya, karena lisensi CraftPix mengizinkan pemakaian di proyek
tetapi tidak mengizinkan penyebaran ulang paket apa adanya.

| Sumber | Dipakai untuk |
| --- | --- |
| Free 2D Knight Sprite Sheets | Satria Pedang, Satria Kapak, Satria Tombak |
| Free 2D Orcs Sprite Sheets | Orc Gada, Orc Kapak, Orc Pedang |

## Bentuk berkas

`<nama>.png` adalah satu lembar berisi empat baris animasi dengan
urutan tetap: idle, attack, hurt, die. Lebar sel dan jumlah bingkai
tercatat di `manifest.json` dan di `SHEETS` pada `assets/js/main.js`.
Tinggi sel 180 piksel, warna dipangkas ke 64 warna tanpa dithering
supaya ukuran berkasnya kecil.

`<nama>-kartu.png` adalah satu bingkai untuk kartu pilihan petarung
dan pratinjau lawan.

## Cara membuat ulang

1. Unduh kedua paket dari CraftPix.
2. Ekstrak ke satu folder kerja, misalnya `knight/` dan `orcs/`.
3. Jalankan `python3 build_sprites.py` dari folder yang sama dengan
   hasil ekstrak. Skrip menulis ulang semua PNG di folder ini.
4. Sesuaikan `SHEETS` di `assets/js/main.js` bila ukuran sel berubah,
   lalu perbarui `manifest.json`.

Butuh Pillow (`pip install Pillow`).
