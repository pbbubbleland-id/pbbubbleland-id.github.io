'use strict';
// Menu Profil member: nomor WA + PIN 6 digit. Daftar mabar dan Tiketku tetap tanpa PIN.
// HP hanya menyimpan tanda masuk (token) dari server, tidak pernah menyimpan PIN.

const MINAT_PILIHAN = ['Mabar Rutin', 'Coaching / Latihan Teknik', 'Strength Training / Latihan Fisik', 'Sparing Eksternal', 'Turnamen Internal'];
// Data profil terakhir disimpan di HP pemiliknya (yang sudah masuk PIN) supaya Profil langsung tampil, lalu diperbarui dari server.
const P = { token: simpanan.get('profil', ''), cek: null, data: null };
P.data = P.token ? simpanan.get('profilData', null) : null;
function pakaiProfil(d) { P.data = d; simpanan.set('profilData', d); }

/** Link WhatsApp ke admin dengan pesan yang sudah terisi. Kosong kalau admin belum mengisi nomornya. */
function linkWaAdmin(pesan) {
  const wa = String(S.publik?.pengaturan?.WA_ADMIN || '').replace(/\D/g, '');
  return wa ? `https://wa.me/62${wa.replace(/^(62|0)/, '')}?text=${encodeURIComponent(pesan)}` : '';
}
const tombolWaAdmin = (teks, pesan, kelas = 'polos') => {
  const url = linkWaAdmin(pesan);
  return url ? `<a class="btn ${kelas} penuh besar" href="${h(url)}" target="_blank" rel="noopener">💬 ${teks}</a>`
    : `<p class="redup">Nomor WhatsApp admin belum diisi. Tanyakan langsung ke admin di grup ya.</p>`;
};

function keluarProfil() {
  P.token = ''; P.data = null; P.atur = ''; P.fotoLokal = '';
  localStorage.removeItem('pbbl_profil'); localStorage.removeItem('pbbl_profilData');
}

async function apiProfil(aksi, data = {}) {
  try { return await api(aksi, data, P.token); } catch (e) {
    if (e.kode === 'MEMBER') { keluarProfil(); gambar(); }
    throw e;
  }
}

async function muatProfil() {
  if (!S.publik) await (S.muat || muatPublik()).catch(() => {});
  if (P.token) pakaiProfil(await apiProfil('memberProfil'));
}

const isianPin = (nama, label, auto) => `<label>${label}<input name="${nama}" class="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" minlength="6" required autocomplete="${auto}" placeholder="••••••"></label>`;
const lihatPin = '<label class="cek kecil"><input type="checkbox" data-c="lihatPin"><span>Tampilkan PIN</span></label>';

function halProfil() {
  const JUDUL_ATUR = { menu: '⚙️ Pengaturan', edit: '📝 Edit Profil', pin: '🔐 Ganti PIN' };
  const judul = `<h1 class="judul-langkah">${P.token && JUDUL_ATUR[P.atur] || 'Profil'}</h1>`;
  if (P.token) return judul + (P.data ? isiProfil(P.data) : memuat());

  const c = P.cek;
  if (!c) {
    return judul + `<form class="kartu" data-f="profilNomor"><h2>Masuk ke profil</h2>
      <p class="redup">Profil dikunci dengan PIN 6 digit supaya datamu aman. Daftar mabar tetap cukup pakai nomor WhatsApp, tanpa PIN.</p>
      <label>Nomor WhatsApp<input name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx" autocomplete="tel" value="${h(S.wa)}"></label>
      <button class="btn utama penuh besar">Lanjut</button></form>`;
  }
  const ganti = '<p style="text-align:center"><button type="button" class="tautan" data-a="profilGanti">Ganti nomor</button></p>';
  if (c.adaPin) {
    return judul + `<form class="kartu" data-f="profilMasuk"><h2>Halo Kak ${h(c.nama)}! 👋</h2><p class="redup">Masukkan PIN 6 digit untuk nomor ${h(c.wa)}.</p>
      ${isianPin('pin', 'PIN', 'current-password')}${lihatPin}
      <button class="btn utama penuh besar">Masuk</button>${ganti}</form>
      <section class="kartu"><h2>Lupa PIN?</h2><p class="redup">Admin bisa me-reset PIN-mu, lalu kamu buat PIN baru di sini.</p>
      ${tombolWaAdmin('Lupa PIN? Hubungi Admin', `Halo Admin PB Bubble Land, aku ${c.nama} (${c.wa}). Aku lupa PIN profil, tolong di-reset ya.`)}</section>`;
  }
  return judul + `<form class="kartu" data-f="profilBuatPin"><h2>Buat PIN dulu ya, Kak ${h(c.nama)}</h2>
    <p class="redup">PIN ini dipakai setiap kali membuka profil. Jangan dibagikan ke siapa pun, termasuk admin.</p>
    ${isianPin('pin', 'PIN baru (6 angka)', 'new-password')}${isianPin('ulang', 'Ketik ulang PIN', 'new-password')}${lihatPin}
    <div class="info"><strong>Supaya tidak mudah ditebak, hindari:</strong><ul><li>angka sama semua (000000)</li><li>angka berurutan (123456 atau 654321)</li><li>pola berulang (121212, 123123, 112233)</li><li>6 angka terakhir nomor WhatsApp-mu</li></ul></div>
    <button class="btn utama penuh besar">Simpan PIN &amp; Masuk</button>${ganti}</form>`;
}

// Pilihan jawaban persis seperti form database member (DB_Members).
const PILIH = {
  usia: ['20 – 25 tahun', '26 – 30 tahun', '31 – 35 tahun', 'Di atas 35 tahun'],
  kategori: ['Ganda Putri', 'Tunggal Putri'],
  tangan: ['Kanan', 'Kiri'],
  jadwal: ['Weekday Malam (19.00 – 22.00)', 'Weekend Pagi', 'Weekend Sore'],
  dokumentasi: ['Ya, saya bersedia foto/video didokumentasikan untuk sosmed komunitas', 'Tidak, mohon privasi wajah saya dijaga'],
};
/** Persentase isian profil yang sudah terisi. */
function persenProfil(d) {
  const isi = [d.lengkap, d.nama, d.usia, d.domisili, d.darurat, d.kategori.length, d.level, d.tangan, d.minat.length, d.jadwal.length, d.ig || d.tiktok, d.dokumentasi];
  return Math.round(isi.filter(Boolean).length / isi.length * 100);
}
const wajib = '<b class="wajib" aria-hidden="true">*</b>';
const centang = (nama, daftar, terpilih) => daftar.map((v) => `<label class="cek"><input type="checkbox" name="${nama}" value="${h(v)}" ${terpilih.includes(v) ? 'checked' : ''}><span>${h(v)}</span></label>`).join('');
const radio = (nama, daftar, nilai, perlu) => daftar.map((v, i) => `<label class="cek"><input type="radio" name="${nama}" value="${h(v)}" ${v === nilai ? 'checked' : ''} ${perlu && !i ? 'required' : ''}><span>${h(v)}</span></label>`).join('');

const FOTO_BAWAAN = 'icons/avatar-member.jpg';
const fotoSaya = (d) => P.fotoLokal || d.foto || FOTO_BAWAAN;
const ikonKamera = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const TEMA = [['', 'Original Bubble', 'Cyan & Lavender (Jersey Default)', ['#1FA5B5', '#9B5FCF', '#7FC2D3', '#D7B4F5'], '#177F8B'],
  ['candy', 'Cotton Candy', 'Soft Pink & Baby Blue', ['#F48FB1', '#6EC6E6', '#DD8EEB', '#A6E3CF'], '#B83B72'],
  ['matcha', 'Matcha Green', 'Sporty Mint & Forest Green', ['#2E8B57', '#86D67F', '#A8E6CC', '#4F9C9F'], '#2E7D4F'],
  ['sunset', 'Sunset Court', 'Warm Peach & Coral Violet', ['#FF7B6B', '#FFA25A', '#8E5BB0', '#F7D59C'], '#B9472A']];

/** Kartu Member: gambar jersey (icons/jersey-member.jpg, dari desain pemilik) + nama, ID, foto, dan pita level di atasnya. */
function kartuMember(d) {
  const k = d.kartu || { level: d.level, terverifikasi: false };
  const lv = LEVEL_INFO[(k.level || 1) - 1][0];
  const panjang = Math.max(6, [...d.nama].length);
  return `<div class="kartu-jersey" aria-label="Kartu Member ${h(d.nama)}, ID ${h(d.id)}, level ${lv}, ${k.terverifikasi ? 'terverifikasi' : 'belum terverifikasi'}">
    <svg class="kj-latar" viewBox="0 0 760 888" aria-hidden="true"><defs><mask id="kjMasker" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="760" height="888">
      <image href="icons/jersey-masker.png" width="760" height="888"/></mask></defs><image href="icons/jersey-member.jpg" width="760" height="888" mask="url(#kjMasker)"/></svg>
    <button type="button" class="kj-foto" data-a="profilPilihFoto" aria-label="Ganti foto profil"><img src="${h(fotoSaya(d))}" alt="" width="136" height="136" onerror="this.onerror=null;this.src='${FOTO_BAWAAN}'"></button>
    <button type="button" class="kj-kamera" data-a="profilPilihFoto" aria-label="Ganti foto profil">${ikonKamera}</button>
    <div class="kj-nama" style="font-size:${Math.min(8.6, 60 / panjang).toFixed(1)}cqw">${h(d.nama)}</div>
    <div class="kj-garis"></div>
    <div class="kj-id">ID MEMBER: ${h(d.id)}</div>
    <div class="kj-pita"><b>${h(lv.toUpperCase())}</b><span class="cap ${k.terverifikasi ? 'ya' : 'belum'}"><i aria-hidden="true">${k.terverifikasi ? '✓' : '!'}</i>${k.terverifikasi ? 'Terverifikasi' : 'Belum Terverifikasi'}</span></div>
  </div>
  <input type="file" accept="image/*" data-c="profilFoto" id="inputFoto" hidden>
  <div class="foto-aksi"><button class="btn garis" data-a="profilPilihFoto">📷 Ganti Foto</button>${d.foto ? '<button class="btn polos" data-a="profilFotoBawaan">Pakai foto bawaan</button>' : ''}</div>`;
}
function isiProfil(d) {
  if (P.atur === 'menu') return menuPengaturan();
  if (P.atur === 'edit') return aturProfil(d);
  if (P.atur === 'pin') return gantiPin();
  return ringkasProfil(d);
}

/** Halaman Profil: Kartu Member, riwayat mabar, bantuan admin, cek giliran main. Data diri hanya di Pengaturan. */
function ringkasProfil(d) {
  const riwayat = d.riwayat.length ? `<div class="daftar">${d.riwayat.map((t) => `<div class="baris riwayat"><div><strong>${t.sesi ? h(t.sesi.judul) : h(t.id)}</strong><br>
      <small>${t.sesi ? tglPanjang(t.sesi.tanggal) : ''}${t.hadir ? ' · 🟢 Hadir' : ''}</small></div>${lencana(t.status)}</div>`).join('')}</div>`
    : '<p class="redup">Belum ada riwayat mabar. Yuk ikut mabar pertamamu!</p>';
  const persen = persenProfil(d);
  return `<section class="profil-kartu">${kartuMember(d)}</section>
    <button class="btn utama penuh besar" data-a="profilAtur" data-id="menu">⚙️ Pengaturan</button>
    ${persen < 100 ? `<p class="redup" style="text-align:center">Data member ${persen}% lengkap. Lengkapi di Pengaturan &gt; Edit Profil ya.</p>` : ''}
    <section class="kartu"><h2>Riwayat mabar</h2>${riwayat}</section>
    <section class="kartu"><h2>Bantuan admin</h2><p class="redup">Untuk kendala transfer, ganti nomor, atau oper slot ke teman.</p>
      ${tombolWaAdmin('Hubungi Admin via WhatsApp', `Halo Admin PB Bubble Land, aku ${d.nama} (${d.wa}). Aku mau tanya soal `, 'utama')}</section>
    <button class="btn polos penuh besar" data-a="ke" data-id="rotasi">Cek Giliran Main</button>
    <p style="text-align:center"><button class="tautan" data-a="profilKeluar">Keluar dari profil</button></p>`;
}

const kembaliAtur = (ke = 'menu') => `<button class="btn polos penuh besar" data-a="profilAtur" data-id="${ke}">← Kembali</button>`;

function menuPengaturan() {
  const pilihan = [['edit', '📝', 'Edit Profil', 'Data diri untuk database member'], ['pin', '🔐', 'Ganti PIN', 'PIN 6 digit untuk membuka profil']];
  const kini = simpanan.get('tema', '');
  return `<nav class="menu-atur">${pilihan.map(([id, ikon, judul, ket]) => `<button data-a="profilAtur" data-id="${id}"><span class="ikon-bulat" aria-hidden="true">${ikon}</span><span>${judul}<small>${ket}</small></span></button>`).join('')}</nav>
    <section class="kartu tema-langsung"><h2>Pilih Tema Tampilan</h2><p class="redup">Sesuaikan suasana warna aplikasimu. Kartu jersey tetap warna aslinya. Hanya berubah di HP ini.</p>
      <div class="pilih-tema">${TEMA.map(([id, nama, ket, warna]) => `<label><input type="radio" name="tema" value="${id}" data-c="profilTema" ${id === kini ? 'checked' : ''}>
        <span class="tema-teks"><strong>${nama}</strong><small>${ket}</small></span><span class="tema-aktif" aria-hidden="true">✓ Aktif</span>
        <span class="tema-titik" aria-hidden="true">${warna.map((w) => `<i style="background:${w}"></i>`).join('')}</span></label>`).join('')}</div></section>
    ${kembaliAtur('')}`;
}
/** Edit Profil: formulir lengkap sesuai kolom DB_Members. Simpan langsung mengubah sheet. */
function aturProfil(d) {
  return `<p class="redup">Data ini disimpan untuk database member dan hanya dilihat admin. Tekan <strong>Simpan Perubahan</strong> setelah selesai.</p>
    <section class="kartu kelengkapan"><div class="baris"><strong>Profil ${persenProfil(d)}% lengkap</strong></div>
      <div class="bilah" role="progressbar" aria-valuenow="${persenProfil(d)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${persenProfil(d)}%"></i></div></section>
    <form data-f="profilSimpan" id="formProfil">
    <section class="kartu"><h2>Data diri</h2><p class="redup">Tanda ${wajib} wajib diisi.</p>
      <label>Nama Lengkap ${wajib}<input name="lengkap" required maxlength="80" autocomplete="name" value="${h(d.lengkap)}"></label>
      <label>Nama Panggilan ${wajib}<input name="nama" required maxlength="40" autocomplete="nickname" value="${h(d.nama)}"></label>
      <div class="baris data-tetap"><span>Nomor WhatsApp</span><strong>${h(d.wa)}</strong></div>
      <p class="redup">Mau ganti nomor? Hubungi admin lewat tombol di bawah.</p>
      <label>Kelompok Usia ${wajib}<select name="usia" required>${opsi([['', 'Pilih kelompok usia'], ...PILIH.usia], d.usia)}</select></label>
      <label>Domisili (Kecamatan)<input name="domisili" maxlength="60" placeholder="Contoh: Bekasi Utara" value="${h(d.domisili)}"></label>
      <label>Kontak Darurat ${wajib}<input name="darurat" required maxlength="100" placeholder="Nama & nomor, contoh: Suami - 0812xxxx" value="${h(d.darurat)}"></label></section>
    <section class="kartu"><h2>Main badminton</h2>
      <fieldset class="minat"><legend>Kategori Bermain</legend>${centang('kategori', PILIH.kategori, d.kategori)}</fieldset>
      <fieldset class="level"><legend>Level Kemampuan (penilaian diri)</legend>${LEVEL_INFO.map(([, judul, ikon, ket], i) => `<label class="opsi-level"><input type="radio" name="level" value="${i + 1}" ${d.level === i + 1 ? 'checked' : ''}>
        <span class="ikon" aria-hidden="true">${ikon}</span><span><strong>${judul}</strong><small>${ket}</small></span></label>`).join('')}
        <p class="redup">Nggak usah bingung Kak, pilih yang paling mendekati aja.</p></fieldset>
      <fieldset class="minat"><legend>Tangan Dominan</legend><div class="sejajar">${radio('tangan', PILIH.tangan, d.tangan)}</div></fieldset>
      <fieldset class="minat"><legend>Minat Kegiatan</legend>${centang('minat', MINAT_PILIHAN, d.minat)}</fieldset>
      <fieldset class="minat"><legend>Preferensi Hari &amp; Jam Main</legend>${centang('jadwal', PILIH.jadwal, d.jadwal)}</fieldset></section>
    <section class="kartu"><h2>Media sosial &amp; dokumentasi</h2>
      <label>Instagram / Threads<span class="awalan"><b>@</b><input name="ig" maxlength="40" autocapitalize="none" autocomplete="off" value="${h(d.ig)}" placeholder="namaakun"></span></label>
      <label>TikTok<span class="awalan"><b>@</b><input name="tiktok" maxlength="40" autocapitalize="none" autocomplete="off" value="${h(d.tiktok)}" placeholder="namaakun"></span></label>
      <fieldset class="minat"><legend>Persetujuan Dokumentasi ${wajib}</legend>${radio('dokumentasi', PILIH.dokumentasi, d.dokumentasi, true)}</fieldset>
      <button class="btn utama penuh besar">Simpan Perubahan</button></section></form>
    ${kembaliAtur()}`;
}

function gantiPin() {
  return `<form class="kartu" data-f="profilGantiPin"><h2>Ganti PIN</h2><p class="redup">Setelah PIN diganti, HP lain yang masih masuk ke profilmu akan otomatis keluar.</p>
    ${isianPin('lama', 'PIN lama', 'current-password')}${isianPin('pin', 'PIN baru (6 angka)', 'new-password')}${isianPin('ulang', 'Ketik ulang PIN baru', 'new-password')}${lihatPin}
    <div class="info"><strong>Hindari:</strong> angka sama semua, angka berurutan, pola berulang, dan 6 angka terakhir nomor WhatsApp-mu.</div>
    <button class="btn utama penuh besar">Simpan PIN Baru</button></form>
    <section class="kartu"><h2>Lupa PIN lama?</h2>${tombolWaAdmin('Hubungi Admin', 'Halo Admin PB Bubble Land, aku lupa PIN profil, tolong di-reset ya.')}</section>
    ${kembaliAtur()}`;
}

/** Potong foto jadi persegi di tengah, 320 piksel, supaya ringan. */
async function fotoPersegi(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url;
    await img.decode().catch(() => { throw new Error('File ini tidak bisa dibaca sebagai gambar.'); });
    const sisi = Math.min(img.width, img.height), c = document.createElement('canvas');
    c.width = c.height = 320;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320);
    g.drawImage(img, (img.width - sisi) / 2, (img.height - sisi) / 2, sisi, sisi, 0, 0, 320, 320);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

/** Tema disimpan di HP (localStorage), dipasang sebelum halaman digambar. */
function pasangTema(id) {
  if (id) document.documentElement.dataset.tema = id; else delete document.documentElement.dataset.tema;
  const t = TEMA.find((x) => x[0] === (id || '')) || TEMA[0];
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t[4]);
}
pasangTema(simpanan.get('tema', ''));
HAL.profil = halProfil;

Object.assign(KLIK, {
  /** Dari layar sukses daftar: buka Profil dengan nomor WA yang baru dipakai, langsung ke Buat PIN / Masuk. */
  async keProfil() {
    if (!P.token) P.cek = await api('memberStatus', { wa: S.wa });
    await ke('profil');
    $('input[name=pin]')?.focus();
  },
  profilAtur(el) { P.atur = el.dataset.id || ''; gambar(); window.scrollTo(0, 0); },
  profilPilihFoto() { $('#inputFoto')?.click(); },
  async profilFotoBawaan() {
    if (!confirm('Kembali ke foto bawaan PB Bubble Land?')) return;
    pakaiProfil(await apiProfil('memberFoto', { foto: '' })); P.fotoLokal = '';
    gambar(); toast('Foto bawaan dipakai lagi.');
  },  profilGanti() { P.cek = null; gambar(); $('input[name=wa]')?.focus(); },
  profilKeluar() {
    if (!confirm('Keluar dari profil di HP ini? Nanti masuk lagi dengan nomor WhatsApp dan PIN.')) return;
    keluarProfil(); P.cek = null; gambar(); toast('Sudah keluar dari profil.');
  },
});

Object.assign(UBAH, {
  async profilFoto(el) {
    const file = el.files[0];
    if (!file) return;
    try {
      toast('Menyimpan foto...');
      const foto = await fotoPersegi(file);
      pakaiProfil(await apiProfil('memberFoto', { foto }));
      P.fotoLokal = foto;
      gambar(); toast('Foto profil tersimpan ✓');
    } catch (e) { toast(e.message); }
  },
  profilTema(el) { simpanan.set('tema', el.value); pasangTema(el.value); gambar(); toast('Tema diganti ✓'); },
  lihatPin(el) { el.closest('form').querySelectorAll('input.pin').forEach((i) => { i.type = el.checked ? 'text' : 'password'; }); },
});

function masukProfil(r) {
  P.token = r.token; pakaiProfil(r.profil); P.cek = null;
  simpanan.set('profil', r.token);
  ingatNomor(r.profil.wa);
  simpanan.set('nama', r.profil.nama);
  gambar(); window.scrollTo(0, 0);
}

Object.assign(KIRIM, {
  async profilNomor(f) {
    try { P.cek = await api('memberStatus', { wa: f.wa }); } catch (e) {
      if (e.kode === 'BUKAN_MEMBER') { toast(e.message); return; }
      throw e;
    }
    ingatNomor(P.cek.wa);
    if (!S.publik) await (S.muat || muatPublik()).catch(() => {});
    gambar();
    $('input[name=pin]')?.focus();
  },
  async profilMasuk(f) {
    try { masukProfil(await api('memberLogin', { wa: P.cek.wa, pin: f.pin })); } catch (e) {
      if (e.kode === 'BELUM_PIN') { P.cek.adaPin = false; gambar(); }
      $('input[name=pin]') && ($('input[name=pin]').value = '');
      throw e;
    }
  },
  async profilBuatPin(f) {
    if (!/^\d{6}$/.test(f.pin)) throw new Error('PIN harus 6 angka.');
    if (f.pin !== f.ulang) throw new Error('Ketik ulang PIN belum sama. Coba lagi ya.');
    try { masukProfil(await api('memberBuatPin', { wa: P.cek.wa, pin: f.pin })); } catch (e) {
      if (e.kode === 'ADA_PIN') { P.cek.adaPin = true; gambar(); }
      throw e;
    }
    toast('PIN tersimpan. Selamat datang di profilmu!');
  },
  async profilGantiPin(f) {
    if (!/^\d{6}$/.test(f.pin)) throw new Error('PIN baru harus 6 angka.');
    if (f.pin !== f.ulang) throw new Error('Ketik ulang PIN baru belum sama. Coba lagi ya.');
    const r = await apiProfil('memberGantiPin', { lama: f.lama, baru: f.pin });
    P.token = r.token; pakaiProfil(r.profil); P.atur = '';
    simpanan.set('profil', r.token);
    gambar(); window.scrollTo(0, 0);
    toast('PIN baru tersimpan ✓');
  },
  async profilSimpan(f, form) {
    const daftar = (n) => [...form.querySelectorAll(`input[name=${n}]:checked`)].map((x) => x.value);
    pakaiProfil(await apiProfil('memberSimpan', { ...f, kategori: daftar('kategori'), minat: daftar('minat'), jadwal: daftar('jadwal') }));
    P.atur = '';
    simpanan.set('nama', P.data.nama);
    gambar();
    window.scrollTo(0, 0);
    toast('Perubahan tersimpan ✓');
  },
});
