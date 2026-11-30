// =====================================================
// APLIKASI PERPUSTAKAAN KAMPUS (FRONT-END)
// Isi file ini:
//   1. Konfigurasi
//   2. Data contoh (dipakai kalau belum ada backend)
//   3. Fungsi memanggil API
//   4. Fungsi bantu
//   5. Halaman: Login, Register, Dashboard, Data Buku
//   6. Router (pindah halaman lewat #hash)
// =====================================================


// ===== 1. KONFIGURASI =====

// Alamat backend Flask (jalankan dulu backend/app.py).
// Kalau dikosongkan (''), aplikasi memakai data contoh di bawah tanpa backend
// (data hilang saat refresh).
const API_BASE = 'http://127.0.0.1:5000';

const SATU_HARI_MS = 24 * 60 * 60 * 1000;
const BUKU_PER_HALAMAN = 4;
const DENDA_PER_HARI = 1000;
const LAMA_PINJAM_HARI = 7;


// ===== 2. DATA CONTOH =====

// Mengembalikan tanggal (format YYYY-MM-DD) yang digeser sekian hari dari hari ini.
// Contoh: tanggalGeser(0) = hari ini, tanggalGeser(7) = 7 hari lagi.
function tanggalGeser(jumlahHari) {
  const waktu = new Date(Date.now() + jumlahHari * SATU_HARI_MS);
  return waktu.toISOString().slice(0, 10);
}

const dataContoh = {
  books: [
    { id: 1, judul: 'Dasar Komputasi Awan', penulis: 'A. Pratama', stok: 5 },
    { id: 2, judul: 'Basis Data Lanjut',    penulis: 'S. Wijaya',  stok: 3 },
    { id: 3, judul: 'Jaringan Komputer',    penulis: 'R. Hakim',   stok: 0 },
    { id: 4, judul: 'Pemrograman Web',      penulis: 'D. Lestari', stok: 7 },
    { id: 5, judul: 'Sistem Operasi',       penulis: 'M. Surya',   stok: 4 },
  ],
  members: [
    { id: 1, nama: 'Budi', nim: '103112400100', status: 'aktif' },
    { id: 2, nama: 'Sari', nim: '103112400101', status: 'aktif' },
    { id: 3, nama: 'Andi', nim: '103112400102', status: 'aktif' },
    { id: 4, nama: 'Dewi', nim: '103112400103', status: 'aktif' },
    { id: 5, nama: 'Joko', nim: '103112400104', status: 'aktif' },
    { id: 6, nama: 'Tia',  nim: '103112400105', status: 'aktif' },
  ],
  loans: [
    { id: 1, member_id: 1, book_id: 1, tgl_jatuh_tempo: tanggalGeser(3),  tgl_kembali: null },
    { id: 2, member_id: 2, book_id: 2, tgl_jatuh_tempo: tanggalGeser(-5), tgl_kembali: null },
    { id: 3, member_id: 5, book_id: 5, tgl_jatuh_tempo: tanggalGeser(-3), tgl_kembali: null },
    { id: 4, member_id: 6, book_id: 3, tgl_jatuh_tempo: tanggalGeser(-1), tgl_kembali: null },
    { id: 5, member_id: 3, book_id: 3, tgl_jatuh_tempo: tanggalGeser(2),  tgl_kembali: null },
    { id: 6, member_id: 4, book_id: 4, tgl_jatuh_tempo: tanggalGeser(-2), tgl_kembali: tanggalGeser(-4) },
  ],
};


// ===== 3. MEMANGGIL API =====

// Satu pintu untuk semua permintaan data.
//   metode : 'GET' | 'POST' | 'PUT' | 'DELETE'
//   path   : contoh '/books' atau '/books/3'
//   data   : isi yang dikirim (untuk POST dan PUT)
async function panggilApi(metode, path, data) {
  if (API_BASE) {
    return panggilBackend(metode, path, data);
  }
  return panggilDataContoh(metode, path, data);
}

// Mengirim permintaan HTTP ke backend lewat fetch.
async function panggilBackend(metode, path, data) {
  const opsi = {
    method: metode,
    headers: { 'Content-Type': 'application/json' },
  };
  if (data) {
    opsi.body = JSON.stringify(data);
  }

  const respons = await fetch(API_BASE + path, opsi);
  const hasil = await respons.json();

  // Backend mengirim pesan error dalam bentuk {"error": "..."}
  if (!respons.ok) {
    throw new Error(hasil.error || 'Terjadi kesalahan');
  }
  return hasil;
}

// Aturan peminjaman (sama seperti di backend): stok harus ada, lalu stok berkurang 1.
function validasiPeminjamanContoh(data) {
  const buku = dataContoh.books.find(b => b.id == data.book_id);
  if (!buku || buku.stok <= 0) {
    throw new Error('Stok buku habis');
  }
  buku.stok -= 1;
}

// Meniru backend memakai data contoh di atas.
function panggilDataContoh(metode, path, data) {
  const bagianPath = path.split('/');       // '/books/3' -> ['', 'books', '3']
  const namaTabel = bagianPath[1];          // 'books'
  const id = bagianPath[2];                 // '3' (bisa kosong)
  const tabel = dataContoh[namaTabel];

  if (metode === 'GET') {
    return tabel;
  }

  if (metode === 'POST') {
    if (namaTabel === 'loans') {
      validasiPeminjamanContoh(data);   // sama seperti validasi di backend
    }
    const idTerbesar = Math.max(0, ...tabel.map(baris => baris.id));
    const barisBaru = { ...data, id: idTerbesar + 1 };
    tabel.push(barisBaru);
    return barisBaru;
  }

  const posisi = tabel.findIndex(baris => baris.id == id);

  if (metode === 'PUT') {
    return Object.assign(tabel[posisi], data);
  }

  if (metode === 'DELETE') {
    tabel.splice(posisi, 1);
    return { ok: true };
  }
}


// ===== 4. FUNGSI BANTU =====

// Status aplikasi yang berubah-ubah
let penggunaLogin = null;   // { role: 'Pustakawan' | 'Anggota', nama: '...' }
let kataCari = '';
let halamanAktif = 1;

const logoHtml = '<div class="logo">📚</div>';

// Singkatan untuk document.querySelector
function ambil(selector) {
  return document.querySelector(selector);
}

// Mengubah karakter berbahaya (< > & ") supaya aman ditampilkan di HTML.
function amankan(teks) {
  const pengganti = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return String(teks).replace(/[&<>"]/g, huruf => pengganti[huruf]);
}

// Pesan singkat yang muncul di bawah layar selama 2 detik.
function tampilkanToast(pesan) {
  const toast = ambil('#toast');
  toast.textContent = pesan;
  toast.classList.add('on');
  setTimeout(() => toast.classList.remove('on'), 2200);
}

// Kotak dialog (popup) umum: dipakai untuk tambah, edit, hapus, dan pinjam buku.
function bukaModal(judul, isiHtml, saatTombolUtamaDiklik, labelTombol = 'Simpan', kelasTombol = 'ok') {
  const lapisan = document.createElement('div');
  lapisan.className = 'ov';
  lapisan.innerHTML = `
    <div class="card">
      <h3>${judul}</h3>
      ${isiHtml}
      <div class="row">
        <button class="btn line" id="tombolBatal">Batal</button>
        <button class="btn ${kelasTombol}" id="tombolUtama">${labelTombol}</button>
      </div>
    </div>`;
  document.body.appendChild(lapisan);

  ambil('#tombolBatal').onclick = () => lapisan.remove();

  ambil('#tombolUtama').onclick = async () => {
    try {
      const hasil = await saatTombolUtamaDiklik();
      if (hasil !== false) {
        lapisan.remove();   // tutup popup kalau proses berhasil
      }
    } catch (error) {
      tampilkanToast('Gagal: ' + error.message);
    }
  };
}

// Kerangka halaman setelah login: header di atas, menu di kiri, isi di kanan.
function buatKerangkaHalaman(menuAktif, isiHalaman, judulHeader = 'PERPUSTAKAAN KAMPUS') {
  const daftarMenu = ['Dashboard', 'Buku', 'Kategori', 'Anggota', 'Peminjaman'];

  const menuHtml = daftarMenu.map(nama => {
    const kelas = nama === menuAktif ? 'on' : '';
    return `<a class="${kelas}" data-menu="${nama}">${nama}</a>`;
  }).join('');

  return `
    <header>
      ${logoHtml}
      <b>${judulHeader}</b>
      <span class="sp"></span>
      <span>${amankan(penggunaLogin.nama)}</span>
      <button class="btn ghost sm" id="tombolLogout">Logout</button>
    </header>
    <div class="layout">
      <nav>${menuHtml}</nav>
      <main>${isiHalaman}</main>
    </div>`;
}

// Memasang aksi klik untuk tombol Logout dan menu di sebelah kiri.
function pasangAksiKerangka() {
  ambil('#tombolLogout').onclick = () => {
    penggunaLogin = null;
    location.hash = 'login';
  };

  document.querySelectorAll('nav a').forEach(tautan => {
    tautan.onclick = () => {
      const menu = tautan.dataset.menu;
      const adalahPustakawan = penggunaLogin.role === 'Pustakawan';

      if (menu === 'Dashboard' && adalahPustakawan) {
        location.hash = 'dashboard';
      } else if (menu === 'Buku') {
        location.hash = 'buku';
      } else {
        tampilkanToast('Halaman ' + menu + ' belum dibuat');
      }
    };
  });
}


// ===== 5A. HALAMAN LOGIN =====

function tampilkanLogin() {
  ambil('#app').innerHTML = `
    <header>${logoHtml}<b>PERPUSTAKAAN KAMPUS</b></header>
    <div class="auth">
      <div class="card">
        <h1>Login</h1>
        <p>Masuk ke Sistem Perpustakaan</p>

        <label>Masuk sebagai</label>
        <select id="inputRole">
          <option>Pustakawan</option>
          <option>Anggota</option>
        </select>

        <label>NIM / Email</label>
        <input id="inputIdentitas" placeholder="Masukkan NIM atau email">

        <label>Password</label>
        <input id="inputPassword" type="password" placeholder="Masukkan password">

        <div style="margin-top:22px">
          <button class="btn full" id="tombolLogin">LOGIN</button>
        </div>
        <div class="alt">Belum punya akun? <a href="#register">Register</a></div>
      </div>
    </div>`;

  ambil('#tombolLogin').onclick = prosesLogin;
}

function prosesLogin() {
  const role = ambil('#inputRole').value;
  const identitas = ambil('#inputIdentitas').value.trim();
  const password = ambil('#inputPassword').value;

  if (!identitas || !password) {
    tampilkanToast('NIM/Email dan password wajib diisi');
    return;
  }

  // Catatan: ini hanya contoh. Belum ada pengecekan akun yang sebenarnya.
  const adalahPustakawan = role === 'Pustakawan';
  penggunaLogin = {
    role: role,
    nama: adalahPustakawan ? 'Pustakawan' : identitas,
  };

  location.hash = adalahPustakawan ? 'dashboard' : 'buku';
}


// ===== 5B. HALAMAN REGISTER =====

function tampilkanRegister() {
  ambil('#app').innerHTML = `
    <header>${logoHtml}<b>PERPUSTAKAAN KAMPUS</b></header>
    <div class="auth">
      <div class="card">
        <h1>Register Anggota</h1>
        <p>Daftar sebagai anggota perpustakaan</p>

        <label>Nama Lengkap</label>
        <input id="inputNama" placeholder="Masukkan nama lengkap">

        <label>NIM</label>
        <input id="inputNim" placeholder="Masukkan NIM">

        <label>Email</label>
        <input id="inputEmail" type="email" placeholder="nama@student.telkomuniversity.ac.id">

        <label>Password</label>
        <input id="inputPassword1" type="password" placeholder="Minimal 8 karakter">

        <label>Konfirmasi Password</label>
        <input id="inputPassword2" type="password" placeholder="Ulangi password">

        <div style="margin-top:22px">
          <button class="btn ok full" id="tombolDaftar">DAFTAR</button>
        </div>
        <div class="alt">Sudah punya akun? <a href="#login">Login</a></div>
      </div>
    </div>`;

  ambil('#tombolDaftar').onclick = prosesRegister;
}

async function prosesRegister() {
  const nama = ambil('#inputNama').value.trim();
  const nim = ambil('#inputNim').value.trim();
  const email = ambil('#inputEmail').value.trim();
  const password1 = ambil('#inputPassword1').value;
  const password2 = ambil('#inputPassword2').value;

  // Validasi satu per satu
  if (!nama || !nim || !email) {
    tampilkanToast('Semua kolom wajib diisi');
    return;
  }
  if (password1.length < 8) {
    tampilkanToast('Password minimal 8 karakter');
    return;
  }
  if (password1 !== password2) {
    tampilkanToast('Konfirmasi password tidak sama');
    return;
  }

  // Simpan anggota baru
  try {
    await panggilApi('POST', '/members', { nama, nim, email, status: 'aktif' });
    tampilkanToast('Registrasi berhasil, silakan login');
    location.hash = 'login';
  } catch (error) {
    tampilkanToast('Gagal: ' + error.message);
  }
}


// ===== 5C. HALAMAN DASHBOARD =====

// Menentukan teks dan warna status sebuah peminjaman.
function tentukanStatus(peminjaman, hariIni) {
  if (peminjaman.tgl_kembali) {
    return { teks: 'Kembali', kelas: 'b3' };
  }
  if (peminjaman.tgl_jatuh_tempo < hariIni) {
    return { teks: 'Terlambat', kelas: 'b2' };
  }
  return { teks: 'Dipinjam', kelas: 'b1' };
}

function hitungHariTerlambat(peminjaman, hariIni) {
  const selisihMs = Date.parse(hariIni) - Date.parse(peminjaman.tgl_jatuh_tempo);
  return Math.round(selisihMs / SATU_HARI_MS);
}

function buatKartuStatistik(label, angka, warna) {
  return `
    <div class="stat" style="background:var(--${warna})">
      <span>${label}</span>
      <b>${angka}</b>
    </div>`;
}

async function tampilkanDashboard() {
  // Ambil semua data yang dibutuhkan sekaligus
  const [daftarBuku, daftarAnggota, daftarPinjam] = await Promise.all([
    panggilApi('GET', '/books'),
    panggilApi('GET', '/members'),
    panggilApi('GET', '/loans'),
  ]);

  const hariIni = tanggalGeser(0);

  const cariNamaAnggota = id => {
    const anggota = daftarAnggota.find(a => a.id == id);
    return anggota ? anggota.nama : '-';
  };
  const cariJudulBuku = id => {
    const buku = daftarBuku.find(b => b.id == id);
    return buku ? buku.judul : '-';
  };

  // Hitung angka-angka ringkasan
  const sedangDipinjam = daftarPinjam.filter(p => !p.tgl_kembali);
  const terlambat = sedangDipinjam.filter(p => p.tgl_jatuh_tempo < hariIni);
  const anggotaAktif = daftarAnggota.filter(a => a.status === 'aktif');

  // Susun baris tabel "Peminjaman Terbaru" (6 terakhir, yang terbaru di atas)
  const baris = daftarPinjam.slice(-6).reverse().map(p => {
    const status = tentukanStatus(p, hariIni);
    return `
      <tr>
        <td>L0${p.id}</td>
        <td>${amankan(cariNamaAnggota(p.member_id))}</td>
        <td>${amankan(cariJudulBuku(p.book_id))}</td>
        <td>${p.tgl_jatuh_tempo}</td>
        <td><span class="bdg ${status.kelas}">${status.teks}</span></td>
      </tr>`;
  }).join('');

  // Susun kartu "Buku Terlambat"
  let kartuTerlambat = '<p class="note">Tidak ada buku terlambat.</p>';
  if (terlambat.length > 0) {
    kartuTerlambat = terlambat.map(p => {
      const denda = hitungHariTerlambat(p, hariIni) * DENDA_PER_HARI;
      return `
        <div class="late">
          <b>${amankan(cariNamaAnggota(p.member_id))}</b>
          <small>${amankan(cariJudulBuku(p.book_id))}</small>
          <em>Denda: Rp ${denda.toLocaleString('id-ID')}</em>
        </div>`;
    }).join('');
  }

  const isiHalaman = `
    <h2>Dashboard</h2>
    <div class="stats">
      ${buatKartuStatistik('Total Buku', daftarBuku.length, 'tb')}
      ${buatKartuStatistik('Anggota Aktif', anggotaAktif.length, 'tg')}
      ${buatKartuStatistik('Sedang Dipinjam', sedangDipinjam.length, 'sec')}
      ${buatKartuStatistik('Terlambat', terlambat.length, 'tr')}
    </div>
    <div class="grid">
      <div class="card">
        <h3 style="margin:0 0 12px;color:var(--h)">Peminjaman Terbaru</h3>
        <div class="tw">
          <table>
            <tr><th>ID</th><th>Anggota</th><th>Judul Buku</th><th>Jatuh Tempo</th><th>Status</th></tr>
            ${baris}
          </table>
        </div>
      </div>
      <div class="card">
        <h3 style="margin:0 0 12px;color:var(--h)">Buku Terlambat</h3>
        ${kartuTerlambat}
      </div>
    </div>`;

  ambil('#app').innerHTML = buatKerangkaHalaman('Dashboard', isiHalaman);
  pasangAksiKerangka();
}


// ===== 5D. HALAMAN DATA BUKU =====

function buatBarisBuku(buku, bolehEdit) {
  const warnaStok = buku.stok === 0 ? 'color:var(--bad)' : '';
  const tombolPinjamNonaktif = buku.stok === 0 ? 'disabled' : '';

  // Kolom "Aksi" hanya muncul untuk Pustakawan
  const kolomAksi = bolehEdit ? `
    <td>
      <div class="act">
        <button class="btn acc sm" data-edit="${buku.id}">Edit</button>
        <button class="btn bad sm" data-hapus="${buku.id}">Hapus</button>
        <button class="btn sm" data-pinjam="${buku.id}" ${tombolPinjamNonaktif}>Pjm</button>
      </div>
    </td>` : '';

  return `
    <tr>
      <td>B0${buku.id}</td>
      <td><b>${amankan(buku.judul)}</b></td>
      <td>${amankan(buku.penulis)}</td>
      <td style="${warnaStok}">${buku.stok}</td>
      ${kolomAksi}
    </tr>`;
}

function buatPagination(halamanSekarang, totalHalaman) {
  let tombolAngka = '';
  for (let nomor = 1; nomor <= totalHalaman; nomor++) {
    const kelas = nomor === halamanSekarang ? 'cur' : '';
    tombolAngka += `<button class="btn ${kelas}" data-halaman="${nomor}">${nomor}</button>`;
  }

  const nonaktifSebelum = halamanSekarang < 2 ? 'disabled' : '';
  const nonaktifSesudah = halamanSekarang >= totalHalaman ? 'disabled' : '';

  return `
    <div class="pg">
      <button class="btn" data-halaman="${halamanSekarang - 1}" ${nonaktifSebelum}>&lt;</button>
      ${tombolAngka}
      <button class="btn" data-halaman="${halamanSekarang + 1}" ${nonaktifSesudah}>&gt;</button>
    </div>`;
}

async function tampilkanDataBuku() {
  const daftarBuku = await panggilApi('GET', '/books');
  const bolehEdit = penggunaLogin.role === 'Pustakawan';

  // Filter berdasarkan kata pencarian (judul atau penulis)
  const hasilCari = daftarBuku.filter(buku => {
    const teks = (buku.judul + ' ' + buku.penulis).toLowerCase();
    return teks.includes(kataCari.toLowerCase());
  });

  // Hitung halaman
  const totalHalaman = Math.max(1, Math.ceil(hasilCari.length / BUKU_PER_HALAMAN));
  halamanAktif = Math.min(halamanAktif, totalHalaman);
  const awal = (halamanAktif - 1) * BUKU_PER_HALAMAN;
  const bukuDiHalamanIni = hasilCari.slice(awal, awal + BUKU_PER_HALAMAN);

  let barisTabel = '<tr><td colspan="5">Buku tidak ditemukan.</td></tr>';
  if (bukuDiHalamanIni.length > 0) {
    barisTabel = bukuDiHalamanIni.map(buku => buatBarisBuku(buku, bolehEdit)).join('');
  }

  const tombolTambah = bolehEdit ? '<button class="btn ok" id="tombolTambah">+ Tambah Buku</button>' : '';
  const headerAksi = bolehEdit ? '<th>Aksi</th>' : '';

  const isiHalaman = `
    <h2>Data Buku</h2>
    <div class="bar">
      <input id="inputCari" placeholder="Cari judul / penulis ..." value="${amankan(kataCari)}">
      <button class="btn" id="tombolCari">Cari</button>
      ${tombolTambah}
    </div>
    <div class="card">
      <div class="tw">
        <table>
          <tr><th>ID</th><th>Judul</th><th>Penulis</th><th>Stok</th>${headerAksi}</tr>
          ${barisTabel}
        </table>
      </div>
      ${buatPagination(halamanAktif, totalHalaman)}
    </div>
    <p class="note">Catatan: halaman Peminjaman berisi form (Anggota + Buku + Tgl pinjam) dan tabel riwayat.</p>`;

  ambil('#app').innerHTML = buatKerangkaHalaman('Buku', isiHalaman);
  pasangAksiKerangka();
  pasangAksiPencarianDanHalaman();

  if (bolehEdit) {
    pasangAksiTambahBuku();
    pasangAksiEditBuku(daftarBuku);
    pasangAksiHapusBuku(daftarBuku);
    pasangAksiPinjamBuku(daftarBuku);
  }
}

// --- Pencarian dan pindah halaman ---

function pasangAksiPencarianDanHalaman() {
  const jalankanPencarian = () => {
    kataCari = ambil('#inputCari').value;
    halamanAktif = 1;
    tampilkanDataBuku();
  };

  ambil('#tombolCari').onclick = jalankanPencarian;
  ambil('#inputCari').onkeydown = event => {
    if (event.key === 'Enter') jalankanPencarian();
  };

  document.querySelectorAll('[data-halaman]').forEach(tombol => {
    tombol.onclick = () => {
      halamanAktif = Number(tombol.dataset.halaman);
      tampilkanDataBuku();
    };
  });
}

// --- Form tambah / edit buku ---

function buatFormBuku(buku) {
  const judul = buku ? buku.judul : '';
  const penulis = buku ? buku.penulis : '';
  const stok = buku ? buku.stok : 1;

  return `
    <label>Judul</label>
    <input id="formJudul" value="${amankan(judul)}">
    <label>Penulis</label>
    <input id="formPenulis" value="${amankan(penulis)}">
    <label>Stok</label>
    <input id="formStok" type="number" min="0" value="${stok}">`;
}

function bacaFormBuku() {
  return {
    judul: ambil('#formJudul').value.trim(),
    penulis: ambil('#formPenulis').value.trim(),
    stok: Number(ambil('#formStok').value),
  };
}

function dataBukuValid(data) {
  const valid = data.judul && data.penulis && data.stok >= 0;
  if (!valid) {
    tampilkanToast('Judul, penulis, dan stok wajib valid');
  }
  return valid;
}

// --- Tambah buku (Create) ---

function pasangAksiTambahBuku() {
  ambil('#tombolTambah').onclick = () => {
    bukaModal('Tambah Buku', buatFormBuku(null), async () => {
      const data = bacaFormBuku();
      if (!dataBukuValid(data)) return false;   // false = popup tetap terbuka

      await panggilApi('POST', '/books', data);
      tampilkanToast('Buku ditambahkan');
      tampilkanDataBuku();
    });
  };
}

// --- Edit buku (Update) ---

function pasangAksiEditBuku(daftarBuku) {
  document.querySelectorAll('[data-edit]').forEach(tombol => {
    tombol.onclick = () => {
      const buku = daftarBuku.find(b => b.id == tombol.dataset.edit);

      bukaModal('Edit Buku', buatFormBuku(buku), async () => {
        const data = bacaFormBuku();
        if (!dataBukuValid(data)) return false;

        await panggilApi('PUT', '/books/' + buku.id, data);
        tampilkanToast('Buku diperbarui');
        tampilkanDataBuku();
      });
    };
  });
}

// --- Hapus buku (Delete) ---

function pasangAksiHapusBuku(daftarBuku) {
  document.querySelectorAll('[data-hapus]').forEach(tombol => {
    tombol.onclick = () => {
      const buku = daftarBuku.find(b => b.id == tombol.dataset.hapus);
      const isi = `<p>Hapus <b>${amankan(buku.judul)}</b>?</p>`;

      bukaModal('Hapus Buku', isi, async () => {
        await panggilApi('DELETE', '/books/' + buku.id);
        tampilkanToast('Buku dihapus');
        tampilkanDataBuku();
      }, 'Hapus', 'bad');
    };
  });
}

// --- Pinjam buku: backend memvalidasi stok dan anggota, lalu mengurangi stok ---

function pasangAksiPinjamBuku(daftarBuku) {
  document.querySelectorAll('[data-pinjam]').forEach(tombol => {
    tombol.onclick = async () => {
      const buku = daftarBuku.find(b => b.id == tombol.dataset.pinjam);

      // Hanya anggota berstatus aktif yang boleh meminjam
      const semuaAnggota = await panggilApi('GET', '/members');
      const anggotaAktif = semuaAnggota.filter(a => a.status === 'aktif');

      const pilihanAnggota = anggotaAktif
        .map(a => `<option value="${a.id}">${amankan(a.nama)} (${a.nim})</option>`)
        .join('');

      const isi = `
        <label>Anggota</label>
        <select id="formAnggota">${pilihanAnggota}</select>
        <p class="note">Jatuh tempo ${LAMA_PINJAM_HARI} hari. Stok berkurang 1.</p>`;

      bukaModal('Pinjam: ' + amankan(buku.judul), isi, async () => {
        await panggilApi('POST', '/loans', {
          member_id: Number(ambil('#formAnggota').value),
          book_id: buku.id,
          tgl_pinjam: tanggalGeser(0),
          tgl_jatuh_tempo: tanggalGeser(LAMA_PINJAM_HARI),
          tgl_kembali: null,
          denda: 0,
        });
        // Stok buku otomatis dikurangi oleh backend.

        tampilkanToast('Peminjaman dicatat');
        tampilkanDataBuku();
      }, 'Pinjam', 'info');
    };
  });
}


// ===== 6. ROUTER =====
// Halaman ditentukan oleh bagian setelah tanda # di alamat browser.
// Contoh: index.html#buku -> menampilkan Data Buku.

const daftarHalaman = {
  login: tampilkanLogin,
  register: tampilkanRegister,
  dashboard: tampilkanDashboard,
  buku: tampilkanDataBuku,
};

function tampilkanHalamanSesuaiAlamat() {
  const namaHalaman = location.hash.slice(1) || 'login';
  const halamanTerbuka = namaHalaman === 'login' || namaHalaman === 'register';

  // Belum login -> paksa ke halaman login
  if (!penggunaLogin && !halamanTerbuka) {
    location.hash = 'login';
    return;
  }

  // Anggota tidak boleh membuka Dashboard
  if (penggunaLogin && namaHalaman === 'dashboard' && penggunaLogin.role !== 'Pustakawan') {
    location.hash = 'buku';
    return;
  }

  const tampilkan = daftarHalaman[namaHalaman] || tampilkanLogin;
  tampilkan();
}

window.addEventListener('hashchange', tampilkanHalamanSesuaiAlamat);
tampilkanHalamanSesuaiAlamat();
