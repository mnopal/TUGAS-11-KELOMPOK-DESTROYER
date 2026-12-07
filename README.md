# Sistem Perpustakaan Kampus

Aplikasi web pengelolaan peminjaman buku perpustakaan kampus.
Tugas Komputasi Awan dan Terdistribusi - Kelompok DESTORYER (IF-12-02), Universitas Telkom Purwokerto.

- **Front-end:** HTML, CSS, JavaScript (folder `frontend/`)
- **Back-end:** Python Flask, REST API berformat JSON (folder `backend/`)
- **Komunikasi:** HTTP (front-end memanggil back-end lewat `fetch`)
- **Penyimpanan:** tanpa database. Data awal ditulis langsung (hardcode) di `backend/app.py` dan kembali ke awal saat server di-restart.

## Struktur folder

```
perpustakaan-kampus/
  backend/
    app.py              (REST API Flask)
    requirements.txt
  frontend/
    index.html
    style.css
    app.js
  README.md
```

## Cara menjalankan

### 1. Back-end

```bash
cd backend
pip install -r requirements.txt
python app.py
```

API berjalan di `http://127.0.0.1:5000`.

### 2. Front-end

Buka folder `frontend/` di VS Code, klik kanan `index.html`, lalu pilih **Open with Live Server**
(atau cukup buka `index.html` di browser).

Alamat back-end diatur di `frontend/app.js`, pada baris `API_BASE`.
Kalau dikosongkan (`''`), front-end memakai data contoh sendiri tanpa back-end.

## Endpoint API

| Entitas | Endpoint |
|---|---|
| Kategori | `GET/POST /categories`, `GET/PUT/DELETE /categories/<id>` |
| Buku | `GET/POST /books`, `GET/PUT/DELETE /books/<id>` (pencarian: `/books?search=web&category_id=4`) |
| Anggota | `GET/POST /members`, `GET/PUT/DELETE /members/<id>` |
| Peminjaman | `GET/POST /loans`, `GET/PUT/DELETE /loans/<id>` |
| Pengembalian | `POST /loans/<id>/return` |
| Laporan terlambat | `GET /loans/late` |

Aturan bisnis di back-end:
- Peminjaman (`POST /loans`) hanya untuk anggota berstatus **aktif** dan buku dengan **stok > 0**. Stok berkurang 1 dan jatuh tempo 7 hari.
- Pengembalian menambah stok buku dan menghitung denda Rp1.000 per hari keterlambatan.

Contoh (curl):

```bash
curl http://127.0.0.1:5000/books
curl -X POST http://127.0.0.1:5000/books -H "Content-Type: application/json" -d '{"judul":"Buku Baru","penulis":"Penulis","stok":3}'
curl -X POST http://127.0.0.1:5000/loans -H "Content-Type: application/json" -d '{"member_id":1,"book_id":1}'
curl -X POST http://127.0.0.1:5000/loans/2/return
```

## Fitur front-end saat ini

- Login dan Register (belum ada validasi akun yang sebenarnya)
- Dashboard (khusus Pustakawan): ringkasan, peminjaman terbaru, buku terlambat beserta denda
- Buku: cari, tambah, edit, hapus, pinjam
- Kategori dan Anggota: tambah, edit, hapus (Anggota juga bisa diaktifkan atau dinonaktifkan)
- Peminjaman: catat peminjaman, riwayat, dan pengembalian dengan denda otomatis
- Profil Kelompok (bisa dibuka tanpa login)

## Deploy front-end ke Vercel (Tugas 12)

Vercel hanya menyimpan front-end (file statis). Saat dibuka dari alamat Vercel, `frontend/app.js`
otomatis memakai data contoh (tanpa backend). Saat dibuka di komputer sendiri (localhost), aplikasi memakai backend Flask.

1. Unggah repository ke GitHub.
2. Di vercel.com, login dengan GitHub, lalu **Add New**, **Project**, dan pilih repository ini.
3. Atur **Root Directory** ke `frontend`, **Framework Preset** ke `Other`, lalu klik **Deploy**.

Halaman **Profil Kelompok** dapat dibuka tanpa login lewat `#profil` (atau link "Profil Kelompok" di header).
