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
  P.token = ''; P.data = null; P.atur = ''; P.fotoLokal = ''; P.kas = null; P.kasMuat = null; P.kasBulan = '';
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
  const JUDUL_ATUR = { menu: '⚙️ Pengaturan', edit: '📝 Edit Profil', pin: '🔐 Ganti PIN', kas: '📊 Laporan Kas' };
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

/** Ikon garis untuk pil ID Member (kartu identitas) dan Level (kok). */
const IKON_ID = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2.2"/><path d="M5.3 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14 10h4.5M14 13.5h4.5"/></svg>';
const IKON_KOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.3" cy="17.7" r="2.7" fill="#D9D2F3"/><path d="M8.2 15.8 13 4.6M8.2 15.8 19.4 11M8.2 15.8l8.2-8.2M13 4.6c3.6.4 6 2.8 6.4 6.4M10.3 10.9l2.8 2.8"/></svg>';
const IKON_BINTANG = '<svg class="bintang" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
/** Kartu Member: gambar jersey (icons/jersey-member.jpg, dari desain pemilik) berisi foto dan nama punggung saja; ID Member dan Level di kotak bawahnya. */
function kartuMember(d) {
  const k = d.kartu || { level: d.level, terverifikasi: false };
  const lv = LEVEL_INFO[(k.level || 1) - 1][0];
  const panjang = Math.max(6, [...d.nama].length);
  return `<div class="kartu-jersey" aria-label="Kartu Member ${h(d.nama)}, ID ${h(d.id)}${k.terverifikasi ? ', akun terverifikasi' : ''}, level ${lv}">
    <svg class="kj-latar" viewBox="0 0 760 888" aria-hidden="true"><defs><mask id="kjMasker" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="760" height="888">
      <image href="icons/jersey-masker.png" width="760" height="888"/></mask></defs><image href="icons/jersey-member.jpg" width="760" height="888" mask="url(#kjMasker)"/></svg>
    <button type="button" class="kj-foto" data-a="profilPilihFoto" aria-label="Ganti foto profil"><img src="${h(fotoSaya(d))}" alt="" width="136" height="136" onerror="this.onerror=null;this.src='${FOTO_BAWAAN}'"></button>
    <button type="button" class="kj-kamera" data-a="profilPilihFoto" aria-label="Ganti foto profil">${ikonKamera}</button>
    <div class="kj-nama" style="font-size:${Math.min(11, 76 / panjang).toFixed(1)}cqw">${h(d.nama)}</div>
  </div>
  <div class="kartu-info"><span class="pil-id">${IKON_ID}ID MEMBER: <b>${h(d.id)}</b>${k.terverifikasi ? '<i class="titik" aria-hidden="true"></i><span class="cap-verif">TERVERIFIKASI ✓</span>' : ''}</span><span class="pil-level">${IKON_KOK}LEVEL: <b>${h(lv)}</b>${IKON_BINTANG}</span></div>
  ${k.terverifikasi ? '' : `<div class="minta-verif">${tombolWaAdmin('Verifikasi Akun', `Halo Admin, aku Kak ${d.nama} (${d.id}), mau verifikasi akun member ya 🙏`, 'hijau')}<p class="redup">Akun yang sudah diverifikasi admin dapat tanda Terverifikasi ✓ di kartu member.</p></div>`}
  <input type="file" accept="image/*" data-c="profilFoto" id="inputFoto" hidden>
  <div class="foto-aksi"><button class="btn garis" data-a="profilPilihFoto">📷 Ganti Foto</button><button class="btn garis" data-a="profilBagikan">📤 Bagikan Profil</button>${d.foto ? '<button class="btn polos" data-a="profilFotoBawaan">🗑️ Hapus Foto</button>' : ''}</div>`;
}
function isiProfil(d) {
  if (P.atur === 'menu') return menuPengaturan();
  if (P.atur === 'edit') return aturProfil(d);
  if (P.atur === 'pin') return gantiPin();
  if (P.atur === 'kas') return laporanKas();
  return ringkasProfil(d);
}

/** Halaman Profil: Kartu Member, riwayat mabar, bantuan admin, cek giliran main. Data diri hanya di Pengaturan. */
function ringkasProfil(d) {
  const riwayat = d.riwayat.length ? `<div class="daftar">${d.riwayat.map((t) => `<div class="baris riwayat"><div><strong>${t.sesi ? h(t.sesi.judul) : h(t.id)}</strong><br>
      <small>${t.sesi ? tglPanjang(t.sesi.tanggal) : ''}${t.hadir ? ' · 🟢 Hadir' : ''}</small></div>${lencana(t.status)}</div>`).join('')}</div>`
    : '<p class="redup">Belum ada riwayat mabar. Yuk ikut mabar pertamamu!</p>';
  const persen = persenProfil(d);
  return `<section class="profil-kartu">${kartuMember(d)}</section>
    ${kartuKas()}
    <button class="btn utama penuh besar" data-a="profilAtur" data-id="menu">⚙️ Pengaturan</button>
    ${persen < 100 ? `<p class="redup" style="text-align:center">Data member ${persen}% lengkap. Lengkapi di Pengaturan &gt; Edit Profil ya.</p>` : ''}
    <section class="kartu"><h2>Riwayat mabar</h2>${riwayat}</section>
    <section class="kartu"><h2>Bantuan admin</h2><p class="redup">Untuk kendala transfer, ganti nomor, atau oper slot ke teman.</p>
      ${tombolWaAdmin('Hubungi Admin via WhatsApp', `Halo Admin PB Bubble Land, aku ${d.nama} (${d.wa}). Aku mau tanya soal `, 'utama')}</section>
    <button class="btn polos penuh besar" data-a="ke" data-id="rotasi">Cek Giliran Main</button>
    <p style="text-align:center"><button class="tautan" data-a="profilKeluar">Keluar dari profil</button></p>`;
}

// ----- Laporan Kas Komunitas (hanya untuk member yang sudah masuk PIN; angka gabungan tanpa data pribadi) -----
/** Mengambil laporan kas di latar belakang, sekali per buka Profil. */
function muatKas(paksa) {
  if (!P.token || (P.kasMuat && !paksa)) return;
  P.kasMuat = apiProfil('memberKas').then((k) => { P.kas = k; if (S.hal === 'profil') gambar(); })
    .catch((e) => { P.kasMuat = null; if (P.atur === 'kas') toast(e.message); });
}
function kartuKas() {
  muatKas();
  const k = P.kas;
  return `<button class="kartu kartu-kas" data-a="profilAtur" data-id="kas"><span class="kk-judul">📊 Laporan Kas Komunitas</span>
    <span class="redup">Uang kas PB Bubble Land: masuk, keluar, dan sisa saldo.</span>
    <span class="kk-bawah"><span><small>Saldo kas sekarang</small><b>${k ? rp(k.saldo) : 'Memuat...'}</b></span><span class="kk-lihat">Lihat ›</span></span></button>`;
}
const namaBulanKas = (b, pendek) => tglObj(b + '-01').toLocaleDateString('id-ID', pendek ? { month: 'short' } : { month: 'long', year: 'numeric' });
function laporanKas() {
  muatKas();
  const k = P.kas;
  if (!k) return memuat() + kembaliAtur('');
  const daftar = k.bulan.map((x) => x.bulan), ini = new Date().toLocaleDateString('sv-SE').slice(0, 7);
  if (!P.kasBulan || (P.kasBulan !== 'semua' && !daftar.includes(P.kasBulan))) P.kasBulan = daftar.includes(ini) ? ini : daftar[0] || 'semua';
  const pilih = P.kasBulan, semua = pilih === 'semua';
  const dipakai = semua ? k.bulan : k.bulan.filter((x) => x.bulan === pilih);
  const masuk = dipakai.reduce((a, x) => a + x.masuk, 0), keluar = dipakai.reduce((a, x) => a + x.keluar, 0), kat = {};
  dipakai.forEach((x) => Object.entries(x.kategori).forEach(([n, v]) => { kat[n] = (kat[n] || 0) + v; }));
  const katUrut = Object.entries(kat).sort((a, b) => b[1] - a[1]), maks = katUrut[0]?.[1] || 1;
  const cocok = (t) => semua || String(t || '').startsWith(pilih);
  const mabar = k.mabar.filter((m) => cocok(m.tanggal)), lain = k.lain.filter((x) => cocok(x.tanggal)), lainMasuk = (k.lainMasuk || []).filter((x) => cocok(x.tanggal));
  const chip = (id, teks) => `<button class="${id === pilih ? 'aktif' : ''}" data-a="profilKasBulan" data-id="${id}" aria-pressed="${id === pilih}">${teks}</button>`;
  const baris = (n, v, kelas) => `<span>${h(n)}</span><span class="${kelas}">${kelas === 'plus' ? '+' : '−'}${rp(v).replace('Rp ', '')}</span>`;
  const kartuMabar = (m) => {
    const kel = Object.entries(m.keluar), total = kel.reduce((a, [, v]) => a + v, 0), sisa = m.masuk - total;
    return `<div class="kartu kas-mabar"><h3>${h(tglPendek(m.tanggal))} · ${h(m.judul)}</h3><p class="redup">${m.lokasi ? h(m.lokasi) + ' · ' : ''}${m.peserta} peserta</p>
      <div class="kas-rinci">${baris('Uang masuk (HTM)', m.masuk, 'plus')}${kel.map(([n, v]) => baris(n, v, 'minus')).join('')}
      <span class="kas-sisa">Sisa untuk kas</span><span class="kas-sisa ${sisa < 0 ? 'minus' : 'plus'}">${sisa < 0 ? '−' : '+'}${rp(Math.abs(sisa)).replace('Rp ', '')}</span></div></div>`;
  };
  return `${kembaliAtur('')}
    <div class="kas-bulan" role="group" aria-label="Pilih bulan">${daftar.slice(0, 6).map((b, i) => chip(b, i ? namaBulanKas(b, true) : namaBulanKas(b))).join('')}${chip('semua', 'Semua')}</div>
    <div class="kartu kas-saldo"><small>Saldo kas komunitas</small><span class="angka">${rp(k.saldo)}</span><small>Gabungan semua rekening &amp; cash</small></div>
    <h2 class="kas-periode">${semua ? 'Semua waktu' : h(namaBulanKas(pilih))}</h2>
    <div class="kas-tiga"><div><small>Masuk</small><b class="plus">${rp(masuk)}</b></div><div><small>Keluar</small><b class="minus">${rp(keluar)}</b></div><div><small>Selisih</small><b class="${masuk - keluar < 0 ? 'minus' : 'plus'}">${rp(masuk - keluar)}</b></div></div>
    <section class="kartu"><h3>Uang keluar dipakai untuk</h3>${katUrut.length ? katUrut.map(([n, v]) => `<div class="kas-bar" title="${h(n)}: ${rp(v)}"><div class="kas-ket"><span>${h(n)}</span><span>${rp(v)}</span></div><div class="kas-jalur"><div style="width:${Math.max(2, Math.round(v / maks * 100))}%"></div></div></div>`).join('') : '<p class="redup">Belum ada pengeluaran di periode ini.</p>'}</section>
    <h2 class="kas-periode">Rincian tiap mabar</h2>
    ${mabar.length ? mabar.map(kartuMabar).join('') : '<p class="redup">Belum ada mabar dengan peserta lunas di periode ini.</p>'}
    ${lainMasuk.length ? `<div class="kartu kas-mabar kas-lain"><h3>Pemasukan di luar mabar</h3><div class="kas-rinci">${lainMasuk.map((x) => baris(`${tglPendek(x.tanggal)} · ${x.kategori}${x.ket ? ' (' + x.ket + ')' : ''}`, x.nominal, 'plus')).join('')}</div></div>` : ''}
    ${lain.length ? `<div class="kartu kas-mabar kas-lain"><h3>Pengeluaran di luar mabar</h3><div class="kas-rinci">${lain.map((x) => baris(`${tglPendek(x.tanggal)} · ${x.kategori}${x.ket ? ' (' + x.ket + ')' : ''}`, x.nominal, 'minus')).join('')}</div></div>` : ''}
    <p class="redup" style="text-align:center">Angka diperbarui otomatis dari catatan admin. Tidak menampilkan nama peserta atau nomor rekening.</p>
    ${kembaliAtur('')}`;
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
      <fieldset class="level"><legend>Level Kemampuan (Penilaian Diri)</legend><p class="redup petunjuk-level">Nggak usah bingung Kak, pilih yang paling mendekati aja.</p>${LEVEL_INFO.map(([, judul, ikon, ket], i) => `<label class="opsi-level"><input type="radio" name="level" value="${i + 1}" ${d.level === i + 1 ? 'checked' : ''}>
        <span class="ikon" aria-hidden="true">${ikon}</span><span><strong>${judul}</strong><small>${ket}</small></span></label>`).join('')}</fieldset>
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
// ===== Bagikan Profil: kartu jersey digambar ulang jadi gambar story 1080x1920 (untuk Story IG, Status WA, TikTok, atau galeri) =====
const muatGambar = (src) => new Promise((ok, gagal) => {
  const i = new Image();
  if (/^https?:/.test(src)) i.crossOrigin = 'anonymous';
  i.onload = () => ok(i); i.onerror = () => gagal(new Error('Gambar tidak termuat.')); i.src = src;
});
/** Foto Drive tidak bisa langsung digambar di kanvas, jadi diambil sebagai data gambar dari server sekali saja. */
async function fotoUntukGambar(d) {
  if (P.fotoLokal) return P.fotoLokal;
  if (!d.foto) return FOTO_BAWAAN;
  try { const r = await apiProfil('memberFotoData'); if (r.foto) { P.fotoLokal = r.foto; return r.foto; } } catch (e) { /* pakai foto bawaan */ }
  return FOTO_BAWAAN;
}
const kotakBulat = (x, a, b, w, t, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, t, r); else x.rect(a, b, w, t); };

async function gambarKartuMember(d) {
  const k = d.kartu || { level: d.level, terverifikasi: false };
  const lv = LEVEL_INFO[(k.level || 1) - 1][0];
  if (document.fonts) await Promise.all(['700 40px Figtree', '800 40px Figtree', '900 40px Figtree', '800 40px "Barlow Condensed"', '500 40px "Plus Jakarta Sans"', '700 40px "Plus Jakarta Sans"'].map((f) => document.fonts.load(f).catch(() => {})));
  const [jersey, masker, foto] = await Promise.all([muatGambar('icons/jersey-member.jpg'), muatGambar('icons/jersey-masker.png'),
    fotoUntukGambar(d).then(muatGambar).catch(() => muatGambar(FOTO_BAWAAN))]);
  const L = 1080, T = 1920, c = document.createElement('canvas');
  c.width = L; c.height = T;
  const x = c.getContext('2d'), F = (w, px) => `${w} ${px}px Figtree, system-ui, sans-serif`;
  // Latar lembut dengan gelembung, warna asli PB Bubble Land (tidak ikut tema).
  const g = x.createLinearGradient(0, 0, L, T);
  g.addColorStop(0, '#E2F5F7'); g.addColorStop(0.55, '#F6F1E8'); g.addColorStop(1, '#EEE1FA');
  x.fillStyle = g; x.fillRect(0, 0, L, T);
  [[130, 170, 90, '#BFE8EE'], [960, 300, 64, '#E3D0F6'], [70, 1700, 80, '#E3D0F6'], [1000, 1800, 120, '#BFE8EE'], [880, 110, 34, '#D7B4F5'], [190, 1480, 30, '#BFE8EE']]
    .forEach(([cx, cy, r, w]) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = w; x.globalAlpha = 0.6; x.fill(); x.globalAlpha = 1; });
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#177F8B'; x.font = F(900, 80); x.fillText('PB Bubble Land', L / 2, 250);
  x.fillStyle = '#6E3FA3'; x.font = F(700, 42); x.fillText('Your Happy Bubble, No Trouble', L / 2, 322);
  // Jersey tanpa latar (dipotong masker), sama seperti di halaman Profil.
  const W = 960, H = W * 888 / 760, X0 = (L - W) / 2, Y0 = 380, u = W / 100;
  const off = document.createElement('canvas'); off.width = 760; off.height = 888;
  const o = off.getContext('2d');
  o.drawImage(masker, 0, 0, 760, 888); o.globalCompositeOperation = 'source-in'; o.drawImage(jersey, 0, 0, 760, 888);
  x.save(); x.shadowColor = 'rgba(40,40,70,.18)'; x.shadowBlur = 40; x.shadowOffsetY = 18; x.drawImage(off, X0, Y0, W, H); x.restore();
  // Foto di badge bulat.
  const fx = X0 + 0.496 * W, fy = Y0 + 0.166 * H, fr = 0.1 * W, ir = fr - 1.6 * u;
  x.save(); x.shadowColor = 'rgba(43,53,80,.2)'; x.shadowBlur = 2 * u; x.shadowOffsetY = 0.6 * u;
  x.beginPath(); x.arc(fx, fy, fr, 0, 7); x.fillStyle = '#fff'; x.fill(); x.restore();
  x.beginPath(); x.arc(fx, fy, fr - 0.9 * u, 0, 7); x.setLineDash([1.2 * u, 0.8 * u]); x.lineWidth = 0.35 * u; x.strokeStyle = '#C5CCD8'; x.stroke(); x.setLineDash([]);
  const sisi = Math.min(foto.naturalWidth || foto.width, foto.naturalHeight || foto.height);
  x.save(); x.beginPath(); x.arc(fx, fy, ir, 0, 7); x.clip();
  x.drawImage(foto, ((foto.naturalWidth || foto.width) - sisi) / 2, ((foto.naturalHeight || foto.height) - sisi) / 2, sisi, sisi, fx - ir, fy - ir, 2 * ir, 2 * ir); x.restore();
  // Nama punggung, garis, dan ID: huruf ungu bergaris tepi putih.
  const tulis = (t, y, font, warna, tepi, cx = L / 2) => { x.font = font; x.lineJoin = 'round'; x.lineWidth = tepi; x.strokeStyle = '#fff'; x.strokeText(t, cx, y); x.fillStyle = warna; x.fillText(t, cx, y); };
  const nama = String(d.nama || '').toUpperCase();
  const NAMA_F = (px) => `800 ${px}px "Barlow Condensed", Figtree, sans-serif`, JK = (w, px) => `${w} ${px}px "Plus Jakarta Sans", Figtree, sans-serif`;
  let ukuran = Math.min(11, 76 / Math.max(6, [...nama].length)) * u;
  x.font = NAMA_F(ukuran);
  while (x.measureText(nama).width > 0.84 * W && ukuran > 12) { ukuran -= 2; x.font = NAMA_F(ukuran); }
  x.save(); x.shadowColor = 'rgba(63,61,126,.28)'; x.shadowBlur = 1.4 * u; x.shadowOffsetY = 0.5 * u;
  tulis(nama, Y0 + 0.418 * H, NAMA_F(ukuran), '#3F3D7E', 0.6 * u); x.restore();
  // Dua pil di bawah jersey: "ID MEMBER: PB-xxx • TERVERIFIKASI ✓" dan "LEVEL: Nama ⭐".
  const pt = 96, fs = 38, pd = 34, ik = 44, gap = 14;
  const lebar = (bag) => bag.reduce((n, b) => { x.font = b.f; return n + (b.w ?? x.measureText(b.t).width); }, 0);
  const reg = JK(500, fs), tebal = JK(700, fs), capF = JK(700, 26);
  x.font = capF; const capW = x.measureText('TERVERIFIKASI ✓').width + 44;
  const bagId = [{ w: ik + gap }, { t: 'ID MEMBER: ', f: reg }, { t: d.id, f: tebal }].concat(k.terverifikasi ? [{ w: 44 }, { w: capW, cap: true }] : []);
  const bagLv = [{ w: ik + gap, kok: true }, { t: 'LEVEL: ', f: reg }, { t: lv, f: tebal }, { w: 16 }, { w: 40, bintang: true }];
  const wId = lebar(bagId) + 2 * pd, wLv = lebar(bagLv) + 2 * pd, sebaris = wId + wLv + 28 <= L - 80;
  const by = Y0 + H + 34, pil = [[bagId, wId, sebaris ? (L - wId - wLv - 28) / 2 : (L - wId) / 2, by, true], [bagLv, wLv, sebaris ? (L - wId - wLv - 28) / 2 + wId + 28 : (L - wLv) / 2, sebaris ? by : by + pt + 24, false]];
  x.textAlign = 'left';
  pil.forEach(([bag, w, px, py, ungu]) => {
    x.save(); x.shadowColor = 'rgba(74,63,142,.16)'; x.shadowBlur = 24; x.shadowOffsetY = 8; x.fillStyle = ungu ? '#F3F1FC' : '#fff'; kotakBulat(x, px, py, w, pt, pt / 2); x.fill(); x.restore();
    x.lineWidth = 3; x.strokeStyle = ungu ? '#B7B3E6' : '#E2E4F0'; kotakBulat(x, px, py, w, pt, pt / 2); x.stroke();
    let cx = px + pd; const cy = py + pt / 2;
    bag.forEach((b) => {
      x.strokeStyle = '#3B3F5C'; x.lineWidth = 3.4; x.lineCap = 'round'; x.lineJoin = 'round';
      if (b.w && !b.cap && !b.bintang && b.w === ik + gap) {
        if (b.kok) { const sk = ik / 24, X = (v) => cx + v * sk, Y = (v) => cy + (v - 12) * sk; x.beginPath(); x.arc(X(6.3), Y(17.7), 2.7 * sk, 0, 7); x.fillStyle = '#D9D2F3'; x.fill(); x.stroke(); x.beginPath(); [[13, 4.6], [19.4, 11], [16.4, 7.6]].forEach(([a, b2]) => { x.moveTo(X(8.2), Y(15.8)); x.lineTo(X(a), Y(b2)); }); x.moveTo(X(13), Y(4.6)); x.quadraticCurveTo(X(18.6), Y(5.4), X(19.4), Y(11)); x.moveTo(X(10.3), Y(10.9)); x.lineTo(X(13.1), Y(13.7)); x.stroke(); }
        else { kotakBulat(x, cx, cy - 15, ik, 30, 6); x.stroke(); x.beginPath(); x.arc(cx + 13, cy - 3, 5, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx + 6, cy + 9); x.quadraticCurveTo(cx + 13, cy + 1, cx + 20, cy + 9); x.moveTo(cx + 27, cy - 4); x.lineTo(cx + 37, cy - 4); x.moveTo(cx + 27, cy + 5); x.lineTo(cx + 37, cy + 5); x.stroke(); }
      } else if (b.cap) {
        x.fillStyle = 'rgba(255,255,255,.7)'; kotakBulat(x, cx, cy - 25, b.w, 50, 25); x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#9C88D8'; x.stroke();
        x.fillStyle = '#5B4BA8'; x.font = capF; x.fillText('TERVERIFIKASI ✓', cx + 22, cy + 1);
      } else if (b.bintang) {
        x.beginPath(); for (let n = 0; n < 10; n++) { const r = n % 2 ? 8 : 19, a = -Math.PI / 2 + n * Math.PI / 5; x.lineTo(cx + 20 + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); x.fillStyle = '#F7B928'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#E39A12'; x.stroke();
      } else if (b.w === 44 && ungu) {
        x.beginPath(); x.arc(cx + 22, cy, 5, 0, 7); x.fillStyle = '#9C88D8'; x.fill();
      } else if (b.t) { x.font = b.f; x.fillStyle = '#2A2F4A'; x.fillText(b.t, cx, cy + 1); }
      x.font = b.f || x.font; cx += b.w ?? x.measureText(b.t).width;
    });
  });
  x.textAlign = 'center';
  const bawah = by + (sebaris ? pt : 2 * pt + 24);  // Kaki gambar.
  x.fillStyle = '#1F3A5F'; x.font = F(800, 46); x.fillText('Member PB Bubble Land', L / 2, bawah + 80);
  x.fillStyle = '#127A86'; x.font = F(700, 36); x.fillText('pbbubbleland-id.github.io', L / 2, bawah + 134);
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error('Gambar gagal dibuat.'))), 'image/jpeg', 0.92));
}
HAL.profil = halProfil;

Object.assign(KLIK, {
  /** Dari layar sukses daftar: buka Profil dengan nomor WA yang baru dipakai, langsung ke Buat PIN / Masuk. */
  async keProfil() {
    if (!P.token) P.cek = await api('memberStatus', { wa: S.wa });
    await ke('profil');
    $('input[name=pin]')?.focus();
  },
  profilAtur(el) { P.atur = el.dataset.id || ''; if (P.atur === 'kas') muatKas(true); gambar(); window.scrollTo(0, 0); },
  profilKasBulan(el) { P.kasBulan = el.dataset.id; gambar(); },
  profilPilihFoto() { $('#inputFoto')?.click(); },
  async profilBagikan() {
    P.bagi = null;
    bukaDialog(`<h2>Bagikan Profil</h2><div class="bagi-pratinjau"><p class="redup">Menyiapkan gambar kartu member...</p></div>
      <div class="bagi-aksi"><button class="btn utama" data-a="profilBagikanKirim" disabled>📤 Bagikan</button><button class="btn garis" data-a="profilBagikanSimpan" disabled>⬇️ Simpan ke Galeri</button></div>
      <p class="redup">Bagikan langsung ke Story Instagram, Status WhatsApp, atau TikTok. Bisa juga disimpan dulu ke galeri.</p>`);
    try {
      const blob = await gambarKartuMember(P.data);
      const nama = String(P.data.nama || 'member').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'member';
      P.bagi = new File([blob], `kartu-member-${nama}.jpg`, { type: 'image/jpeg' });
      $('.bagi-pratinjau').innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="Gambar kartu member untuk dibagikan">`;
      document.querySelectorAll('.bagi-aksi button').forEach((b) => { b.disabled = false; });
    } catch (e) { $('.bagi-pratinjau').innerHTML = `<div class="info merah">Gambar gagal dibuat. Coba lagi ya. (${h(e.message)})</div>`; }
  },
  async profilBagikanKirim() {
    const f = P.bagi;
    if (!f) return;
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], title: 'Kartu Member PB Bubble Land' }); } catch (e) { if (e.name !== 'AbortError') toast('Gagal membagikan. Coba Simpan ke Galeri dulu ya.'); }
    } else { KLIK.profilBagikanSimpan(); toast('HP ini belum bisa bagikan langsung. Gambar sudah disimpan, unggah dari galeri ya.'); }
  },
  profilBagikanSimpan() {
    const f = P.bagi;
    if (!f) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.append(a); a.click(); a.remove();
    toast('Gambar disimpan ✓ Cek galeri atau folder Download.');
  },
  async profilFotoBawaan() {
    if (!confirm('Hapus foto profil? Nanti otomatis kembali ke foto default PB Bubble Land.')) return;
    pakaiProfil(await apiProfil('memberFoto', { foto: '' })); P.fotoLokal = '';
    gambar(); toast('Foto dihapus. Sekarang pakai foto default.');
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
