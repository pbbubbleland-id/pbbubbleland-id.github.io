'use strict';
// PB Bubble Land - tampilan peserta. Admin ada di admin.js, rotasi lapangan di rotasi.js.

const $ = (s, el = document) => el.querySelector(s);
const h = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = (n) => (n < 0 ? '-' : '') + 'Rp ' + Math.abs(Number(n) || 0).toLocaleString('id-ID');
const amanUrl = (u) => (/^https:\/\//.test(u) ? h(u) : '');
const tglObj = (s) => new Date(s + 'T00:00:00');
const tglPanjang = (s) => tglObj(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const tglPendek = (s) => tglObj(s).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const jam = (s) => `${h(s.mulai.replace(':', '.'))} – ${h(s.selesai.replace(':', '.'))} WIB`;

const simpanan = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('pbbl_' + k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem('pbbl_' + k, JSON.stringify(v)),
};
/** HP yang pernah login PIC dengan PIN benar: tombol PIC tampil di sini saja. */
const hpPic = () => simpanan.get('pic', false);

// S = seluruh keadaan app di satu tempat.
const S = { hal: 'jadwal', publik: null, pilih: null, orang: null, baru: null, langkah: 'nomor', hasil: null, wa: simpanan.get('wa', ''), tiket: null, bukti: '' };
let prosesFoto = Promise.resolve(); // dibereskan dulu sebelum form dikirim

const WARNA = { 'Lunas': 'hijau', 'Menunggu Verifikasi': 'kuning', 'Menunggu Pembayaran': 'kuning', 'Waiting List': 'ungu', 'Ditolak': 'merah', 'Batal': 'merah' };
const lencana = (s) => `<span class="lencana ${WARNA[s] || ''}">${h(s)}</span>`;
const kosong = (t) => `<div class="kartu kosong">${t}</div>`;
const opsi = (daftar, nilai) => daftar.map((d) => {
  const [v, t] = Array.isArray(d) ? d : [d, d];
  return `<option value="${h(v)}" ${String(v) === String(nilai ?? '') ? 'selected' : ''}>${h(t)}</option>`;
}).join('');

// ---------- Komunikasi ----------
async function api(aksi, data = {}, token = '') {
  if (!API_URL) throw new Error('App belum tersambung ke backend. Isi API_URL di js/config.js.');
  let r;
  try {
    const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...data, aksi, token }) });
    r = await res.json();
  } catch {
    throw new Error('Gagal terhubung ke server. Cek internet lalu coba lagi.');
  }
  if (!r.ok) {
    if (r.kode === 'ADMIN') adminKeluar();
    throw Object.assign(new Error(r.pesan), { kode: r.kode });
  }
  return r.data;
}

let waktuToast;
function toast(pesan) {
  const t = $('#toast');
  t.textContent = pesan;
  if (t.showPopover) { // popover supaya tetap terlihat di atas dialog
    t.popover = 'manual';
    if (t.matches(':popover-open')) t.hidePopover();
    t.showPopover();
  }
  t.classList.add('tampil');
  clearTimeout(waktuToast);
  waktuToast = setTimeout(() => { t.classList.remove('tampil'); if (t.hidePopover && t.matches(':popover-open')) t.hidePopover(); }, 6000);
}

/** Menjalankan aksi sambil mematikan tombol. Pesan sukses hanya muncul kalau server benar-benar menjawab OK. */
async function kerjakan(tombol, fn) {
  if (tombol?.disabled) return;
  const teks = tombol?.innerHTML;
  if (tombol) { tombol.disabled = true; tombol.textContent = 'Memproses...'; }
  try { await fn(); } catch (e) { toast(e.message); } finally {
    if (tombol?.isConnected) { tombol.disabled = false; tombol.innerHTML = teks; }
  }
}

function bukaDialog(isi) {
  const d = $('#dialog');
  d.innerHTML = isi + '<div class="aksi"><button type="button" class="btn polos penuh" data-a="tutup">Tutup</button></div>';
  if (!d.open) d.showModal();
}
const tutupDialog = () => $('#dialog').open && $('#dialog').close();

/** Mengecilkan gambar sebelum dikirim. maksHuruf membatasi panjang hasil akhirnya. */
async function kecilkan(file, sisi, maksHuruf = Infinity) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error('File ini tidak bisa dibaca sebagai gambar.'); });
    for (let mutu = 0.8; ; mutu -= 0.15) {
      const skala = Math.min(1, sisi / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * skala));
      c.height = Math.max(1, Math.round(img.height * skala));
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      const hasil = c.toDataURL('image/jpeg', mutu);
      if (hasil.length <= maksHuruf) return hasil;
      if (mutu < 0.4) throw new Error('Foto terlalu besar.');
    }
  } finally { URL.revokeObjectURL(url); }
}

// ---------- Data ----------
/** Server Google butuh beberapa detik, jadi jadwal terakhir ditampilkan dulu sambil yang baru dimuat. */
function publikTersimpan() {
  const p = simpanan.get('publik', null), hariIni = new Date().toLocaleDateString('sv-SE');
  return p ? { ...p, jadwal: p.jadwal.filter((s) => s.tanggal >= hariIni) } : null;
}
S.publik = publikTersimpan();
function muatPublik() {
  S.muat = api('publik').then((p) => { S.publik = p; simpanan.set('publik', p); });
  return S.muat;
}
async function muatTiket() { S.tiket = S.wa ? await api('tiketSaya', { wa: S.wa }) : null; }
function ingatNomor(wa) { S.wa = wa; simpanan.set('wa', wa); }

// ---------- Navigasi ----------
const MENU = [['jadwal', '🏸', 'Jadwal'], ['tiket', '🎟️', 'Tiketku'], ['profil', '👤', 'Profil']];

function gambar() {
  const admin = S.hal === 'admin';
  document.body.classList.toggle('admin', admin || (S.hal === 'rotasi' && !!tokenAdmin));
  $('#nav').hidden = admin;
  $('#nav').innerHTML = MENU.map(([id, ikon, nama]) =>
    `<button data-a="ke" data-id="${id}" ${S.hal === id || (S.hal === 'daftar' && id === 'jadwal') ? 'aria-current="page"' : ''}><span aria-hidden="true">${ikon}</span>${nama}</button>`).join('');
  $('#layar').innerHTML = (HAL[S.hal] || HAL.jadwal)();
}

async function ke(hal) {
  S.hal = hal;
  gambar();
  window.scrollTo(0, 0);
  try {
    if (hal === 'jadwal') await muatPublik();
    if (hal === 'tiket') await muatTiket();
    if (hal === 'rotasi') await muatRotasi();
    if (hal === 'profil') await muatProfil();
  } catch (e) { toast(e.message); }
  if (S.hal === hal) gambar();
}

// ---------- Halaman ----------
const memuat = () => kosong('Memuat data...');
/** Keterangan level untuk pendaftar baru: bahasa sehari-hari, tanpa istilah teknis yang sulit. */
const LEVEL_INFO = [
  ['Newbie', 'L1 · Newbie', '🌱', 'Baru mulai main atau baru belajar. Masih latihan memukul kok dan kadang belum kena.'],
  ['Beginner', 'L2 · Beginner', '🏸', 'Sudah bisa servis dan bolak-balik kok beberapa kali. Mulai paham aturan main ganda.'],
  ['Intermediate', 'L3 · Intermediate', '💪', 'Rally sudah stabil dan panjang. Bisa pukulan jauh ke belakang (lob), pukulan tipis ke depan (dropshot), dan smash.'],
  ['Advance', 'L4 · Advance', '🏆', 'Pukulan kuat dan terarah, gerak kaki cepat. Terbiasa sparing atau ikut turnamen.'],
];
const pilihLevel = (nilai) => `<fieldset class="level"><legend>Level main kamu</legend>
  ${LEVEL_INFO.map(([v, judul, ikon, ket]) => `<label class="opsi-level"><input type="radio" name="level" value="${v}" required ${v === nilai ? 'checked' : ''}>
    <span class="ikon" aria-hidden="true">${ikon}</span><span><strong>${judul}</strong><small>${ket}</small></span></label>`).join('')}
  <p class="redup">Nggak usah bingung Kak, pilih yang paling mendekati aja.</p></fieldset>`;
const NAMA_LANGKAH = { jadwal: 'Jadwal', nomor: 'Nomor WA', bayar: 'Bayar', kirim: 'Kirim' };

function kartuTanggal(s) {
  const d = tglObj(s.tanggal);
  return `<div class="tgl"><span>${d.toLocaleDateString('id-ID', { weekday: 'long' })}</span><span class="angka">${d.getDate()}</span><span>${d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}</span></div>`;
}
function rincianSesi(s) {
  return `<p>⏰ ${jam(s)}</p><p>📍 ${h(s.lokasi)}</p>`;
}

const HAL = {
  jadwal() {
    const j = S.publik?.jadwal.filter((s) => s.status === 'Buka');
    return `<div class="judul"><h1>Pilih jadwal mabar</h1><p>Daftar cukup pakai nomor HP.</p></div>` + (!API_URL ? kosong('App belum tersambung ke backend. Ikuti langkah di README.md.')
      : !j ? memuat()
      : !j.length ? kosong('Belum ada jadwal yang dibuka. Pantau terus ya!')
      : j.map((s) => {
        const sisa = s.kuota - s.terisi;
        return `<button class="kartu tiket" data-a="pilih" data-id="${h(s.id)}">${kartuTanggal(s)}<div class="isi"><h3>${h(s.judul)}</h3>${rincianSesi(s)}
          <div class="baris"><span class="harga">${rp(s.htm)}</span>${sisa > 0 ? `<span class="lencana ${sisa <= 5 ? 'kuning' : ''}">Sisa ${sisa} slot</span>` : '<span class="lencana ungu">Penuh</span>'}</div><span class="ajak">${sisa > 0 ? 'Daftar' : 'Masuk waiting list'}</span></div></button>`;
      }).join('')) + `<button class="btn penuh besar susun" data-a="ke" data-id="rotasi">Cek Giliran Main<small>Siapa yang main sekarang dan berikutnya</small></button>
      ${hpPic() ? '<p class="redup" style="text-align:center"><button class="tautan" data-a="adminBuka">Khusus admin / PIC</button></p>' : ''}`;
  },

  /** Pendaftaran dibuat berurutan, satu fokus per layar: Nomor WA, Bayar, lalu Kirim. Langkah 1 (pilih jadwal) ada di halaman Jadwal. */
  daftar() {
    const s = S.publik?.jadwal.find((x) => x.id === S.pilih);
    if (!s) return kosong('Jadwal ini sudah tidak tersedia.');
    const penuh = s.terisi >= s.kuota, a = S.publik.pengaturan, o = S.orang;
    const nama = o?.nama || S.baru?.nama;
    const urutan = penuh ? ['jadwal', 'nomor', 'kirim'] : ['jadwal', 'nomor', 'bayar', 'kirim'];
    const kini = Math.max(1, urutan.indexOf(S.langkah));
    const jejak = `<ol class="jejak" aria-label="Langkah ${kini + 1} dari ${urutan.length}">${urutan.map((k, i) =>
      `<li class="${i < kini ? 'beres' : ''}" ${i === kini ? 'aria-current="step"' : ''}><b>${i < kini ? '✓' : i + 1}</b>${NAMA_LANGKAH[k]}</li>`).join('')}</ol>`;
    const kembali = (id, teks) => `<button class="tautan" data-a="${id === 'jadwal' ? 'ke' : 'langkah'}" data-id="${id}">← ${teks}</button>`;
    const ringkas = (baris) => `<div class="daftar ringkas">${baris.filter(Boolean).map(([k, v]) => `<div class="baris"><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>`;

    if (urutan[kini] === 'nomor') {
      return `${kembali('jadwal', 'Semua jadwal')}${jejak}
        <section class="kartu"><h2>${h(s.judul)}</h2><p><strong>${tglPanjang(s.tanggal)}</strong></p>${rincianSesi(s)}
          ${s.alamat ? `<p class="redup">${h(s.alamat)}</p>` : ''}${s.pic ? `<p>🙋 PIC: ${h(s.pic)}</p>` : ''}${s.catatan ? `<p>📝 ${h(s.catatan)}</p>` : ''}
          <div class="baris"><span class="harga">${rp(s.htm)}</span>${penuh ? '<span class="lencana ungu">Penuh</span>' : `<span class="lencana">Sisa ${s.kuota - s.terisi} slot</span>`}</div>
          ${amanUrl(s.maps) ? `<div class="aksi"><a class="btn polos kecil" href="${amanUrl(s.maps)}" target="_blank" rel="noopener">Buka petunjuk arah</a></div>` : ''}</section>
        ${!o ? `<form class="kartu" data-f="nomor"><h2>Nomor WhatsApp kamu</h2><p class="redup">Kalau sudah pernah ikut, namamu langsung muncul.</p>
            <label>Nomor WhatsApp<input name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx" autocomplete="tel" value="${h(S.wa)}"></label>
            <button class="btn utama penuh besar">Lanjut / Cek Nomor</button></form>`
        : o.nama ? `<section class="kartu sapa"><h2>Halo Kak ${h(o.nama)}! 👋</h2><p>Data kamu ditemukan.</p><small>${h(o.wa)}</small>
            <button class="btn utama penuh besar" data-a="langkah" data-id="${urutan[2]}">Lanjut</button>
            <p style="text-align:center"><button class="tautan" data-a="gantiNomor">Bukan kamu? Ganti nomor</button></p></section>`
        : `<form class="kartu" data-f="kenalan"><h2>Kenalan dulu yuk</h2><p class="redup">Nomor ${h(o.wa)} belum terdaftar. Isi sekali saja, nanti kamu otomatis jadi member.</p>
            <label>Nama panggilan<input name="nama" required maxlength="40" autocomplete="nickname" value="${h(S.baru?.nama || '')}"></label>
            ${pilihLevel(S.baru?.level)}
            <button class="btn utama penuh besar">Lanjut</button>
            <p style="text-align:center"><button type="button" class="tautan" data-a="gantiNomor">Ganti nomor</button></p></form>`}`;
    }

    if (urutan[kini] === 'bayar') {
      return `${kembali('nomor', 'Kembali')}${jejak}
        <section class="kartu"><h2>Bayar HTM</h2><p class="redup">Transfer dulu, lalu upload foto atau screenshot buktinya.</p>
          <div class="total baris"><span>Total HTM</span><span class="harga">${rp(s.htm)}</span></div>
          ${kotakRekening(a)}${kotakUnggah()}
          <button class="btn utama penuh besar" data-a="keKirim">Lanjut</button></section>`;
    }

    return `${kembali(penuh ? 'nomor' : 'bayar', 'Kembali')}${jejak}
      <form class="kartu" data-f="daftar"><h2>${penuh ? 'Masuk waiting list' : 'Cek lagi sebelum kirim'}</h2>
        ${ringkas([['Nama', h(nama)], ['Jadwal', `${h(s.judul)}<br>${tglPanjang(s.tanggal)}`], ['Jam', jam(s)], !penuh && ['HTM', rp(s.htm)]])}
        ${penuh ? '<div class="info">Slot sudah penuh. Masuk waiting list gratis, transfer hanya setelah admin mengabari ada slot.</div>'
          : `<div class="mini"><img src="${S.bukti}" alt="Bukti transfer yang akan dikirim"></div>`}
        <label class="cek"><input type="checkbox" required><span>${h(a.KEBIJAKAN)}</span></label>
        <button class="btn utama penuh besar">${penuh ? 'Setuju, Masuk Waiting List' : 'Setuju, Kirim &amp; Ambil Slot'}</button>
        ${penuh ? '' : '<p class="catatan-kirim">Slot resmi diamankan setelah bukti transfer dicek admin; kalau batal main, boleh oper slot ke pengganti.</p>'}</form>`;
  },

  berhasil() {
    const t = S.hasil;
    if (!t) return HAL.jadwal();
    const s = t.sesi;
    return `<section class="kartu selesai"><div class="centang" aria-hidden="true">✓</div>
      <h1>${t.waitingList ? 'Kamu masuk waiting list' : 'Slot kamu sudah diamankan!'}</h1>
      <p>${t.waitingList ? 'Belum perlu transfer. Admin akan mengabari lewat WhatsApp kalau ada slot.'
        : 'Bukti transfer sudah diterima dan sedang menunggu pengecekan admin. Statusnya akan berubah jadi <strong>Lunas</strong> di Tiketku.'}</p>
      <div class="daftar ringkas"><div class="baris"><span>Nomor tiket</span><strong>${h(t.id)}</strong></div>
        ${s ? `<div class="baris"><span>Jadwal</span><strong>${h(s.judul)}<br>${tglPanjang(s.tanggal)}</strong></div>` : ''}
        <div class="baris"><span>Status</span>${lencana(t.status)}</div></div>
      <button class="btn utama penuh besar" data-a="ke" data-id="rotasi">Lihat Giliran Main</button>
      <button class="btn polos penuh besar" data-a="ke" data-id="tiket">Lihat Tiketku</button></section>`;
  },

  tiket() {
    return `<div class="judul"><h1>Tiketku</h1></div>
      <form class="kartu" data-f="cekTiket"><label>Nomor WhatsApp<input name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx" autocomplete="tel" value="${h(S.wa)}"></label><button class="btn ${S.tiket ? 'polos' : 'utama'} penuh">Cek tiket</button></form>
      ${S.tiket ? S.tiket.map(kartuTiket).join('') || kosong('Belum ada tiket untuk nomor ini.') : S.wa ? memuat() : ''}
      <button class="btn penuh besar susun" data-a="ke" data-id="rotasi">Cek Giliran Main<small>Siapa yang main sekarang dan berikutnya</small></button>`;
  },

  rotasi: () => halRotasi(),
  admin: () => halAdmin(),
};

const denganNilai = (d, v) => (!v || d.includes(v) ? d : [v, ...d]);
const kotakRekening = (a) => `<div class="rek"><div><small>Transfer ke ${h(a.BANK_NAMA)}</small><br><strong>${h(a.BANK_REKENING)}</strong><br><small>a.n. ${h(a.BANK_ATAS_NAMA)}</small></div><button type="button" class="btn polos kecil" data-a="salin" data-id="${h((a.BANK_REKENING || '').replace(/\D/g, ''))}">Salin No. Rekening</button></div>`;
const isiUnggah = () => (S.bukti ? `<img src="${S.bukti}" alt="Bukti transfer">Ketuk untuk ganti foto`
  : '<span class="ikon" aria-hidden="true">📷</span><strong>Upload Bukti Transfer</strong><small>Ambil foto atau pilih dari galeri</small>');
const kotakUnggah = () => `<label class="unggah"><input type="file" accept="image/*" data-c="bukti"><span class="pratinjau">${isiUnggah()}</span></label>`;

function kartuTiket(t) {
  const s = t.sesi;
  const pesan = { 'Menunggu Verifikasi': 'Bukti sudah diterima. Admin akan mengecek transfermu.', 'Waiting List': 'Belum perlu transfer. Tunggu kabar dari admin ya.',
    'Menunggu Pembayaran': 'Ada slot untukmu! Transfer lalu kirim buktinya sekarang.' }[t.status];
  return `<article class="kartu tiket">${s ? kartuTanggal(s) : ''}<div class="isi"><div class="baris"><strong>${h(t.id)}</strong>${lencana(t.status)}</div>
    <h3>${h(t.nama)}</h3>${s ? `<p>${h(s.judul)}</p>${rincianSesi(s)}` : ''}<p>${rp(t.nominal)}${t.hadir ? ' · 🟢 Hadir' : ''}</p>
    ${pesan ? `<p class="redup">${pesan}</p>` : ''}${t.status === 'Ditolak' ? `<div class="info merah">Alasan: ${h(t.catatan)}</div>` : ''}
    ${['Ditolak', 'Menunggu Pembayaran'].includes(t.status) ? `<button class="btn utama penuh" data-a="kirimUlang" data-id="${h(t.id)}">Kirim bukti transfer</button>` : ''}</div></article>`;
}

// ---------- Aksi ----------
const KLIK = {
  ke: (b) => ke(b.dataset.id),
  tutup: tutupDialog,
  gantiNomor() { S.orang = null; S.baru = null; S.langkah = 'nomor'; gambar(); $('input[name=wa]')?.focus(); },
  pilih(b) { S.pilih = b.dataset.id; S.bukti = ''; S.orang = null; S.baru = null; S.langkah = 'nomor'; S.hal = 'daftar'; gambar(); window.scrollTo(0, 0); },
  langkah(b) { S.langkah = b.dataset.id; gambar(); window.scrollTo(0, 0); },
  async keKirim() {
    await prosesFoto;
    if (!S.bukti) throw new Error('Upload foto bukti transfer dulu ya.');
    KLIK.langkah({ dataset: { id: 'kirim' } });
  },
  async salin(b) {
    try { await navigator.clipboard.writeText(b.dataset.id); toast('Berhasil disalin ✓'); } catch { toast('Tekan lama nomor rekening untuk menyalin.'); }
  },
  async kirimUlang(b) {
    S.bukti = '';
    if (!S.publik) await muatPublik();
    const t = S.tiket.find((x) => x.id === b.dataset.id);
    bukaDialog(`<form data-f="kirimUlang" data-id="${h(t.id)}"><h2>Kirim bukti transfer</h2><p>${h(t.id)} · <strong>${rp(t.nominal)}</strong></p>${kotakRekening(S.publik.pengaturan)}${kotakUnggah()}<br><button class="btn utama penuh">Kirim bukti</button></form>`);
  },
  async install() {
    if (promptInstall) { promptInstall.prompt(); promptInstall = null; $('#tombolInstall').hidden = true; return; }
    bukaDialog('<h2>Install di iPhone</h2><ol><li>Buka halaman ini di Safari.</li><li>Ketuk tombol Bagikan.</li><li>Pilih <strong>Tambah ke Layar Utama</strong>.</li></ol>');
  },
};

const KIRIM = {
  async nomor(f) {
    const orang = await api('cekNomor', { wa: f.wa });
    await (S.muat || muatPublik()); // harga dan rekening yang ditampilkan harus yang terbaru
    S.orang = orang;
    ingatNomor(S.orang.wa);
    gambar();
    $('input[name=nama]')?.focus();
  },
  /** Nomor baru: nama dan level disimpan dulu di HP, baru masuk DB_Members saat bukti dikirim di langkah terakhir. */
  kenalan(f) {
    S.baru = { nama: f.nama.trim(), level: f.level };
    const s = S.publik.jadwal.find((x) => x.id === S.pilih);
    KLIK.langkah({ dataset: { id: s.terisi >= s.kuota ? 'kirim' : 'bayar' } });
  },
  async daftar() {
    const s = S.publik.jadwal.find((x) => x.id === S.pilih);
    const waitingList = s.terisi >= s.kuota;
    if (!waitingList && !S.bukti) { KLIK.langkah({ dataset: { id: 'bayar' } }); throw new Error('Upload foto bukti transfer dulu ya.'); }
    let t;
    try {
      t = await api('daftar', { sesiId: s.id, wa: S.orang.wa, nama: S.baru?.nama, level: S.baru?.level, bukti: waitingList ? '' : S.bukti, waitingList });
    } catch (e) {
      if (e.kode === 'PENUH') { await muatPublik(); gambar(); }
      throw e;
    }
    S.bukti = '';
    S.baru = null;
    S.hasil = { ...t, waitingList };
    S.hal = 'berhasil';
    gambar();
    window.scrollTo(0, 0);
    muatPublik().catch(() => {}); // sisa slot di halaman Jadwal ikut diperbarui
  },
  async cekTiket(f) {
    S.tiket = await api('tiketSaya', { wa: f.wa });
    ingatNomor(f.wa);
    gambar();
  },
  async kirimUlang(f, form) {
    if (!S.bukti) throw new Error('Pilih foto bukti transfer dulu ya.');
    await api('kirimBukti', { tiketId: form.dataset.id, wa: S.wa, bukti: S.bukti });
    S.bukti = '';
    tutupDialog();
    await ke('tiket');
    toast('Bukti terkirim. Tunggu admin mengecek ya.');
  },
};

const UBAH = {
  async bukti(el) {
    if (!el.files[0]) return;
    S.bukti = await kecilkan(el.files[0], 1400);
    $('.pratinjau', el.parentElement).innerHTML = isiUnggah();
  },
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (b && KLIK[b.dataset.a]) Promise.resolve(KLIK[b.dataset.a](b)).catch((err) => toast(err.message));
});
document.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-f]');
  if (!form) return;
  e.preventDefault();
  kerjakan(e.submitter || $('.btn.utama', form), async () => {
    await prosesFoto;
    await KIRIM[form.dataset.f](Object.fromEntries([...new FormData(form)].filter(([, v]) => typeof v === 'string')), form);
  });
});
document.addEventListener('change', (e) => {
  const fn = UBAH[e.target.dataset?.c];
  if (fn) prosesFoto = Promise.resolve(fn(e.target)).catch((err) => toast(err.message));
});

// ---------- Install & mulai ----------
let promptInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptInstall = e; $('#tombolInstall').hidden = false; });
if (/iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone) $('#tombolInstall').hidden = false;
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');

// Link khusus admin (/admin) membuka halaman PIN. Member tidak pernah melihat tombolnya.
window.addEventListener('DOMContentLoaded', () => {
  if (new URLSearchParams(location.search).has('admin')) {
    history.replaceState(null, '', location.pathname);
    KLIK.adminBuka();
  } else ke('jadwal');
});
