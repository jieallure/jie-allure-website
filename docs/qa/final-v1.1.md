# JIE ALLURE v1.1 · QA kandidat final

13 Desember 2026 UTC · [PR #1](https://github.com/jieallure/jie-allure-website/pull/1) · [Kode yang diuji](https://github.com/jieallure/jie-allure-website/commit/1312cac48f184b358335ecad65ba09edee281494) · Acuan visual `dda0cbe`

**Rekomendasi — tahan rilis.** Alur katalog utama lulus. Cadangan publik berbeda dari Supabase dan tujuan akhir tautan Shopee belum terverifikasi. Tidak ada merge, deployment produksi, perubahan database, atau perubahan foto.

## Pengukuran beranda

Chromium 156.0.8078.79 headless, Lighthouse CLI 13.8.0, server HTTP lokal, salinan build dengan thumbnail responsif dan Supabase publik. Profil mobile bawaan dan preset desktop. Angka ini berlaku untuk beranda, bukan data pengguna lapangan, Safari fisik, atau skor halaman detail.

| Profil | Performance | Accessibility | Best Practices | SEO | LCP median | CLS median | TBT median |
|---|---:|---:|---:|---:|---:|---:|---:|
| Mobile | 100 | 100 | 100 | 100 | 1,4 dtk | 0,002 | 82 ms |
| Desktop | 100 | 100 | 100 | 100 | 0,4 dtk | 0,0008 | 0 ms |

[Data enam pengukuran](./lighthouse-v1.1.csv). Keempat skor mencapai 100 pada tiap pengulangan akhir.

Sebelum perbaikan, Best Practices 96 pada kedua profil akibat permintaan favicon yang menghasilkan HTTP 404. Setelah menambahkan favicon SVG, pemeriksaan console Lighthouse lulus. Satu pengukuran awal setelah perbaikan memberi Performance mobile 98. Tiga pengulangan akhir dilakukan secara berurutan. Angka dapat berubah menurut beban CPU dan jaringan.

## Uji fungsi

Playwright menjalankan alur toko publik pada 390 dan 1440 piksel dengan Supabase, serta 320 piksel dengan permintaan REST diblokir untuk memaksa JSON. Uji cadangan tetap mengizinkan pemuatan aset dan skrip eksternal.

| Area | Hasil dan cakupan |
|---|---|
| Navigasi | Lulus untuk tautan lewati konten, logo, menu, Discover, tombol hero, footer, Our Story, Footwear, kembali dari detail dan tautan antarlaman. Lima foto Footwear berhasil dimuat. Tautan masuk ke #collections kini mengarah ke katalog jika lookbook kosong. |
| Pencarian | Nama, merek, kode huruf kecil, hasil kosong dan reset lulus. Jumlah hasil filter sesuai data. Semua 5, Outerwear 2, Bottoms 2, Shoes 1. |
| Kategori baru | Simulasi respons katalog dengan produk Accessories pada 320 px lulus. Filter otomatis muncul setelah muat ulang, dapat digabungkan dengan pencarian dan direset. Tautan lookbook dengan data simulasi juga lulus. Tidak ada langganan pembaruan waktu nyata. |
| Dialog dan galeri | Lima produk aktif dan empat produk cadangan diuji. Enter, Escape, kembali ke katalog, fokus, panah galeri, pergantian gambar dan thumbnail detail lulus. Foto utama JA-020-P dan JA-020-T kini masuk galeri dialog tanpa menggandakan URL. |
| Harga | Harga kartu, dialog dan halaman produk sesuai dengan sumber aktif pada tiap skenario. Seluruh produk live berstatus verification_pending. Harga marketplace serta stok belum dikonfirmasi. |
| Tautan pembelian | URL sesuai data pada dialog dan detail. Atribut target dan rel diperiksa. Kelima klik live membuka tab baru tanpa window.opener dalam uji dengan intersepsi tujuan. Akses jaringan Shopee belum terverifikasi. |
| Console dan tautan rusak | Tidak ditemukan error JavaScript atau HTTP gagal dalam penelusuran toko normal setelah perbaikan. Pemblokiran REST yang disengaja menghasilkan error jaringan yang diharapkan. Probe Lighthouse ke /robots.txt menghasilkan 404 pada server lokal. File ini opsional dan bukan tautan navigasi. |
| Aksesibilitas | axe-core tidak menemukan pelanggaran pada beranda dan dialog pertama di 320 px. Tab dan Shift+Tab tetap dalam dialog, Escape mengembalikan fokus ke kartu. |

## Audit data baca-saja

GET ke public_catalog_products menghasilkan lima baris. Dari 20 entri products.json, empat ditandai terbit. Hanya tiga kode yang sama-sama terbit. Ketiganya memiliki URL affiliate, foto utama dan galeri yang sama, tetapi harga berbeda. Nama JA-019-S di JSON memiliki awalan tambahan “Findal”.

| Kode | Supabase (Rp) | JSON terbit (Rp) | Gambar unik live |
|---|---:|---:|---:|
| JA-001-T | 229.000 | 208.390 | 3 |
| JA-001-P | 109.000 | 101.184 | 1 |
| JA-019-S | 149.744 | 155.800 | 1 |
| JA-020-P | 168.520 | — | 3 |
| JA-020-T | 331.550 | — | 4 |
| JA-015-B | — | 271.078 | — |

Lookbook terbit dan siap tampil serta outfit terbit sama-sama berjumlah nol pada kedua sumber. Halaman editorial tanpa konten terbit dan panel admin tidak termasuk alur pembeli aktif.

**Risiko saat Supabase gagal** — dua produk menghilang, satu produk yang tidak muncul di katalog live kembali ditampilkan, dan tiga harga berubah. Ekspor ulang cadangan publik dari snapshot terverifikasi tanpa menghapus draf, pastikan status JA-015-B, lalu ulangi uji kegagalan REST. Audit ini tidak menimpa JSON.

## Keamanan dan integritas

- Pemeriksaan defensif pada kode publik dan perilaku browser. Tautan marketplace di beranda dan detail menerima URL HTTPS absolut tanpa kredensial. Tab baru memakai noopener, noreferrer dan sponsored. Tujuan detail lookbook dibatasi ke origin situs. Label dinamis memakai textContent.
- Kunci publik Supabase digunakan untuk membaca katalog. Tidak ditemukan kunci rahasia Supabase dalam pemeriksaan pola berkas klien. Hak akses tulis dan kebijakan RLS tidak diuji. SDK Supabase halaman detail masih dimuat dari CDN dengan versi mayor 2.
- Pohon Git assets sama dengan main pada 25697c5, dengan ID 9dad9ee0a387e81e1115735f0f7802af3f28a2e5. Tidak ada perubahan foto sumber di luar direktori tersebut. Thumbnail dibuat pada salinan build. Tidak ada unggahan ke Storage.
- Enam URL pendek unik s.shopee.co.id termasuk satu khusus cadangan. Permintaan HEAD ke semuanya dihentikan proxy dengan HTTP 403 saat membuka koneksi. Status ini tidak membuktikan tautan mati. Validasi landing page, produk tujuan, harga, dan atribusi di jaringan yang dapat mengakses Shopee sebelum rilis.
