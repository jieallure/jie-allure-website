# Pengujian etalase visual-refinement-v1.1

Jalankan dari akar repositori dengan Python 3.12, Pillow 11.3.0, Node 24 dan Chromium. Gunakan direktori staging baru. Jangan menjalankan generator thumbnail di akar repositori karena generator menulis ulang index.html.

```sh
set -e
npm ci --prefix qa --ignore-scripts --no-audit --no-fund
export CHROMIUM_PATH="$(command -v chromium)"
node qa/rls.mjs
node qa/studio.mjs
site=$(mktemp -d)/public
python3 scripts/stage-public.py "$site"
generator="$PWD/scripts/build-thumbnails.py"
(cd "$site" && python3 "$generator")
python3 scripts/stage-public.py "$site" --verify
node qa/storefront.mjs "$site"
```

Uji etalase menyajikan paket lokal melalui intersepsi Playwright. Semua koneksi eksternal diblokir atau disimulasikan. Uji Studio menggunakan data sintetis dan uji peran memakai PostgreSQL dalam memori.

## Cakupan dan batasan

- Chromium pada lebar 320, 390, 768 dan 1440 piksel dengan rasio piksel 1. Pemeriksaan mencakup menu seluler, filter, pencarian, reset, dialog, keyboard, tautan afiliasi, halaman produk, footwear, outfit kosong, dan pengalihan halaman lama.
- Simulasi kegagalan mencakup gambar tidak tersedia, API gagal, salinan lokal gagal lalu pulih, respons API kosong, serta penyaringan produk yang tidak diterbitkan.
- Pengukuran gambar menghitung ukuran berkas yang dipilih browser untuk semua kartu setelah digulir. Batas regresi 500.000 byte berlaku untuk katalog uji saat ini. Tinjau kembali saat jumlah produk berubah.
- Lima gambar kartu varian 480 piksel dari build awal berjumlah 2.058.223 byte. Build baru memilih 132.848 byte. Selisih ini khusus gambar kartu dan tidak memperkirakan waktu muat seluruh situs.
- Salinan lokal mencakup lima produk dan belum berisi Look atau Outfit terbit. Sebelum rilis, jalankan juga `python3 scripts/check-catalog-backup.py` dengan akses baca Supabase. Pengujian lokal tidak membuktikan kesamaan dengan produksi.

## Hasil audit lokal

Keempat ukuran layar lulus. Build menghasilkan thumbnail untuk 13 gambar dan verifikasi paket menerima 59 berkas. Simulasi Studio pada 390 dan 1440 piksel serta pemeriksaan peran lokal lulus.

| Lighthouse beranda | Seluler | Desktop |
|---|---:|---:|
| Performa | 99 | 100 |
| Aksesibilitas | 100 | 100 |
| Praktik terbaik | 96 | 96 |
| SEO | 100 | 100 |
| LCP | 1,8 detik | 0,4 detik |
| CLS | 0 | 0 |
| TBT | 100 ms | 0 ms |

Satu pengukuran akhir per profil memakai server HTTP Python lokal. Google Fonts dan Supabase tidak dapat dijangkau melalui proksi. Browser menggunakan font dan katalog cadangan. Kebijakan cache server produksi belum diuji. Skor aksesibilitas otomatis belum mencakup pengujian manual pembaca layar.
