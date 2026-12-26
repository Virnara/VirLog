VirLog v1.4 — Folder Font Lokal (100% Offline)
===============================================

Secara default, VirLog v1.4 tidak memuat font dari CDN atau internet agar:
1. Berjalan 100% offline di browser maupun Android WebView tanpa izin INTERNET.
2. Beban ukuran APK tetap sangat ringan.
3. Tidak menimbulkan error jaringan di perangkat yang tidak terkoneksi.

Semua tema menggunakan font sistem yang sudah tersedia di Windows, macOS,
Linux, dan Android (Segoe UI, Roboto, Georgia, Consolas, monospace).

Jika ingin menambahkan font lokal kustom (opsional):
1. Salin file .woff2 ke folder ini (misalnya: inter-regular.woff2,
   press-start-2p.woff2, atau noto-serif.woff2).
2. Tambahkan deklarasi @font-face di bagian atas file css/base.css:

   @font-face {
     font-family: 'InterLocal';
     src: url('../assets/fonts/inter-regular.woff2') format('woff2');
     font-weight: 400;
     font-style: normal;
     font-display: swap;
   }

3. Perbarui variabel --font-sans / --font-mono / --font-display di css/theme.css.

Catatan lisensi: pastikan hanya menyertakan font berlisensi bebas distribusi
(seperti SIL Open Font License) bila APK dibagikan.
