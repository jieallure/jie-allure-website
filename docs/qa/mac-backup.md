# MacBook · Simpan dan pulihkan arsip v1.1

**Prioritas pertama pemilik.** Lakukan sebelum workspace Cloud berakhir. Prosedur ini menyalin snapshot lengkap sebelum pemisahan katalog publik, termasuk sembilan berkas dan 22 produk. Ini bukan ekspor akun Supabase atau salinan semua foto Storage. Skrip tidak mengubah database atau menghapus sumber.

## Persiapan satu kali

1. Aktifkan FileVault di Mac dan gunakan drive eksternal terenkripsi APFS yang terpisah untuk kunci. Gunakan folder privat di luar Git, iCloud Drive bersama, dan folder sinkronisasi tim. Contoh di bawah mengasumsikan nama drive **Kunci JIE**. Sesuaikan namanya jika berbeda.
2. Buka Terminal. Pastikan `python3 --version`, `gpg --version`, dan `codex tcp-tunnel --help` tersedia. Jika memakai Homebrew, instal kebutuhan yang belum ada dengan `brew install python gnupg`. Gunakan Codex CLI yang mendukung koneksi Cloud dan masuk dengan akun pemilik.
3. Gunakan ID lingkungan dan fingerprint SSH yang diberikan secara privat di percakapan. Jangan menaruh kata sandi, kunci atau isi JSON di chat maupun GitHub. Jika fingerprint berbeda, batalkan dan verifikasi lingkungan terlebih dahulu.

## Salin dan cek

Jalankan blok ini dari Terminal. Perintah mengunduh alat dari commit tetap. Verifikasi SHA-256 sebelum menjalankannya.

```sh
umask 077
A="$HOME/JIE-Vault/v1.1"
K="/Volumes/Kunci JIE/JIE-v1.1"
mkdir -p "$A"
test -d "/Volumes/Kunci JIE" && mkdir -p "$K"
cd "$A"
curl -fsSLo mac-vault.py https://raw.githubusercontent.com/jieallure/jie-allure-website/08e541964e0011af4878da9be6a160a329467d0c/scripts/mac-vault.py
echo '414be98a207b655da913dd13f65cac6ef87cccad682811e3c2a5b46717bf2ce7  mac-vault.py' | shasum -a 256 -c -
```

Lanjutkan hanya bila hasilnya **mac-vault.py: OK**. Ganti ID di bawah dengan ID lengkap dari chat. SSH memakai koneksi Codex pemilik, bukan token dalam URL.

```sh
python3 mac-vault.py backup "$A" "$K" --environment 'ID_LINGKUNGAN_DARI_CHAT'
```

Tunggu pesan **OK: 9 files, 22 unique products, all SHA-256 checks passed.** Skrip tidak menimpa berkas yang sudah ada. Jika koneksi terputus, pertahankan salinan parsial, pilih dua subfolder baru dan ulangi. Jangan hapus sumber Cloud.

## Uji pemulihan dari Mac

Langkah ini tidak membutuhkan jaringan. Jika Terminal dibuka kembali, tetapkan ulang A dan K.

```sh
A="$HOME/JIE-Vault/v1.1"
K="/Volumes/Kunci JIE/JIE-v1.1"
cd "$A"
python3 mac-vault.py verify "$A" "$K"
python3 mac-vault.py restore "$A" "$K" --output "$A/Uji-01"
```

Hasil pemulihan berupa berkas asli **tanpa enkripsi tambahan** di dalam folder privat FileVault. Buka products.json secara lokal dan cocokkan 22 produk. Untuk uji berikutnya gunakan folder baru. Jangan unggah hasil pemulihan ke repositori atau mengimpornya otomatis ke Studio.

## Kapan backup dianggap permanen?

- [ ] Mac menyimpan arsip terenkripsi, manifest dan alat pemulihan. Kunci berada di volume terenkripsi terpisah.
- [ ] Ada salinan kedua arsip di lokasi privat lain dan jalur pemulihan kunci yang terpisah. Pastikan Time Machine atau sinkronisasi otomatis tidak menggabungkan kunci dengan arsip.
- [ ] Uji dari tujuan penyimpanan berhasil tanpa akses Cloud. Catat tanggal dan hasilnya tanpa menyertakan nilai kunci. Lepas drive kunci setelah selesai.
- [ ] Jadwalkan ekspor terpisah untuk data Supabase dan media baru. Snapshot v1.1 ini tidak mengikuti perubahan database berikutnya.
