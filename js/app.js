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
const S = { hal: 'jadwal', publik: null, pilih: null, orang: null, wa: simpanan.get('wa', ''), tiket: null, bukti: '' };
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
const MENU = [['jadwal', '🏸', 'Jadwal'], ['tiket', '🎟️', 'Tiketku'], ['rotasi', '🙋', 'Giliran']];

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
  } catch (e) { toast(e.message); }
  if (S.hal === hal) gambar();
}

// ---------- Halaman ----------
const memuat = () => kosong('Memuat data...');
const LEVEL_PILIHAN = [['Newbie', 'Newbie - baru belajar'], ['Beginner', 'Beginner - sudah bisa rally pendek'], ['Intermediate', 'Intermediate - bisa lob, drop, smash'], ['Advance', 'Advance - siap sparing']];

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
      }).join('')) + `<button class="btn penuh besar susun" data-a="ke" data-id="rotasi">Lihat Giliran Main<small>Siapa yang main sekarang dan berikutnya</small></button>
      ${hpPic() ? '<p class="redup" style="text-align:center"><button class="tautan" data-a="adminBuka">Khusus admin / PIC</button></p>' : ''}`;
  },

  daftar() {
    const s = S.publik?.jadwal.find((x) => x.id === S.pilih);
    if (!s) return kosong('Jadwal ini sudah tidak tersedia.');
    const penuh = s.terisi >= s.kuota, a = S.publik.pengaturan, o = S.orang;
    return `<button class="tautan" data-a="ke" data-id="jadwal">← Semua jadwal</button>
      <section class="kartu"><h1>${h(s.judul)}</h1><p><strong>${tglPanjang(s.tanggal)}</strong></p>${rincianSesi(s)}
        ${s.alamat ? `<p class="redup">${h(s.alamat)}</p>` : ''}${s.pic ? `<p>🙋 PIC: ${h(s.pic)}</p>` : ''}${s.catatan ? `<p>📝 ${h(s.catatan)}</p>` : ''}
        ${amanUrl(s.maps) ? `<div class="aksi"><a class="btn polos kecil" href="${amanUrl(s.maps)}" target="_blank" rel="noopener">Buka petunjuk arah</a></div>` : ''}</section>
      ${!o ? `<form class="kartu" data-f="nomor"><h2>Nomor HP kamu</h2><p class="redup">Kalau sudah pernah ikut, namamu langsung muncul.</p>
          <label>Nomor WhatsApp<input name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx" autocomplete="tel" value="${h(S.wa)}"></label><button class="btn utama penuh">Lanjut</button></form>`
        : `<form class="kartu" data-f="daftar">
          <div class="baris"><div>${o.nama ? `<h2>Halo, ${h(o.nama)}! 👋</h2>` : '<h2>Kenalan dulu yuk</h2>'}<small>${h(o.wa)}</small></div><button type="button" class="tautan" data-a="gantiNomor">Ganti nomor</button></div>
          ${o.nama ? '' : `<p class="redup">Nomor ini baru. Isi sekali saja, kamu langsung tercatat sebagai member.</p>
            <label>Nama panggilan<input name="nama" required maxlength="40" autocomplete="nickname"></label><label>Level main<select name="level">${opsi(LEVEL_PILIHAN, 'Beginner')}</select></label>`}
          ${penuh ? `<div class="info">Slot sudah penuh. Masuk waiting list gratis. Transfer hanya setelah admin memberi kabar ada slot.</div>
            <button class="btn utama penuh">Masuk waiting list</button>`
            : `<div class="langkah"><b>1</b>Transfer biaya main</div><div class="total baris"><span>Biaya (HTM)</span><span class="harga">${rp(s.htm)}</span></div>
            ${kotakRekening(a)}<div class="langkah"><b>2</b>Pilih foto bukti transfer</div>${kotakUnggah()}
            <div class="langkah"><b>3</b>Setujui dan kirim</div><label class="cek"><input type="checkbox" required><span>Aku setuju dengan kebijakan: ${h(a.KEBIJAKAN)}</span></label>
            <button class="btn utama penuh">Kirim bukti &amp; ambil slot</button>`}</form>`}`;
  },

  tiket() {
    return `<div class="judul"><h1>Tiketku</h1></div>
      <form class="kartu" data-f="cekTiket"><label>Nomor WhatsApp<input name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx" autocomplete="tel" value="${h(S.wa)}"></label><button class="btn ${S.tiket ? 'polos' : 'utama'} penuh">Cek tiket</button></form>
      ${S.tiket ? S.tiket.map(kartuTiket).join('') || kosong('Belum ada tiket untuk nomor ini.') : S.wa ? memuat() : ''}`;
  },

  rotasi: () => halRotasi(),
  admin: () => halAdmin(),
};

const denganNilai = (d, v) => (!v || d.includes(v) ? d : [v, ...d]);
const kotakRekening = (a) => `<div class="rek"><div><small>Transfer ke ${h(a.BANK_NAMA)}</small><br><strong>${h(a.BANK_REKENING)}</strong><br><small>a.n. ${h(a.BANK_ATAS_NAMA)}</small></div><button type="button" class="btn polos kecil" data-a="salin" data-id="${h((a.BANK_REKENING || '').replace(/\D/g, ''))}">Salin nomor</button></div>`;
const kotakUnggah = () => `<label class="unggah"><input type="file" accept="image/*" data-c="bukti"><span class="pratinjau">${S.bukti ? `<img src="${S.bukti}" alt="Bukti transfer">Ketuk untuk ganti` : '📎 Pilih foto / screenshot bukti transfer'}</span></label>`;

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
  gantiNomor() { S.orang = null; gambar(); $('input[name=wa]')?.focus(); },
  pilih(b) { S.pilih = b.dataset.id; S.bukti = ''; S.orang = null; S.hal = 'daftar'; gambar(); window.scrollTo(0, 0); },
  async salin(b) {
    try { await navigator.clipboard.writeText(b.dataset.id); toast('Nomor rekening disalin.'); } catch { toast('Tekan lama nomor rekening untuk menyalin.'); }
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
  async daftar(f) {
    const s = S.publik.jadwal.find((x) => x.id === S.pilih);
    const waitingList = s.terisi >= s.kuota;
    if (!waitingList && !S.bukti) throw new Error('Pilih foto bukti transfer dulu ya.');
    try {
      await api('daftar', { sesiId: s.id, wa: S.orang.wa, nama: f.nama, level: f.level, bukti: waitingList ? '' : S.bukti, waitingList });
    } catch (e) {
      if (e.kode === 'PENUH') { await muatPublik(); gambar(); }
      throw e;
    }
    S.bukti = '';
    await ke('tiket');
    toast(waitingList ? 'Kamu masuk waiting list.' : 'Pendaftaran masuk! Tunggu admin mengecek transfermu.');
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
    $('.pratinjau', el.parentElement).innerHTML = `<img src="${S.bukti}" alt="Bukti transfer">Ketuk untuk ganti`;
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
