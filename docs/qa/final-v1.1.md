# JIE ALLURE v1.1 · Keamanan kandidat rilis

13 Desember 2026 UTC · [PR #1](https://github.com/jieallure/jie-allure-website/pull/1) · [Kode yang diuji](https://github.com/jieallure/jie-allure-website/commit/b8f18bde31315a018642caf91341836e44c37cd2)

**Status HOLD.** Kandidat pada branch telah diperketat. Situs produksi dan riwayat lama belum berubah. Belum ada persetujuan rilis. Lihat [checklist produksi](release-checklist.md) dan [rekomendasi SQL](../security/rls-review.md).

## Data dan pemulihan

- Snapshot berisi lima produk terbit dan 12 gambar unik. Pemeriksaan baca-saja membandingkan kode, harga, kategori, metadata tampilan, galeri, dan tujuan marketplace dengan proyeksi Supabase. Tujuh salinan Storage diperiksa menggunakan SHA-256. Foto asli tidak diedit.
- Arsip privat sementara menyimpan seluruh 22 produk beserta metadata awal dan delapan berkas sumber lain. Salinan sumber dipertahankan. Pemulihan AES-256 diuji ke direktori baru. Semua hash berkas cocok dengan sumber dan 22 kode unik ditemukan. Arsip dan kunci tidak masuk Git. Keduanya masih berada dalam satu lingkungan sementara, sehingga kehilangan lingkungan tetap berisiko.
- Hanya data yang diperlukan tampilan yang masuk JSON publik. Draf, catatan verifikasi, metadata komisi, catatan kurasi dan data editorial yang belum diterbitkan dikeluarkan. Data Footwear terbatas pada lima referensi visual yang sudah ditampilkan.
- Supabase tetap utama. Respons kosong yang berhasil tidak mengaktifkan cadangan. Klien produk hanya meminta atribut publik, termasuk tiga atribut per marketplace. Langkah ini tidak membatasi permintaan langsung ke API. Pengamanan view dan izin server tetap perlu ditinjau.

## Audit paparan

| Permukaan | Temuan dan penanganan |
|---|---|
| JSON, SQL dan HTML | Arsip gabungan, seed SQL, halaman statis lama dan markup awal outfit memuat data yang tidak layak menjadi cadangan publik. Seed dipensiunkan dan halaman produk editorial lama diarahkan ke katalog. |
| Paket Pages | Workflow lama mengunggah akar repo. Paket baru memuat 51 berkas dari daftar izin termasuk thumbnail. Sebelas jalur uji di luar daftar menghasilkan 404, termasuk Studio, preview, SQL, arsip ZIP dan dokumentasi. Studio tetap ada di sumber dan membutuhkan origin admin terpisah sebelum transisi. |
| Git | Pemeriksaan 253 commit yang terjangkau sebelum perubahan mencakup 238 blob teks unik. Pola data katalog internal atau referensi produk nonpublik ditemukan dalam 67 versi berkas, termasuk snapshot, seed SQL dan halaman lama. Pola kunci privat, token GitHub, URL PostgreSQL berkredensial dan kunci rahasia Supabase yang diperiksa tidak menghasilkan kecocokan. Ini pemeriksaan pola terbatas, bukan jaminan bebas rahasia. |
| Batas perlindungan | Mengubah paket tidak mencabut akses ke commit lama, branch lain, aset asli di Git, cache, fork atau artefak terdahulu. Akses repo dan retensi artefak perlu ditinjau pemilik. Tidak ada penulisan ulang riwayat. |
| Supabase | Audit anonim terdahulu tidak menampilkan draf. Kebijakan aktif, hak kolom dan TRUNCATE belum dikonfirmasi pada server. Tidak ada SQL yang dijalankan atau perubahan Storage. |
| Affiliate | URL yang ditampilkan cocok dengan data publik. Proxy sebelumnya mengembalikan 403 saat pemeriksaan Shopee. Tujuan akhir, stok, harga marketplace dan atribusi tetap belum terverifikasi. |

## Hasil QA

- [GitHub Actions pada PR](https://github.com/jieallure/jie-allure-website/actions/runs/49055984845) lulus untuk sinkronisasi, staging, pembuatan thumbnail dan validasi paket. Upload Pages dan deploy dilewati.
- Uji lokal menolak tujuh kondisi berupa draf, atribut internal, catatan komisi bersarang, kode ganda, harga berbeda, produk hilang dan tambahan file di paket.
- Playwright Chromium menguji navigasi, pencarian, filter, reset, dialog, keyboard, 12 gambar, thumbnail, detail, harga, URL pembelian dan Footwear. Lulus dengan Supabase aktif di 390 px dan host Supabase diblokir di 320 serta 1440 px. Permintaan yang sengaja diblokir menghasilkan error jaringan yang diharapkan. Produk nonpublik tidak dapat ditampilkan lewat detail saat live maupun fallback.
- Pemeriksaan ini tidak mencakup Safari fisik, login admin, pembayaran, atau akses tulis database.

## Lighthouse beranda

Lighthouse 13.8.0 pada build lokal. Median lima uji per profil, dengan [seluruh hasil pengukuran](lighthouse-security-v1.1.csv).

| Profil | Performance | Accessibility | Best Practices | SEO | LCP median |
|---|---:|---:|---:|---:|---:|
| Mobile | 100 | 100 | 100 | 100 | 1,43 detik |
| Desktop | 100 | 100 | 100 | 100 | 0,36 detik |

Desktop mencapai 100 pada setiap uji. Mobile mencapai 100 pada empat uji dan 88 pada uji ketiga dengan TBT 492 ms. Target Performance mobile minimal 99 terpenuhi pada median, belum konsisten pada setiap pengukuran. Penyebab lonjakan belum dipastikan.

[Pengukuran integritas sebelumnya](lighthouse-integrity-v1.1.csv) · [Pengukuran awal](lighthouse-v1.1.csv)
