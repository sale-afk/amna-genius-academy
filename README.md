# Amna Genius Academy

Aplikasi pembelajaran interaktif (PWA) untuk kanak-kanak 7 tahun. React, TypeScript, Tailwind CSS, IndexedDB.
Semua data disimpan pada peranti. Tiada pelayan, akaun, iklan atau pautan luar.

## Jalankan

```bash
npm install
npm run dev            # pembangunan
npm run build          # PWA dalam dist/ (boleh dihoskan di mana-mana pelayan statik HTTPS)
npm run build:single   # satu fail HTML dalam dist-single/ (tanpa service worker)
npm test               # ujian enjin dan kandungan
```

Pasang pada iPad: buka alamat HTTPS dalam Safari → Kongsi → **Tambah ke Skrin Utama**.
Service worker memerlukan HTTPS (atau localhost).

## Ujian pelayar

Perlu Playwright dan Chromium pada mesin.

```bash
npm run dev -- --port 5180    # terminal 1
npm run e2e                   # terminal 2: main setiap aktiviti dan misi, kemudian uji aliran
WRONG=3 node e2e/run.mjs      # sama, tetapi salah 3 kali pada soalan pertama
npm run build && npm run preview -- --port 5190   # kemudian: node e2e/offline.mjs
```

## Struktur

| Folder | Isi |
|---|---|
| `content/` | **Bank soalan** (JSON). Satu fail setiap modul, serta misi, kedai dan perkataan |
| `src/content/` | Jenis data, pemuat dan penjana soalan |
| `src/lib/` | Enjin: pembelajaran adaptif, ganjaran, simpanan, suara, simulasi, laporan |
| `src/games/` | Mekanik permainan |
| `src/screens/` | Skrin kanak-kanak dan Parent Dashboard |
| `e2e/`, `tests/` | Ujian |

## Tambah soalan tanpa mengubah kod

Buka fail modul dalam `content/` dan tambah baris pada `bank` topik. Contoh soalan pilihan:

```json
{"l":1,"q":"Haiwan mana boleh terbang?","a":"🐦 burung","x":["🐟 ikan","🐱 kucing"],"h":"Cari yang ada sayap.","w":"Burung ada sayap untuk terbang."}
```

| Medan | Maksud |
|---|---|
| `l` | Tahap 1–5 |
| `q` / `say` | Soalan / teks lain untuk dibaca oleh suara |
| `e` / `v` | Gambar emoji / visual (jam, wang, bentuk, bendera, peta) |
| `a` / `x` | Jawapan betul / jawapan salah |
| `h` / `w` | Petunjuk / penerangan atau langkah penyelesaian |
| `ask` | Soalan susulan "kenapa" |
| `kind` | Jenis pusingan; jika tiada, `mcq`. Medan setiap jenis ada dalam `src/content/types.ts` |

Aktiviti baharu ditambah dalam `activities` modul dengan `id`, `topic`, `game`, `title` dan `rounds` (atau `gen`).
Jalankan `npm test` selepas mengubah kandungan; ujian menyemak setiap soalan, cerita dan padanan.

## Peraturan pembelajaran

- Peratus dikira daripada jawapan betul pada **cubaan pertama**, 10 soalan terkini setiap topik.
- Naik tahap: 90% dalam dua sesi berbeza. Sesi baharu bermula selepas rehat 30 minit.
- Salah: galakan → petunjuk → langkah penyelesaian, kemudian satu soalan serupa. Bintang tidak pernah ditolak.
- Ulang kaji: 1, 3, 7 dan 14 hari.

## Had yang perlu diketahui

- Cik Siti menjawab daripada bank kandungan pada peranti. Ia **bukan** AI generatif dan tidak menghantar perbualan keluar.
- Kualiti suara bergantung pada suara yang dipasang pada peranti. Jika tiada suara Melayu, suara Indonesia digunakan.
- Pengecaman suara dibuat oleh pelayar dan mungkin menggunakan pelayan Apple atau Google. Mikrofon ditutup secara lalai; ibu bapa membukanya dalam Tetapan.
- Kemajuan tidak disegerakkan antara peranti. Gunakan sandaran dalam Tetapan ibu bapa.
- PIN menghalang kanak-kanak, bukan perlindungan keselamatan penuh.
- Kandungan belum disemak terhadap Standard Kandungan rasmi KPM 2027.
- Simulasi binaan ialah peraturan pendidikan ringkas, bukan pengiraan kejuruteraan.
