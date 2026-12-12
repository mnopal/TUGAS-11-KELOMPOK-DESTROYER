# =====================================================
# BACKEND PERPUSTAKAAN KAMPUS (Flask REST API)
# Tanpa database: semua data disimpan di variabel Python
# (list berisi dict) dan akan kembali ke awal saat server di-restart.
#
# Isi file ini:
#   1. Pengaturan (nilainya dari config.py / file .env)
#   2. Data awal (hardcode)
#   3. Fungsi bantu
#   4. Endpoint: categories, books, members
#   5. Endpoint: loans (peminjaman, pengembalian, laporan terlambat)
#   6. Menjalankan server
# =====================================================

from datetime import date, timedelta
from flask import Flask, jsonify, request

app = Flask(__name__)


# ===== 1. PENGATURAN =====

# Nilai konfigurasi dibaca dari environment variable lewat config.py
from config import CORS_ORIGIN, DEBUG, DENDA_PER_HARI, HOST, LAMA_PINJAM_HARI, PORT


@app.after_request
def izinkan_akses_dari_frontend(respons):
    """Membolehkan halaman front-end (alamat/port berbeda) memanggil API ini."""
    respons.headers['Access-Control-Allow-Origin'] = CORS_ORIGIN
    respons.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    respons.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    return respons


# ===== 2. DATA AWAL (HARDCODE) =====

def tanggal_geser(jumlah_hari):
    """Tanggal (YYYY-MM-DD) yang digeser sekian hari dari hari ini."""
    return (date.today() + timedelta(days=jumlah_hari)).isoformat()


categories = [
    {"id": 1, "nama": "Komputasi"},
    {"id": 2, "nama": "Basis Data"},
    {"id": 3, "nama": "Jaringan"},
    {"id": 4, "nama": "Pemrograman"},
    {"id": 5, "nama": "Sistem"},
]

books = [
    {"id": 1, "judul": "Dasar Komputasi Awan", "penulis": "A. Pratama", "category_id": 1, "stok": 5},
    {"id": 2, "judul": "Basis Data Lanjut",    "penulis": "S. Wijaya",  "category_id": 2, "stok": 3},
    {"id": 3, "judul": "Jaringan Komputer",    "penulis": "R. Hakim",   "category_id": 3, "stok": 0},
    {"id": 4, "judul": "Pemrograman Web",      "penulis": "D. Lestari", "category_id": 4, "stok": 7},
    {"id": 5, "judul": "Sistem Operasi",       "penulis": "M. Surya",   "category_id": 5, "stok": 4},
]

members = [
    {"id": 1, "nama": "Budi", "nim": "103112400100", "email": "budi@student.telkomuniversity.ac.id", "status": "aktif"},
    {"id": 2, "nama": "Sari", "nim": "103112400101", "email": "sari@student.telkomuniversity.ac.id", "status": "aktif"},
    {"id": 3, "nama": "Andi", "nim": "103112400102", "email": "andi@student.telkomuniversity.ac.id", "status": "aktif"},
    {"id": 4, "nama": "Dewi", "nim": "103112400103", "email": "dewi@student.telkomuniversity.ac.id", "status": "aktif"},
    {"id": 5, "nama": "Joko", "nim": "103112400104", "email": "joko@student.telkomuniversity.ac.id", "status": "aktif"},
    {"id": 6, "nama": "Tia",  "nim": "103112400105", "email": "tia@student.telkomuniversity.ac.id",  "status": "nonaktif"},
]

loans = [
    {"id": 1, "member_id": 1, "book_id": 1, "tgl_pinjam": tanggal_geser(-4),  "tgl_jatuh_tempo": tanggal_geser(3),  "tgl_kembali": None, "denda": 0},
    {"id": 2, "member_id": 2, "book_id": 2, "tgl_pinjam": tanggal_geser(-12), "tgl_jatuh_tempo": tanggal_geser(-5), "tgl_kembali": None, "denda": 0},
    {"id": 3, "member_id": 5, "book_id": 5, "tgl_pinjam": tanggal_geser(-10), "tgl_jatuh_tempo": tanggal_geser(-3), "tgl_kembali": None, "denda": 0},
    {"id": 4, "member_id": 3, "book_id": 3, "tgl_pinjam": tanggal_geser(-5),  "tgl_jatuh_tempo": tanggal_geser(2),  "tgl_kembali": None, "denda": 0},
    {"id": 5, "member_id": 4, "book_id": 4, "tgl_pinjam": tanggal_geser(-9),  "tgl_jatuh_tempo": tanggal_geser(-2), "tgl_kembali": tanggal_geser(-4), "denda": 0},
]


# ===== 3. FUNGSI BANTU =====

def pesan_error(teks, kode):
    """Respons error dalam format JSON."""
    return jsonify({"error": teks}), kode


def cari_by_id(daftar, id_dicari):
    """Mencari satu data berdasarkan id. Mengembalikan None kalau tidak ada."""
    for data in daftar:
        if data["id"] == id_dicari:
            return data
    return None


def id_baru(daftar):
    """ID berikutnya = ID terbesar + 1."""
    return max([data["id"] for data in daftar], default=0) + 1


def cek_field_wajib(isi, daftar_field):
    """Mengembalikan nama field yang kosong/tidak ada (atau None kalau lengkap)."""
    for nama_field in daftar_field:
        if isi.get(nama_field) in (None, ""):
            return nama_field
    return None


def hitung_denda(tgl_jatuh_tempo, tgl_kembali):
    """Denda = jumlah hari terlambat x DENDA_PER_HARI (0 kalau tidak terlambat)."""
    selisih = date.fromisoformat(tgl_kembali) - date.fromisoformat(tgl_jatuh_tempo)
    return max(0, selisih.days) * DENDA_PER_HARI


def buat_crud(nama_url, daftar, field_wajib, field_boleh_diubah, nilai_awal=None):
    """
    Membuat 5 endpoint standar (CRUD) untuk satu entitas:
      GET    /<nama_url>        -> daftar semua data
      GET    /<nama_url>/<id>   -> satu data
      POST   /<nama_url>        -> tambah data
      PUT    /<nama_url>/<id>   -> ubah data
      DELETE /<nama_url>/<id>   -> hapus data
    """
    nilai_awal = nilai_awal or {}

    def lihat_semua():
        return jsonify(daftar)

    def lihat_satu(id_data):
        data = cari_by_id(daftar, id_data)
        if data is None:
            return pesan_error("Data tidak ditemukan", 404)
        return jsonify(data)

    def tambah():
        isi = request.get_json(silent=True) or {}
        kosong = cek_field_wajib(isi, field_wajib)
        if kosong:
            return pesan_error(f"Field '{kosong}' wajib diisi", 400)

        data = dict(nilai_awal)
        for nama_field in field_boleh_diubah:
            if nama_field in isi:
                data[nama_field] = isi[nama_field]
        data["id"] = id_baru(daftar)
        daftar.append(data)
        return jsonify(data), 201

    def ubah(id_data):
        data = cari_by_id(daftar, id_data)
        if data is None:
            return pesan_error("Data tidak ditemukan", 404)

        isi = request.get_json(silent=True) or {}
        for nama_field in field_boleh_diubah:
            if nama_field in isi:
                data[nama_field] = isi[nama_field]
        return jsonify(data)

    def hapus(id_data):
        data = cari_by_id(daftar, id_data)
        if data is None:
            return pesan_error("Data tidak ditemukan", 404)
        daftar.remove(data)
        return jsonify({"ok": True})

    # Daftarkan fungsi di atas ke Flask (endpoint= harus unik per entitas)
    app.add_url_rule(f"/{nama_url}", f"{nama_url}_semua", lihat_semua, methods=["GET"])
    app.add_url_rule(f"/{nama_url}/<int:id_data>", f"{nama_url}_satu", lihat_satu, methods=["GET"])
    app.add_url_rule(f"/{nama_url}", f"{nama_url}_tambah", tambah, methods=["POST"])
    app.add_url_rule(f"/{nama_url}/<int:id_data>", f"{nama_url}_ubah", ubah, methods=["PUT"])
    app.add_url_rule(f"/{nama_url}/<int:id_data>", f"{nama_url}_hapus", hapus, methods=["DELETE"])


# ===== 4. ENDPOINT: CATEGORIES, BOOKS, MEMBERS =====

buat_crud("categories", categories,
          field_wajib=["nama"],
          field_boleh_diubah=["nama"])

buat_crud("members", members,
          field_wajib=["nama", "nim"],
          field_boleh_diubah=["nama", "nim", "email", "status"],
          nilai_awal={"email": "", "status": "aktif"})


# Buku dibuat manual (bukan buat_crud) karena daftar buku bisa dicari:
#   GET /books?search=web&category_id=4

@app.route("/books", methods=["GET"])
def lihat_buku():
    hasil = books

    kata_cari = request.args.get("search", "").lower()
    if kata_cari:
        hasil = [b for b in hasil if kata_cari in (b["judul"] + " " + b["penulis"]).lower()]

    category_id = request.args.get("category_id", type=int)
    if category_id:
        hasil = [b for b in hasil if b.get("category_id") == category_id]

    return jsonify(hasil)


@app.route("/books/<int:id_buku>", methods=["GET"])
def lihat_satu_buku(id_buku):
    buku = cari_by_id(books, id_buku)
    if buku is None:
        return pesan_error("Buku tidak ditemukan", 404)
    return jsonify(buku)


@app.route("/books", methods=["POST"])
def tambah_buku():
    isi = request.get_json(silent=True) or {}
    kosong = cek_field_wajib(isi, ["judul", "penulis", "stok"])
    if kosong:
        return pesan_error(f"Field '{kosong}' wajib diisi", 400)
    if int(isi["stok"]) < 0:
        return pesan_error("Stok tidak boleh negatif", 400)

    buku = {
        "id": id_baru(books),
        "judul": isi["judul"],
        "penulis": isi["penulis"],
        "category_id": isi.get("category_id"),
        "stok": int(isi["stok"]),
    }
    books.append(buku)
    return jsonify(buku), 201


@app.route("/books/<int:id_buku>", methods=["PUT"])
def ubah_buku(id_buku):
    buku = cari_by_id(books, id_buku)
    if buku is None:
        return pesan_error("Buku tidak ditemukan", 404)

    isi = request.get_json(silent=True) or {}
    if "stok" in isi and int(isi["stok"]) < 0:
        return pesan_error("Stok tidak boleh negatif", 400)

    for nama_field in ["judul", "penulis", "category_id", "stok"]:
        if nama_field in isi:
            buku[nama_field] = isi[nama_field]
    return jsonify(buku)


@app.route("/books/<int:id_buku>", methods=["DELETE"])
def hapus_buku(id_buku):
    buku = cari_by_id(books, id_buku)
    if buku is None:
        return pesan_error("Buku tidak ditemukan", 404)
    books.remove(buku)
    return jsonify({"ok": True})


# ===== 5. ENDPOINT: LOANS =====

@app.route("/loans", methods=["GET"])
def lihat_peminjaman():
    return jsonify(loans)


@app.route("/loans/<int:id_pinjam>", methods=["GET"])
def lihat_satu_peminjaman(id_pinjam):
    pinjam = cari_by_id(loans, id_pinjam)
    if pinjam is None:
        return pesan_error("Peminjaman tidak ditemukan", 404)
    return jsonify(pinjam)


@app.route("/loans", methods=["POST"])
def catat_peminjaman():
    """
    Mencatat peminjaman baru. Sistem memvalidasi:
      1. anggota ada dan berstatus aktif
      2. buku ada dan stok > 0
    Lalu mengurangi stok buku dan mengisi jatuh tempo (7 hari).
    """
    isi = request.get_json(silent=True) or {}
    kosong = cek_field_wajib(isi, ["member_id", "book_id"])
    if kosong:
        return pesan_error(f"Field '{kosong}' wajib diisi", 400)

    anggota = cari_by_id(members, int(isi["member_id"]))
    if anggota is None:
        return pesan_error("Anggota tidak ditemukan", 404)
    if anggota["status"] != "aktif":
        return pesan_error("Anggota tidak aktif, tidak boleh meminjam", 400)

    buku = cari_by_id(books, int(isi["book_id"]))
    if buku is None:
        return pesan_error("Buku tidak ditemukan", 404)
    if buku["stok"] <= 0:
        return pesan_error("Stok buku habis", 400)

    buku["stok"] -= 1
    pinjam = {
        "id": id_baru(loans),
        "member_id": anggota["id"],
        "book_id": buku["id"],
        "tgl_pinjam": tanggal_geser(0),
        "tgl_jatuh_tempo": tanggal_geser(LAMA_PINJAM_HARI),
        "tgl_kembali": None,
        "denda": 0,
    }
    loans.append(pinjam)
    return jsonify(pinjam), 201


@app.route("/loans/<int:id_pinjam>", methods=["PUT"])
def ubah_peminjaman(id_pinjam):
    pinjam = cari_by_id(loans, id_pinjam)
    if pinjam is None:
        return pesan_error("Peminjaman tidak ditemukan", 404)

    isi = request.get_json(silent=True) or {}
    for nama_field in ["tgl_jatuh_tempo", "tgl_kembali", "denda"]:
        if nama_field in isi:
            pinjam[nama_field] = isi[nama_field]
    return jsonify(pinjam)


@app.route("/loans/<int:id_pinjam>", methods=["DELETE"])
def hapus_peminjaman(id_pinjam):
    pinjam = cari_by_id(loans, id_pinjam)
    if pinjam is None:
        return pesan_error("Peminjaman tidak ditemukan", 404)
    loans.remove(pinjam)
    return jsonify({"ok": True})


@app.route("/loans/<int:id_pinjam>/return", methods=["POST"])
def catat_pengembalian(id_pinjam):
    """Mencatat tanggal kembali, menambah stok buku, dan menghitung denda."""
    pinjam = cari_by_id(loans, id_pinjam)
    if pinjam is None:
        return pesan_error("Peminjaman tidak ditemukan", 404)
    if pinjam["tgl_kembali"]:
        return pesan_error("Buku ini sudah dikembalikan", 400)

    pinjam["tgl_kembali"] = tanggal_geser(0)
    pinjam["denda"] = hitung_denda(pinjam["tgl_jatuh_tempo"], pinjam["tgl_kembali"])

    buku = cari_by_id(books, pinjam["book_id"])
    if buku:
        buku["stok"] += 1
    return jsonify(pinjam)


@app.route("/loans/late", methods=["GET"])
def laporan_terlambat():
    """Laporan: peminjaman yang belum kembali dan sudah lewat jatuh tempo."""
    hari_ini = tanggal_geser(0)
    laporan = []
    for pinjam in loans:
        if pinjam["tgl_kembali"] is None and pinjam["tgl_jatuh_tempo"] < hari_ini:
            anggota = cari_by_id(members, pinjam["member_id"])
            buku = cari_by_id(books, pinjam["book_id"])
            laporan.append({
                "loan_id": pinjam["id"],
                "nama_anggota": anggota["nama"] if anggota else "-",
                "judul_buku": buku["judul"] if buku else "-",
                "tgl_jatuh_tempo": pinjam["tgl_jatuh_tempo"],
                "denda_saat_ini": hitung_denda(pinjam["tgl_jatuh_tempo"], hari_ini),
            })
    return jsonify(laporan)


# ===== 6. MENJALANKAN SERVER =====

if __name__ == "__main__":
    app.run(host=HOST, port=PORT, debug=DEBUG)
