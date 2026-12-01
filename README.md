# Dana Kaget - Aplikasi Transaksi Mobile (PWA)

Aplikasi dompet digital dan transaksi mobile **Dana Kaget** yang dapat langsung diakses dan dipasang di layar utama HP (Android & iPhone) seperti aplikasi native.

## Fitur Utama

1. **Beranda**: Saldo utama, Isi Saldo, Kirim, Minta, Amplop Dana Kaget (Buat & Klaim), 8 layanan tagihan/PPOB, penawaran, dan mutasi terakhir.
2. **Aktivitas**: Pencarian transaksi, filter kategori, ringkasan uang masuk & keluar, serta struk transaksi.
3. **QR**: Pemindai QRIS (simulasi bayar merchant & scan Dana Kaget) serta QR & Kode Bayar Saya.
4. **Dompet**: Rincian aset, rekening/kartu bank tersimpan, kantong target tabungan, dan voucher.
5. **Profil**: PIN 6 digit (bawaan: `123456`), kunci biometrik, mode gelap, edit profil, reset data simulasi, dan menu **Pasang di Layar Utama HP**.

## Cara Mengakses & Memasang di HP Sebagai Aplikasi

### Opsi 1: Lewat Wi-Fi Lokal (Dari Laptop Ini)

1. Pastikan HP dan laptop terhubung ke **jaringan Wi-Fi yang sama**.
2. Klik dua kali file **`jalankan-di-hp.bat`** di folder ini.
3. Akan muncul alamat IP, misalnya `http://192.168.1.10:8080`.
4. Buka alamat tersebut di browser HP (**Chrome** di Android atau **Safari** di iPhone).
5. Pasang ke layar utama HP:
   - **Android (Chrome)**: Ketuk ikon titik tiga (`⋮`) di kanan atas -> pilih **Tambahkan ke layar utama** (*Add to Home screen*).
   - **iPhone (Safari)**: Ketuk tombol **Bagikan** (kotak dengan panah ke atas) -> pilih **Tambah ke Layar Utama** (*Add to Home Screen*).

### Opsi 2: Online (HTTPS — Bisa Diakses Dari Mana Saja & Auto-Install PWA)

Untuk mengaktifkan *install* PWA otomatis (WebAPK Android + mode offline penuh dari mana saja):

1. Buka [Netlify Drop](https://app.netlify.com/drop) atau upload folder ini ke GitHub Pages / Cloudflare Pages.
2. Buka link HTTPS yang dihasilkan di Chrome/Safari HP Anda.
3. Ketuk tombol **Pasang Aplikasi** (ikon HP di pojok kanan atas aplikasi atau di menu **Profil -> Pasang di Layar Utama HP**).
