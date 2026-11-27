# Cara menambah foto / screenshot

## 1. Taruh file fotonya di folder proyeknya

    public/images/projects/gestify/     ← Gestify
    public/images/projects/sahabat/     ← Sahabat
    public/images/projects/medisight/   ← MediSight
    public/images/projects/academic/
    public/images/projects/thesis/
    public/images/projects/ecommerce/
    public/images/projects/tomato/
    public/images/projects/sickathon/
    public/images/projects/svm/
    public/images/projects/althead/
    public/images/projects/laravel/

Nama file bebas, tapi **jangan pakai spasi** (pakai `1.png`, `home-screen.jpg`, dll).
Ukuran sebaiknya di bawah 1 MB per foto (format .jpg / .png / .webp).

Foto profil kamu: taruh langsung di `public/images/`, misalnya `public/images/ayu.jpg`.

## 2. Tulis nama filenya di `public/data/portfolio.json`

Cari proyeknya (misalnya `"id": "p-gestify"`), lalu isi `"images"`:

    "images": ["1.png", "2.png", "3.png"],

Foto pertama jadi foto sampul, sisanya masuk galeri.

Untuk foto profil, cari `"avatar": ""` lalu isi:

    "avatar": "ayu.jpg",

## 3. Upload ke GitHub

Commit & push (atau di github.com: buka folder → **Add file → Upload files**).
Situs akan terbarui sendiri dalam 1–2 menit.
