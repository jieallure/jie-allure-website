# JIE ALLURE v1.1 · Integritas data dan kesiapan rilis

13 Desember 2026 UTC · [PR #1](https://github.com/jieallure/jie-allure-website/pull/1) · [Kode katalog](https://github.com/jieallure/jie-allure-website/commit/7a78414f520ac358c15606857f1150be475b6157) · [Preview](https://github.com/jieallure/jie-allure-website/commit/318cb039fd9bea47231a5a9c421fc4755e8e92b0)

**Rekomendasi — tahan rilis.** Selisih cadangan katalog sudah diselesaikan. Tujuan akhir affiliate Shopee belum terverifikasi. Audit akses publik tidak mengesahkan seluruh kebijakan database yang terpasang. Tidak ada perubahan ke database, Storage, main atau produksi.

## Sumber data dan publikasi

Pada 02.06 UTC, GET anonim ke public_catalog_products mengembalikan HTTP 200 dengan rentang 0–4 dari total 5. Kelima baris memiliki is_published bernilai true. Semua masih berstatus verification_pending untuk marketplace. Pencocokan data tidak mengubah status ini.

| Kode | Supabase dan cadangan publik (Rp) | Gambar unik |
|---|---:|---:|
| JA-001-T | 229.000 | 3 |
| JA-019-S | 149.744 | 1 |
| JA-001-P | 109.000 | 1 |
| JA-020-P | 168.520 | 3 |
| JA-020-T | 331.550 | 4 |

- Semua kolom proyeksi publik, termasuk nama, harga, kategori, galeri dan marketplace, sama dengan JSON. Dari 20 kode awal, seluruhnya dipertahankan dan 2 kode ditambahkan. Hasilnya 22 kode unik, terdiri atas 5 terbit dan 17 tidak ditampilkan. Perbandingan objek JSON terhadap 9b41b57 memastikan 16 draf lama identik.
- **JA-015-B** tidak menghasilkan baris pada proyeksi publik maupun kueri anonim kolom is_published tabel products. Akses publik tidak membedakan baris tersembunyi dan baris yang tidak ada. Di JSON hanya is_published diubah menjadi false. Harga lama Rp271.078, foto, tautan dan metadata tetap tersedia di arsip.
- Supabase tetap menjadi sumber utama. Respons kosong yang berhasil tidak memicu cadangan. Hanya kegagalan baca yang memuat modul lokal dan products.json. Modul mengambil kolom publik serta mengabaikan catatan Studio dan metadata lama. Cadangan adalah snapshot, bukan sinkronisasi otomatis. Jalankan `python scripts/check-catalog-backup.py` dari repositori sebelum rilis dan sesudah pembaruan katalog untuk mendeteksi perbedaan tanpa menulis ke Supabase.
- Tujuh gambar dari Storage disalin ke catalog-backup dan diperiksa ulang dengan SHA-256. Lima gambar lain memakai aset lokal yang ada. Pohon Git assets tetap sama dengan main 25697c5, ID 9dad9ee0a387e81e1115735f0f7802af3f28a2e5. Tidak ada foto sumber yang diedit. Build melewati pembuatan thumbnail untuk FAHE-cover.webp, FAHE-portrait.webp dan ashley-tote-beige.webp karena decoder gagal. Ketiganya di luar 12 gambar aktif.

## Uji kegagalan dan pemulihan

Playwright dengan Chromium 156.0.8078.79 menguji build lokal. Server aplikasi tetap aktif. Pengujian ini memutus akses Supabase, bukan seluruh internet.

| Skenario | Hasil |
|---|---|
| Supabase aktif, 390 px | Lima produk. Navigasi, menu, filter, pencarian, reset, dialog, fokus, galeri, harga, detail dan Footwear lulus. |
| Seluruh host Supabase diblokir, 320 dan 1440 px | Alur yang sama lulus. Semua 12 gambar berhasil didekode di galeri dan detail. Permintaan REST yang diblokir menghasilkan error jaringan yang disengaja. |
| Respons sukses dengan daftar kosong, simulasi | Tidak ada produk yang muncul dan tidak ada permintaan products.json, termasuk detail JA-001-T. |
| Kembali ke data publik | Lima produk kembali tampil tanpa memuat products.json. JA-015-B tidak tampil di katalog maupun melalui URL detail, baik dengan data publik maupun cadangan. |
| Halaman preview katalog dan produk | Lulus untuk data publik, respons kosong dan kegagalan akses. Preview lookbook juga menghormati is_published dan tidak memakai JSON saat respons sukses kosong. |

## Audit RLS baca-saja

Pemeriksaan memakai SQL yang tersimpan di Git dan GET anonim dengan kunci publik. Tidak ada perintah SQL yang dijalankan, percobaan tulis, login admin, atau pembacaan isi draf.

- [schema.sql](../../supabase/schema.sql) mengaktifkan RLS untuk products, looks, outfits dan admin_users. SELECT publik pada ketiga tabel konten dibatasi ke is_published. Pengelolaan konten memakai predikat admin pada USING dan WITH CHECK. Allowlist dibatasi ke admin.
- GET anonim dengan filter is_published=false dan hanya kolom status pada masing-masing tabel konten menghasilkan HTTP 200 dengan nol baris. Hasil ini konsisten dengan pembatasan akses, tetapi tidak membuktikan keberadaan draf atau konfigurasi RLS aktual. Lookbook siap terbit dan outfit terbit masing-masing nol.
- [Proyeksi publik](../../supabase/public_catalog_products.sql) memfilter publikasi dan tidak memilih verification_notes atau extra_data mentah. **Perlu konfirmasi hak kolom** karena schema.sql juga memberi SELECT pada tabel dasar, sedangkan skrip view memakai skema kolom datar yang berbeda dari skema JSONB awal. RLS membatasi baris. Sebelum rilis, periksa grant aktual agar catatan internal tidak tersedia melalui tabel dasar. Hak kolom sensitif tidak diuji dengan mengambil isinya.
- [Kebijakan Storage](../../supabase/storage-policies.sql) mendefinisikan bucket publik dan membatasi unggah, pembaruan dan penghapusan ke admin terautentikasi. Akses baca foto publik berhasil. Audit tidak menguji hak tulis atau memverifikasi isi pg_policies pada server.
- **Batas privasi** — RLS tidak berlaku pada file statis GitHub. Draf dan catatan lama di products.json tetap dapat dibaca oleh pihak yang memiliki akses ke file, walaupun tidak ditampilkan toko. Pisahkan metadata privat dari artefak publik sebelum menyimpan data rahasia. Halaman editorial statis shop-look-preview.html masih memuat referensi lama ke Ashley Tote di luar katalog dinamis.

## Affiliate

Tautan yang ditampilkan pada kartu detail dan dialog sesuai data Shopee, dengan HTTPS, target tab baru serta noopener, noreferrer dan sponsored. Pemeriksaan HEAD terhadap lima URL aktif dan URL arsip JA-015-B dihentikan proxy dengan HTTP 403 saat membuat koneksi. Tidak ada bukti bahwa tautan mati atau valid di Shopee. Konfirmasi tujuan produk, harga, stok dan atribusi komisi di jaringan yang dapat menjangkau Shopee sebelum produksi.

## Lighthouse beranda

Lighthouse CLI 13.8.0, build lokal dengan thumbnail responsif, data publik aktif. Median tiga pengulangan berurutan setelah uji awal, profil mobile bawaan dan preset desktop. Skor ini tidak mengukur halaman detail atau perangkat fisik.

| Profil | Performance | Accessibility | Best Practices | SEO | LCP | TBT |
|---|---:|---:|---:|---:|---:|---:|
| Mobile | 99 | 100 | 100 | 100 | 1,36 dtk | 120,5 ms |
| Desktop | 100 | 100 | 100 | 100 | 0,35 dtk | 0 ms |

[Delapan hasil mentah](./lighthouse-integrity-v1.1.csv) mencakup pengukuran awal (0) dengan Performance mobile 96 dan TBT 239 ms. Ketiga uji berikutnya masing-masing mencapai 99, memenuhi target minimum dan satu poin di bawah hasil median QA awal. Tidak ada perubahan CSS atau layout.

[QA awal dan selisih sebelum sinkronisasi](https://github.com/jieallure/jie-allure-website/blob/9b41b57de274f66e5b2fe948be888d3f11ffbb93/docs/qa/final-v1.1.md) · [Data pengujian sebelumnya](./lighthouse-v1.1.csv)
