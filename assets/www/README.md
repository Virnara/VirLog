# VirLog v1.4 — Pencatat Keuangan Pribadi (100% Lokal & Offline)

VirLog adalah aplikasi pencatat keuangan mikro berbasis web yang berjalan **100% lokal di perangkat** tanpa server, tanpa dependensi eksternal, tanpa CDN, dan tanpa izin internet (`INTERNET`). Seluruh aset dibuat kompatibel untuk dibuka langsung di browser maupun dibungkus menjadi APK Android melalui **WebView** (`file:///android_asset/www/index.html`).

## Fitur Utama v1.4

- **5 Menu Navigasi Bawah (Mobile-First & Responsif Desktop):**
  1. **Beranda** — Saldo bersih, ringkasan masuk/keluar bulan ini & hari ini, indikator target pengeluaran bulanan, **input cepat gaya chat** (mendukung multi-baris / batch), contoh cepat, dan daftar transaksi terbaru.
  2. **Riwayat** — Navigasi antar bulan, pencarian instan, filter tipe & kategori, serta edit/hapus transaksi lewat modal sheet.
  3. **Rekap & Diagram** — Diagram **Donut SVG interaktif** per kategori (ketuk irisan/legenda untuk sorot; ketuk dua kali legenda untuk membuka transaksinya di Riwayat), **grafik batang SVG adaptif** (6 bulan vs harian), dan fitur **Bagikan Rekap Teks**.
  4. **Setelan** — Pemilih **16 tema estetik**, sakelar pratinjau parser chat, **Backup JSON**, **Restore JSON** (Merge / Replace, kompatibel mundur dengan backup array lama), **Ekspor CSV (UTF-8 BOM)**, serta kelola **37 kategori bawaan + kategori kustom** dengan ikon SVG.
  5. **Profil** — Identitas lokal tanpa akun cloud: nama panggilan, motto pribadi, **10 avatar SVG**, dan target batas pengeluaran bulanan.

## 16 Tema Estetik

`Yin` (default gelap), `Yang` (default terang), `Retro Pixel`, `Xianxia`, `Anime`, `Cyberpunk`, `Matcha`, `Wuxia`, `Arcane`, `Lo-Fi`, `Ocean`, `Matrix`, `Paper`, `Synthwave`, `Brutalist`, dan `Nordic`.

## 37 Kategori Bawaan

- **Pengeluaran (21):** Makan & Minum, Jajan & Kopi, Belanja Dapur, Transportasi, Bensin & Parkir, Kuliah & Kampus, Buku & Alat Tulis, Fotokopi & Cetak, Kuota & Internet, Listrik & Air, Sewa & Kos, Kesehatan & Obat, Perawatan Diri, Pakaian & Aksesoris, Elektronik & DIY, Hiburan & Game, Langganan Digital, Kencan & Sosial, Sedekah & Donasi, Keluarga, Lainnya (Keluar).
- **Pemasukan (9):** Gaji & Honor, Uang Saku, Proyek & Freelance, Bonus & THR, Komisi & Afiliasi, Hasil Jualan, Hadiah & Pemberian, Pengembalian Dana, Lainnya (Masuk).
- **Netral / Mutasi & Utang-Piutang (7):** Tabungan, Tarik Tunai, Top Up E-Wallet, Pindah Saldo, Pinjam / Utang, Bayar Utang, Piutang / Dipinjamkan.

## Contoh Input Cepat Gaya Chat

```text
mie ayam 18rb
kopi susu 15k kemarin
+uang saku 500rb
+proyek web 1,2jt 2 hari lalu
bensin 25.000
~nabung 100rb
bayar utang 50k
```

Gunakan tanda `+` untuk pemasukan, `-` untuk pengeluaran, `~` untuk netral/mutasi, dan tekan `Shift+Enter` untuk mencatat beberapa baris sekaligus.

## Struktur Folder

```text
VirLog_v1.4/
├── index.html
├── README.md
├── assets/
│   ├── icons/
│   │   └── virlog-emblem.svg
│   └── fonts/
│       └── README-FONTS.txt
├── css/
│   ├── theme.css
│   ├── base.css
│   ├── components.css
│   └── responsive.css
└── js/
    ├── config.js
    ├── storage.js
    ├── parser.js
    ├── ui.js
    └── app.js
```

## Kunci Penyimpanan `localStorage`

- `virlog_tx_v2` — Array transaksi JSON (`id`, `type`, `amount`, `categoryId`, `note`, `rawInput`, `date`, `createdAt`, `updatedAt`).
- `virlog_custom_cats_v2` — Kategori kustom buatan pengguna.
- `virlog_settings_v2` — Tema aktif, visibilitas saldo, pratinjau parser.
- `virlog_profile_v2` — Nama panggilan, motto, avatar lokal, target bulanan.

## Integrasi ke Android WebView

Paket ini sengaja **tidak** menyertakan proyek Android penuh agar langsung bersih dipakai. Untuk memasukkannya ke proyek Android (baik Android Studio maupun build CLI `aapt2`/`javac`/`d8`/`apksigner` via `build.ps1`):

1. Salin **isi** folder `VirLog_v1.4/` ke `app/src/main/assets/www/` (sehingga file utama berada di `assets/www/index.html`).
2. Aktifkan `javaScriptEnabled = true` dan `domStorageEnabled = true` pada `WebSettings` WebView.
3. Muat `webView.loadUrl("file:///android_asset/www/index.html")`.
4. Jangan tambahkan `<uses-permission android:name="android.permission.INTERNET" />` agar aplikasi tetap 100% offline.
5. Semua skrip menggunakan tag `<script>` klasik (bukan ES modules) agar tidak terkena blokir CORS pada protokol `file:///android_asset/`.
