# JIE ALLURE v1.1 · Release Readiness Phase 2

13 Desember 2026 UTC · [PR #1](https://github.com/jieallure/jie-allure-website/pull/1) · [Kode 08e5419](https://github.com/jieallure/jie-allure-website/commit/08e541964e0011af4878da9be6a160a329467d0c)

**Keputusan — HOLD.** Simulasi dan pemeriksaan paket lulus. Belum ada otorisasi untuk produksi. [Checklist pemilik dan tim teknis](release-checklist.md) · [Backup MacBook](mac-backup.md) · [Usulan RLS](../security/rls-review.md)

## Bukti pengujian tahap 2

| Pemeriksaan | Hasil |
|---|---|
| [GitHub Actions build](https://github.com/jieallure/jie-allure-website/actions/runs/49057575466) | Sinkronisasi publik, staging, thumbnail dan verifikasi file lulus. Upload Pages dan deploy dilewati. |
| [Simulasi GitHub Actions](https://github.com/jieallure/jie-allure-website/actions/runs/49057575516) | Uji PostgreSQL lokal dan Studio dengan permintaan yang dicegat lulus. Tidak menggunakan kredensial proyek. |
| Preview toko | Listener privat Cloud pada port 3000 memberi HTTP 200 dengan no-store dan noindex. Paket berisi 51 file. Sebelas jalur terlarang menghasilkan 404. Pengalihan katalog dan penyembunyian produk nonpublik lulus ketika Supabase aktif maupun diblokir. Tautan sementara disampaikan dalam percakapan. |
| Arsip pemulihan | Alat Mac berhasil memverifikasi dan memulihkan arsip sementara di Linux. Seluruh hash sembilan berkas dan 22 kode cocok. Direktori tujuan yang sudah ada ditolak. Unduhan alat dicocokkan dengan SHA-256. Transfer SSH dari Mac, FileVault dan pemulihan dari drive pemilik belum diuji. |

## Audit Studio

Studio kanonis adalah studio.html. Versi awal gagal memuat JavaScript akibat ekspresi reguler yang salah. Tautan login sebelumnya menunjuk situs produksi. UI juga menyediakan sinkronisasi dan pemulihan dari JSON publik yang tidak lagi memuat metadata lengkap. Risiko utamanya ialah penimpaan metadata oleh snapshot parsial.

- Perbaikan menggunakan callback origin dan path Studio aktif tanpa parameter atau fragmen. Login tidak meminta pembuatan pengguna baru. Kendali tulis, hapus, ekspor dan upload memerlukan verifikasi admin dan snapshot database lengkap. Hasil baca beberapa tabel dimuat sekaligus setelah seluruh halaman berhasil.
- Studio tidak lagi menyimpan salinan privat baru di localStorage. Draf lokal lama tidak dihapus dan tidak dimuat otomatis. Impor file dibatasi untuk peninjauan. Tombol pemulihan dan sinkronisasi dari snapshot publik dipensiunkan. Gunakan arsip privat untuk pemulihan.
- Uji Chromium 390 dan 1440 px mencakup parameter magic link, nonadmin, kegagalan baca sebagian, pagination, penolakan simpan sebelum pemuatan, penolakan tulis, kategori kustom, metadata tambahan, pembuatan draf, pembaruan, penghapusan sintetis, ekspor produk, Lookbook, Outfit dan logout. Seluruh sesi memakai SDK tiruan. Tidak ada email, perubahan database aktual atau unggahan ke Storage.
- Batas audit meliputi autentikasi nyata, perilaku CDN dan SDK aktual, upload media, konkurensi banyak editor, Safari dan origin admin privat. Versi Studio lama bukan kandidat dan tidak disertakan di Pages.

## Simulasi kebijakan

PGlite memakai database baru dalam memori dengan auth.uid tiruan, peran anon dan authenticated, admin sintetis serta contoh tabel datar. Pengujian membaca usulan SQL dari dokumen, menjalankannya di lingkungan sementara dan melakukan rollback. Proyeksi publik hanya menampilkan baris terbit dan tidak membawa atribut internal uji. Pembacaan kolom sensitif oleh anonim ditolak. Pengguna nonadmin tidak memperoleh baris produk atau allowlist, serta tidak bisa menambah baris. Admin dapat melakukan CRUD sintetis. Hak TRUNCATE diperiksa melalui has_table_privilege tanpa menjalankan TRUNCATE.

Pencabutan akses editorial juga memblokir klien lama. Ini membuktikan perlunya migrasi view dan klien sebelum tahap tersebut. Hasil simulasi tidak mengesahkan skema, hak efektif atau kebijakan Storage proyek nyata. Tidak ada SQL yang dikirim ke Supabase.

## Bukti sebelumnya · Final Security Hardening

Bagian berikut menyimpan hasil kandidat keamanan sebelumnya. Skor Lighthouse berasal dari pengujian tersebut. Tahap 2 tidak mengubah tampilan toko atau foto.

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
