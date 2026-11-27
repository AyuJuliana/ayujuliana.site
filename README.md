# Portofolio Ungu & Hijau

Website portofolio pribadi dengan dua sisi:

- **Situs publik** (`/`) — hero dengan nama besar, pita berjalan, tentang, daftar proyek dengan preview gambar, pengalaman, pendidikan, keahlian, dan form kontak.
- **Panel admin** (`/admin`) — login dengan password, lalu kelola profil, proyek (termasuk tanda *kolaborasi*), pengalaman, organisasi, pendidikan, sertifikasi & penghargaan, keahlian, dan pesan dari form kontak.
- **Multi-bahasa** — bawaan Indonesia & English, bisa tambah bahasa lain (mis. 日本語) di **Tampilan → Bahasa situs**. Pengunjung memilih lewat tombol ID / EN di navigasi.
- **Desain & kata bisa diubah tanpa coding** — **Tampilan** (warna, preset tema, font judul, bagian yang tampil) dan **Teks Situs** (semua label menu, judul, tombol).

- **Role** — pengunjung bisa memilih *Semua bidang*, *Data Science*, *Software Engineering*, atau *Quality Assurance*. Proyek, pengalaman, sertifikasi, dan skill yang relevan tampil lebih dulu (sisanya di tombol "Tampilkan lainnya"), ringkasan & jabatan ikut berganti, dan tombol CV menyesuaikan.
- **CV otomatis** — `/cv` membuat CV ATS-friendly dari data portofolio, per role & bahasa, siap dicetak / disimpan sebagai PDF. Atau unggah PDF CV sendiri per role di **Admin → Role**.

Tampilan sudah responsif untuk **HP, iPad/tablet, dan laptop**.

## Cara menjalankan (di VS Code)

1. Pastikan **Node.js 18+** terpasang. Cek di terminal: `node -v`
   (Belum ada? Unduh versi LTS di https://nodejs.org)
2. Buka folder ini di VS Code: **File → Open Folder… → `Dev/portfolio`**
3. Buka terminal VS Code (**Terminal → New Terminal**) lalu jalankan:

   ```bash
   npm install
   cp .env.example .env     # lalu ganti ADMIN_PASSWORD di file .env
   npm run dev
   ```

4. Buka di browser:
   - Situs publik: http://localhost:3000
   - Panel admin: http://localhost:3000/admin (password sesuai `.env`, bawaan `admin123`)

`npm run dev` otomatis me-restart server saat `server.js` diubah. Untuk produksi pakai `npm start`.

### Lihat dari HP / iPad di Wi-Fi yang sama

Cari IP laptop (Mac: **System Settings → Wi-Fi → Details**, mis. `192.168.1.5`), lalu buka `http://192.168.1.5:3000` di HP.

## Struktur folder

```
portfolio/
├── server.js            # Server Express + API
├── data/
│   ├── seed.json        # Data contoh awal
│   └── db.json          # Data asli (dibuat otomatis, jangan dihapus)
├── public/
│   ├── index.html       # Halaman publik
│   ├── css/style.css    # Gaya halaman publik (warna di :root)
│   ├── js/main.js       # Animasi & render data
│   ├── uploads/         # Gambar yang di-upload dari admin
│   └── admin/           # Panel admin (index.html, admin.css, admin.js)
└── .env.example         # Contoh pengaturan
```

## Mengubah warna, font, dan bahasa

Paling mudah lewat admin: **Tampilan** dan **Teks Situs**. Kolom bertanda 🌐 di setiap form punya isi per bahasa — pilih bahasa di tombol "Isi bahasa" di atas form. Kotak kecil ID/EN di samping label berwarna hijau kalau sudah terisi, merah kalau masih kosong (situs akan memakai bahasa utama sebagai cadangan).

Warna bawaan juga bisa diubah di bagian atas `public/css/style.css`.

Link langsung per bahasa: `http://localhost:3000/?lang=id` atau `?lang=en`.

## Role & CV

- Atur role di **Admin → Role** (ikon, nama, jabatan, ringkasan, dan CV khusus).
- Di setiap proyek / pengalaman / sertifikat / organisasi / skill ada pilihan **Tampil untuk role**. Kosongkan = tampil di semua role.
- Link untuk dikirim ke rekruter: `/?role=data-science`, `/?role=software-engineering`, `/?role=quality-assurance` (bisa digabung: `/?role=data-science&lang=en`).
- CV otomatis: `/cv?role=data-science&lang=en` → klik **Cetak / Simpan PDF**.

## Tips

- Di kolom **Tentang saya**, apit kata dengan `*bintang*` agar disorot hijau saat di-scroll.
- Urutan proyek di admin (tombol ↑ ↓) = urutan di situs.
- **Foto**: foto utama & foto bagian Tentang di **Admin → Profil**; foto sampul + galeri (banyak foto) di setiap proyek. Foto besar dari HP otomatis dikompres sebelum diunggah (maks. 10 MB per file). Tombol ★ di galeri menjadikan foto itu sampul.
- Untuk mulai dari data awal lagi, hapus `data/db.json` lalu jalankan ulang server.
- Data versi lama otomatis dicadangkan ke `data/db.backup-*.json` saat struktur data berubah.
- **Backup**: cukup simpan folder `data/` dan `public/uploads/`.

## Online-kan di Vercel

Server ini sudah siap untuk Vercel dan diatur berjalan di region Singapura (`sin1`, di `vercel.json`). Di Vercel disk tidak bisa ditulis, jadi data & foto otomatis disimpan ke **Vercel Blob** (di laptop tetap pakai file biasa).

1. **Upload kode ke GitHub** (repo `ayujuliana.site`), lalu di Vercel: **Add New → Project → Import** repo itu. Framework Preset: biarkan **Other / Express** (otomatis terdeteksi). Tidak perlu Build Command.
2. **Buat penyimpanan**: di project Vercel buka tab **Storage → Create Database → Blob** → akses **Private**, region **Singapore (sin1)** → buat. Store otomatis terhubung ke project (Vercel menambahkan `BLOB_STORE_ID` / `BLOB_READ_WRITE_TOKEN`). Jangan ubah *custom prefix* bawaan.
3. **Environment Variables** (Settings → Environment Variables), untuk Production & Preview:
   - `ADMIN_PASSWORD` = password admin kamu
   - `SESSION_SECRET` = teks acak panjang (min. 32 karakter)
4. **Redeploy** (Deployments → ⋯ → Redeploy). Buka `https://domainmu/admin` lalu login.
5. (Opsional) **Domain**: Settings → Domains → tambahkan `ayujuliana.site` dan ikuti petunjuk DNS.

Catatan Vercel:
- Batas upload per file **4 MB** (aturan Vercel). Foto otomatis dikompres; PDF CV usahakan < 4 MB.
- Perubahan dari admin langsung tersimpan; halaman publik bisa butuh beberapa detik untuk ikut berubah.
- Data di laptop dan di Vercel terpisah. Untuk memindahkan isian: di admin laptop buka **Tampilan → Cadangan data → Unduh**, lalu di admin Vercel **Unggah** file itu. Foto yang diunggah di laptop perlu diunggah ulang di admin Vercel.

## Online-kan di tempat lain (opsional)

Karena memakai server Node + file JSON, pilih hosting yang mendukung Node.js dengan **penyimpanan permanen**, misalnya VPS, Railway (dengan volume), atau Render (dengan disk). Atur variabel `ADMIN_PASSWORD` dan `SESSION_SECRET` di dashboard hosting.
