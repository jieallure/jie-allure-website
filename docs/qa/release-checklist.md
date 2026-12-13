# Checklist produksi v1.1

**HOLD — belum disetujui untuk produksi.**

## Sudah diperiksa

- [x] Salinan sumber lengkap dan arsip terenkripsi sementara berada di luar Git. Uji pemulihan cocok dengan sumber.
- [x] Hanya produk publik dan atribut tampilan yang masuk snapshot toko. Aset asli tidak berubah.
- [x] Alur toko aktif dan cadangan diuji pada build lokal.
- [x] PR menjalankan pemeriksaan tanpa upload Pages atau deploy.
- [x] Pemeriksaan memblokir data berbeda, respons tidak lengkap, katalog kosong tak terduga, file tambahan dan gambar cadangan yang tidak sesuai.
- [x] Laporan [hasil QA](final-v1.1.md) mencatat risiko Git, akses server dan variasi performa.

## Sebelum persetujuan rilis

- [ ] Pindahkan arsip ke penyimpanan privat permanen dan kunci ke pengelola rahasia terpisah. Ulangi pemulihan dari lokasi tujuan dan cocokkan hash serta jumlah produk. Pertahankan sumber asli.
- [ ] Tinjau akses GitHub, cache, fork dan artefak lama. Rencana penanganan riwayat memerlukan persetujuan terpisah. Jangan menganggap versi lama sudah privat.
- [ ] Siapkan origin admin terproteksi dan uji login Studio. Periksa daftar URL pengalihan autentikasi sebelum menghentikan rute lama.
- [ ] Tinjau [usulan SQL](../security/rls-review.md) terhadap skema aktual dan hak efektif. Dapatkan persetujuan terpisah sebelum perubahan apa pun. Konfirmasi pembatasan atribut internal, akses nonadmin, TRUNCATE dan pemisahan Storage.
- [ ] Konfirmasi lima tujuan Shopee dan atribusi di jaringan yang dapat mengakses marketplace.
- [ ] Tinjau variasi Performance mobile dan uji Safari pada iPhone.
- [ ] Wajibkan status build di aturan branch. Periksa ulang commit terakhir dan persetujuan pemilik. Workflow main tetap dipicu oleh push, sehingga merge juga dapat memicu deploy.

## Pemeriksaan otomatis

Pada PR menuju main, workflow menjalankan build dengan akses baca. Pada main, kegagalan build mencegah upload dan deployment. Jangan menjalankan workflow rilis manual tanpa persetujuan. Perubahan katalog setelah pemeriksaan memerlukan pemeriksaan baru. CI tidak menulis ke Supabase atau menyinkronkan data tanpa peninjauan.

Untuk menjalankan pemeriksaan lokal dari akar repo, gunakan direktori staging baru. Gunakan Python 3.12 dan Pillow 11.3.0 seperti workflow.

```sh
python scripts/check-catalog-backup.py
python scripts/stage-public.py
(cd _site && python ../scripts/build-thumbnails.py)
python scripts/stage-public.py --verify
```

Jika gagal, periksa selisih secara privat. Perbarui hanya kolom yang diizinkan, jangan memasukkan ekspor Studio lengkap. Publikasi editorial pertama perlu peninjauan skema fallback sebelum pemeriksaan dapat lulus.
