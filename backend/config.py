# =====================================================
# KONFIGURASI BACKEND (Twelve-Factor: Config)
# Nilai yang berbeda antar lingkungan (development / production)
# dibaca dari environment variable, bukan ditulis di kode.
# Saat development, nilainya diambil dari file .env
# (salin dari .env.example). File .env tidak ikut ke GitHub.
# =====================================================

import os
from dotenv import load_dotenv

load_dotenv()   # membaca file .env (kalau ada) ke environment variable


def ambil_bool(nama, bawaan):
    """Membaca environment variable bernilai true/false."""
    return os.getenv(nama, str(bawaan)).strip().lower() in ("1", "true", "yes")


APP_ENV = os.getenv("APP_ENV", "development")          # development / production
HOST = os.getenv("HOST", "127.0.0.1")
PORT = int(os.getenv("PORT", "5000"))
DEBUG = ambil_bool("FLASK_DEBUG", APP_ENV == "development")

# Alamat front-end yang boleh memanggil API ini (CORS). '*' = semua (hanya untuk development)
CORS_ORIGIN = os.getenv("CORS_ORIGIN", "*")

# Aturan bisnis perpustakaan
LAMA_PINJAM_HARI = int(os.getenv("LAMA_PINJAM_HARI", "7"))
DENDA_PER_HARI = int(os.getenv("DENDA_PER_HARI", "1000"))
