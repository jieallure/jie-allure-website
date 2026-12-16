# JIE ALLURE v1.1 · Checklist kesiapan produksi tahap 2

**HOLD.** Hasil simulasi tidak memberi izin untuk melakukan merge, deploy, migrasi, penghapusan sumber atau penulisan ulang riwayat.

## Selesai pada branch kandidat

- [x] Seluruh 22 produk dan metadata berada dalam arsip sementara terpisah dari Git. Verifikasi SHA-256 dan pemulihan sembilan file lulus. Berkas tujuan yang sudah ada ditolak.
- [x] Snapshot publik lima produk, 12 gambar unik, dan paket 51 file lolos pemeriksaan. Studio, SQL dan data admin tidak disajikan di preview.
- [x] Uji Studio pada 390 dan 1440 px dengan sesi dan data sintetis. Tidak ada email, koneksi database aktual atau upload.
- [x] Uji lokal kebijakan RLS, proyeksi katalog, hak efektif TRUNCATE dan akses admin. Transaksi simulasi diakhiri dengan rollback.
- [x] GitHub Actions pada [PR #1](https://github.com/jieallure/jie-allure-website/pull/1) menjalankan build dan simulasi. Upload Pages dan deploy dilewati.
- [x] Live preview privat aktif saat pemeriksaan. Server memakai direktori sementara khusus hasil build. Uji HTTP, fallback, pengalihan halaman lama dan pengecualian 11 jalur internal lulus.

## Tindakan pemilik yang memerlukan perangkat, akses atau keputusan

### 1. Penyimpanan dan kunci · lakukan sebelum workspace berakhir

- [ ] Ikuti [panduan MacBook](mac-backup.md) di akun pemilik. Pilih dua volume terenkripsi dan simpan salinan tambahan arsip serta jalur pemulihan kunci secara terpisah.
- [ ] Uji pemulihan tanpa Cloud dan pastikan sembilan file serta 22 kode unik. Jangan menghapus sumber awal.

### 2. GitHub dan akses admin

- [ ] Tinjau akses repo, fork, cache, unduhan dan artefak historis. Tentukan kebijakan retensi tanpa mengubah riwayat saat ini.
- [ ] Wajibkan status **build** dan **simulation** untuk merge ke main. Batasi deployment dengan persetujuan pemilik pada environment github-pages jika tersedia. Pemeriksaan PR tidak otomatis menjadi aturan proteksi.
- [ ] Sediakan origin HTTPS admin terbatas serta akun uji khusus staging. Izinkan URL callback persis untuk studio.html pada origin tersebut. Jangan memberikan kunci privat, token atau kata sandi melalui PR atau chat.

### 3. Supabase dan Storage

- [ ] Setujui lingkungan staging yang benar-benar terpisah. Bandingkan skema aktual, pemilik view, grant turunan, daftar admin dan kebijakan bucket dengan [usulan SQL](../security/rls-review.md).
- [ ] Beri persetujuan terpisah sebelum perubahan database apa pun. Blok editorial mencabut akses tabel lama. Sediakan view pengganti dan migrasikan klien serta pemeriksaan sinkronisasi terlebih dahulu.
- [ ] Tentukan bucket privat untuk draf dan tetapkan media yang boleh menjadi publik. Upload Studio saat ini masih menargetkan bucket publik.

### 4. Pemeriksaan eksternal dan persetujuan akhir

- [ ] Verifikasi lima tujuan Shopee, harga, stok dan atribusi pada jaringan yang dapat mengaksesnya. Periksa tampilan dan interaksi di Safari iPhone.
- [ ] Setujui merge dan deployment secara eksplisit setelah bukti di atas lengkap. Push ke main masih dapat memicu deployment.

## Pekerjaan teknis setelah akses staging tersedia

Tim teknis dapat menyiapkan salinan Studio terisolasi, mengatur endpoint staging pada salinan tersebut, menguji magic link dan logout, memeriksa kebijakan aktual, menguji operasi sintetis dan memeriksa ulang performa. Jangan menggunakan studio.html dari branch langsung untuk staging karena endpoint bawaan masih mengacu ke proyek saat ini. Semua penulisan memerlukan persetujuan.

## Mengulang pengujian tanpa database aktual

Gunakan Node 24, Python 3.12, Pillow 11.3.0 dan Chromium. Jalankan dari akar checkout kandidat.

```sh
npm ci --prefix qa --ignore-scripts --no-audit --no-fund
node qa/rls.mjs
CHROMIUM_PATH="$(command -v google-chrome)" node qa/studio.mjs
```

Di macOS gunakan CHROMIUM_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome". Skrip Studio mencegat seluruh permintaan dan hanya memakai data uji. Simulasi SQL membaca blok dari dokumen peninjauan. Jangan mengganti database in-memory dengan URL server.

## Mengulang preview toko

```sh
python3 scripts/live-preview.py
```

Buka http://127.0.0.1:3000/ pada komputer yang sama. Pada Cloud privat dengan portal HTTP terautentikasi gunakan `python3 scripts/live-preview.py --cloud`. Perintah membaca katalog publik, membangun salinan baru, memeriksa daftar berkas lalu membuka listener. Jangan sajikan root repositori. Preview memerlukan jaringan untuk pembacaan publik awal dan berhenti jika validasi gagal. Bangun ulang sesudah perubahan kandidat.

Untuk pemeriksaan tanpa server, jalankan `python3 scripts/check-catalog-backup.py`, `python3 scripts/stage-public.py`, `(cd _site && python3 ../scripts/build-thumbnails.py)` lalu `python3 scripts/stage-public.py --verify` di checkout baru. Jangan mengganti snapshot dengan ekspor Studio.
