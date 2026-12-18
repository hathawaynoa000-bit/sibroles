# Sprite petarung dan lawan

Semua berkas di folder ini dibuat dari tiga paket gratis CraftPix lewat
`build_sprites.py` dan `build_tiny_sprites.py`. Paket aslinya tidak
disertakan, hanya hasil potongnya, karena lisensi CraftPix mengizinkan
pemakaian di proyek tetapi tidak mengizinkan penyebaran ulang paket apa
adanya.

| Sumber | Dipakai untuk |
| --- | --- |
| Free 2D Knight Sprite Sheets | Satria Pedang, Satria Kapak, Satria Tombak |
| Free 2D Orcs Sprite Sheets | Orc Gada, Orc Kapak, Orc Pedang |
| Free Pixel Art Tiny Hero Sprites | Si Gembul, Si Bulu, Si Bocah |
| Free Predator Plant Mobs Pixel Art Pack | Kuncup Gigit, Bunga Cakar, Akar Lilit |

## Bentuk berkas

`<nama>.png` adalah satu lembar berisi empat baris animasi dengan
urutan tetap: idle, attack, hurt, die. Lebar sel dan jumlah bingkai
tercatat di `manifest.json` dan di `SHEETS` pada `assets/js/main.js`.
Warna dipangkas ke 64 warna tanpa dithering supaya ukuran berkasnya
kecil.

Petarung ksatria dan lawan memakai sel 250x180 piksel. Petarung kecil
dari paket Tiny Hero memakai sel 128x128 piksel, yaitu bingkai asli
32 piksel yang dinaikkan empat kali dengan titik terdekat, jadi tetap
tajam dan hanya sekitar 5 KB per berkas.

`<nama>-kartu.png` adalah satu bingkai untuk kartu pilihan petarung
dan pratinjau lawan.

Bos tanaman memakai bingkai asli 64 piksel yang dinaikkan empat kali,
tetapi dipotong dulu sampai garis alasnya. Bingkai serangan di paket
aslinya punya efek yang jatuh di bawah alas, dan kalau ikut dipakai
tanaman tampak melayang di atas lantai arena. Efek yang lewat alas
dipotong, jadi terlihat seperti mengenai lantai.

## Cara membuat ulang

### Ksatria dan orc

1. Unduh kedua paket dari CraftPix.
2. Ekstrak ke satu folder kerja, misalnya `knight/` dan `orcs/`.
3. Jalankan `python3 build_sprites.py` dari folder yang sama dengan
   hasil ekstrak. Skrip menulis ulang PNG ksatria dan orc di folder ini.

### Petarung kecil

1. Unduh paket Free Pixel Art Tiny Hero Sprites dari CraftPix.
2. Ekstrak, lalu jalankan
   `python3 build_tiny_sprites.py <folder-hasil-ekstrak>`.
   Skrip menulis `hero-gembul`, `hero-bulu`, dan `hero-bocah` di folder
   ini, lalu memperbarui `manifest.json`.
3. Sesuaikan `SHEETS` di `assets/js/main.js` bila ukuran sel berubah.

### Bos tanaman

1. Unduh paket Free Predator Plant Mobs dari CraftPix.
2. Ekstrak, lalu jalankan
   `python3 build_plant_sprites.py <folder-hasil-ekstrak>`.
   Skrip menulis `lawan-kuncup`, `lawan-bunga`, dan `lawan-akar` beserta
   kartunya, lalu memperbarui `manifest.json`.

Butuh Pillow (`pip install Pillow`).
