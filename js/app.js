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

// S = seluruh keadaan app di satu tempat.
const S = { hal: 'jadwal', publik: null, pilih: null, orang: null, baru: null, langkah: 'nomor', hasil: null, wa: simpanan.get('wa', ''), tiket: null, bukti: '', teman: [] };
let prosesFoto = Promise.resolve(); // dibereskan dulu sebelum form dikirim

const WARNA = { 'Lunas': 'hijau', 'Menunggu Verifikasi': 'kuning', 'Menunggu Pembayaran': 'kuning', 'Waiting List': 'ungu', 'Ditolak': 'merah', 'Batal': 'merah' };
const lencana = (s) => `<span class="lencana ${WARNA[s] || ''}">${h(s)}</span>`;
const kosong = (t) => `<div class="kartu kosong">${t}</div>`;
const opsi = (daftar, nilai) => daftar.map((d) => {
  const [v, t] = Array.isArray(d) ? d : [d, d];
  return `<option value="${h(v)}" ${String(v) === String(nilai ?? '') ? 'selected' : ''}>${h(t)}</option>`;
}).join('');

// ---------- Komunikasi ----------
/** Membangunkan server (paling sering 4 menit sekali), misalnya saat form PIN admin tampil. */
let panasPada = 0;
function panaskanServer() { if (!API_URL || Date.now() - panasPada < 240000) return; panasPada = Date.now(); api('ping').catch(() => {}); }

async function api(aksi, data = {}, token = '', opsi = {}) {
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
  return opsi.penuh ? r : r.data;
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
  d.classList.remove('dialog-panduan'); // ukuran khusus panduan tidak terbawa ke dialog lain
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
// Ikon garis untuk menu bawah (tanpa file gambar).
const IKON = {
  jadwal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2"/>',
  tiket: '<path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h14a1.5 1.5 0 0 1 1.5 1.5V10a2 2 0 0 0 0 4v2.5A1.5 1.5 0 0 1 19 18H5a1.5 1.5 0 0 1-1.5-1.5V14a2 2 0 0 0 0-4z"/><path d="M14.5 6.5v11" stroke-dasharray="1.6 1.8"/>',
  profil: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3.2"/><path d="M6.2 18.4a6.6 6.6 0 0 1 11.6 0"/>',
};
const MENU = [['jadwal', 'Jadwal'], ['tiket', 'Tiketku'], ['profil', 'Profil']];

/** Judul dan subjudul di header teal, berbeda per halaman seperti mockup. */
function kopHalaman() {
  const merek = 'PB Bubble Land';
  if (S.hal === 'rotasi') {
    if (tokenAdmin) return [merek, '🙋 Antrean &amp; Rotasi Lapangan (PIC)'];
    const main = R.data?.lapangan?.some((c) => c.mulai);
    return ['Live Antrean PB Bubble Land', main ? '<i class="titik-live" aria-hidden="true"></i> Sedang Main Sekarang' : 'Siapa main sekarang &amp; berikutnya'];
  }
  return [merek, {
    daftar: S.langkah === 'nomor' ? '💬 Pendaftaran Mabar' : '💬 Pembayaran &amp; Upload Bukti', berhasil: '💬 Pendaftaran Mabar',
    tiket: '🎟️ Tiketku', profil: '👤 Profil Member', admin: '🔐 Admin / PIC',
  }[S.hal] || 'Your Happy Bubble, No Trouble'];
}

function gambar() {
  const admin = S.hal === 'admin';
  document.body.classList.toggle('admin', admin || (S.hal === 'rotasi' && !!tokenAdmin));
  const [judul, sub] = kopHalaman();
  $('#judulAtas').innerHTML = `<strong class="merek">${judul}</strong><small>${sub}</small>`;
  $('#kembali').hidden = !['daftar', 'berhasil', 'rotasi'].includes(S.hal);
  $('#nav').hidden = admin;
  $('#nav').innerHTML = MENU.map(([id, nama]) =>
    `<button data-a="ke" data-id="${id}" ${S.hal === id || (S.hal === 'daftar' && id === 'jadwal') ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${IKON[id]}</svg>${nama}</button>`).join('');
  $('#layar').innerHTML = (HAL[S.hal] || HAL.jadwal)();
}

async function ke(hal) {
  if (hal === 'rotasi' && S.hal !== 'rotasi') S.dari = ['tiket', 'profil', 'admin'].includes(S.hal) ? S.hal : 'jadwal';
  S.hal = hal;
  gambar();
  window.scrollTo(0, 0);
  try {
    if (hal === 'jadwal') await muatPublik();
    if (hal === 'tiket') await muatTiket();
    if (hal === 'rotasi') await muatRotasi();
    if (hal === 'profil') await muatProfil();
  } catch (e) { toast(e.message); }
  // Jangan menggambar ulang formulir yang mungkin sedang diisi (Edit Profil / Ganti PIN).
  if (S.hal === hal && !(hal === 'profil' && ['edit', 'pin'].includes(P.atur))) gambar();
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
const pilihLevel = (nilai) => `<fieldset class="level"><legend>Level main kamu</legend><p class="redup petunjuk-level">Nggak usah bingung Kak, pilih yang paling mendekati aja.</p>
  ${LEVEL_INFO.map(([v, judul, ikon, ket]) => `<label class="opsi-level"><input type="radio" name="level" value="${v}" required ${v === nilai ? 'checked' : ''}>
    <span class="ikon" aria-hidden="true">${ikon}</span><span><strong>${judul}</strong><small>${ket}</small></span></label>`).join('')}
  </fieldset>`;
const NAMA_LANGKAH = { jadwal: 'Pilih Jadwal', nomor: 'Nomor WhatsApp', bayar: 'Pembayaran', kirim: 'Cek & Kirim' };

function kartuTanggal(s) {
  const d = tglObj(s.tanggal);
  return `<div class="tgl"><span>${d.toLocaleDateString('id-ID', { weekday: 'long' })}</span><span class="angka">${d.getDate()}</span><span>${d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}</span></div>`;
}
function rincianSesi(s) {
  return `<p>⏰ ${jam(s)}</p><p>📍 ${h(s.lokasi)}</p>`;
}
/** Kartu jadwal gaya mockup: hari & jam tebal, lokasi, lalu pil HTM + sisa slot. */
function isiJadwal(s) {
  const sisa = Math.max(0, sisaSlot(s)), hari = tglObj(s.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' });
  return `<p class="jk-kop">🏸 <strong>${h(hari.toUpperCase())} • ${jam(s)}</strong></p>
    <p class="jk-judul">${h(s.judul)}</p><p class="jk-lokasi">📍 @ ${h(s.lokasi)}</p>
    <span class="pil-htm">HTM: ${rp(s.htm)} ${sisa > 0 ? `(Sisa ${sisa} Slot)` : '· Penuh'}</span>`;
}
/**
 * Panduan bergambar (data di js/panduan.js), dibuka dari pesan ala WhatsApp dari admin.
 * jenis 'member' tampil di atas daftar jadwal, jenis 'admin' di Panel Admin.
 */
const pesanTutorial = ({ jenis = 'member', aksi = 'tutorial', teks = 'Baru pertama kali? Ketuk buat lihat panduan singkat ya Kak!', label = 'cara pakai app' } = {}) => {
  const d = PANDUAN[jenis], n = d.langkah.length;
  return `<button type="button" class="pesan-tutorial" data-a="${aksi}" aria-label="Buka panduan bergambar ${label}, ${n} langkah">
    <img class="pt-avatar" src="icons/icon-192.png" alt="">
    <span class="pt-gelembung">
      <span class="pt-kop"><b>Admin PB Bubble Land</b><small>Baru saja</small></span>
      <span class="pt-isi">
        <span class="pt-sampul"><img src="${d.sampul}" alt=""><em>${n} langkah</em></span>
        <span class="pt-teks">${teks}
          <span class="pt-bawah"><small>🖼️ Panduan bergambar • geser ke samping</small></span></span>
      </span>
    </span></button>`;
};
function bukaPanduan(jenis) {
  const d = PANDUAN[jenis], n = d.langkah.length;
  bukaDialog(`<div class="panduan"><h2>${h(d.judul)}</h2>
    <div class="pd-kop"><span class="pd-bab">${h(d.langkah[0].bab)}</span><span class="pd-hitung" aria-live="polite">1 / ${n}</span></div>
    <div class="pd-maju" aria-hidden="true"><i style="width:${100 / n}%"></i></div>
    <div class="pd-geser" tabindex="0" aria-label="Panduan bergambar, geser ke samping untuk langkah berikutnya">
      ${d.langkah.map((x, i) => `<figure class="pd-slide" aria-label="Langkah ${i + 1} dari ${n}"><img data-src="${h(x.g)}" alt="" width="600" height="1333" decoding="async"><figcaption>${h(x.cc)}</figcaption></figure>`).join('')}
    </div>
    <div class="pd-tombol"><button type="button" class="btn garis" data-a="pdGeser" data-v="-1" disabled>‹ Kembali</button><button type="button" class="btn utama" data-a="pdGeser" data-v="1">Lanjut ›</button></div>
    <p class="pd-petunjuk">Geser gambar ke kiri, atau ketuk Lanjut.</p></div>`);
  $('#dialog').classList.add('dialog-panduan');
  $('#dialog').addEventListener('close', () => $('#dialog').classList.remove('dialog-panduan'), { once: true });
  const geser = $('#dialog .pd-geser');
  geser.dataset.jenis = jenis;
  geser.addEventListener('scroll', tandaiPanduan, { passive: true });
  geser.focus({ preventScroll: true });
  muatGambarPanduan(0);
}
/**
 * Gambar dimuat sendiri untuk langkah yang tampil, satu sebelum dan dua sesudahnya.
 * loading="lazy" bawaan browser tidak selalu jalan di galeri yang digeser ke samping (terutama iPhone), jadi tidak dipakai.
 * Kalau gagal (sinyal putus), dicoba sekali lagi.
 */
function muatGambarPanduan(i) {
  const gambarnya = [...document.querySelectorAll('#dialog .pd-slide img')];
  gambarnya.slice(Math.max(0, i - 1), i + 3).forEach((img) => {
    if (img.getAttribute('src')) return;
    img.addEventListener('error', () => setTimeout(() => { if (img.isConnected) img.src = img.dataset.src + '&ulang=1'; }, 1500), { once: true });
    img.src = img.dataset.src;
  });
}
/** Langkah yang sedang tampil: nomor, bab, garis kemajuan, dan tombol. */
function tandaiPanduan() {
  const g = $('#dialog .pd-geser');
  if (!g || !g.clientWidth) return; // dialog sudah tertutup
  const d = PANDUAN[g.dataset.jenis], n = d.langkah.length, i = Math.min(n - 1, Math.max(0, Math.round(g.scrollLeft / g.clientWidth)));
  $('#dialog .pd-hitung').textContent = `${i + 1} / ${n}`;
  $('#dialog .pd-bab').textContent = d.langkah[i].bab;
  $('#dialog .pd-maju i').style.width = `${((i + 1) / n) * 100}%`;
  const [mundur, maju] = $('#dialog .pd-tombol').children;
  mundur.disabled = i === 0;
  maju.textContent = i === n - 1 ? 'Selesai ✓' : 'Lanjut ›';
  maju.dataset.v = i === n - 1 ? 'selesai' : '1';
  muatGambarPanduan(i);
}
const judulLangkah = (n, nama) => `<h1 class="judul-langkah">Langkah ${n}: ${nama}</h1>`;

const HAL = {
  jadwal() {
    const j = S.publik?.jadwal.filter((s) => s.status === 'Buka');
    return `${pesanTutorial()}${judulLangkah(1, 'Pilih Jadwal')}<p class="sub-langkah">Ketuk jadwal yang mau diikuti. Daftar cukup pakai nomor WhatsApp.</p>` + (!API_URL ? kosong('App belum tersambung ke backend. Ikuti langkah di README.md.')
      : !j ? memuat()
      : !j.length ? kosong('Belum ada jadwal yang dibuka. Pantau terus ya!')
      : j.map((s) => `<button class="jadwal-kartu" data-a="pilih" data-id="${h(s.id)}">${isiJadwal(s)}<span class="ajak">${sisaSlot(s) > 0 ? 'Daftar →' : 'Masuk waiting list →'}</span></button>`).join(''))
      + `<button class="btn penuh besar susun" data-a="ke" data-id="rotasi">Cek Giliran Main<small>Siapa yang main sekarang dan berikutnya</small></button>
      `;
  },

  /** Pendaftaran berurutan, satu fokus per layar: Nomor WA, Bayar, lalu Kirim. Langkah 1 (pilih jadwal) ada di halaman Jadwal. */
  daftar() {
    const s = S.publik?.jadwal.find((x) => x.id === S.pilih);
    if (!s) return kosong('Jadwal ini sudah tidak tersedia.');
    const penuh = penuhJadwal(s), a = S.publik.pengaturan, o = S.orang;
    const nama = o?.nama || S.baru?.nama;
    const urutan = penuh ? ['jadwal', 'nomor', 'kirim'] : ['jadwal', 'nomor', 'bayar', 'kirim'];
    const kini = Math.max(1, urutan.indexOf(S.langkah));
    const kepala = judulLangkah(kini + 1, NAMA_LANGKAH[urutan[kini]]) + `<ol class="jejak" aria-label="Langkah ${kini + 1} dari ${urutan.length}">${urutan.map((k, i) =>
      `<li class="${i < kini ? 'beres' : ''}" ${i === kini ? 'aria-current="step"' : ''}><span>${NAMA_LANGKAH[k]}</span></li>`).join('')}</ol>`;
    const ringkas = (baris) => `<div class="daftar ringkas">${baris.filter(Boolean).map(([k, v]) => `<div class="baris"><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>`;
    const lanjut = penuh ? 'Lanjut →' : 'Lanjut ke Pembayaran →';
    // Waiting list belum bayar apa-apa, jadi aturan refund belum berlaku: yang tampil penjelasan waiting list.
    const catatanRefund = penuh ? '<p class="catatan-peringatan">ℹ️ Jadwal ini sudah penuh. Kamu masuk waiting list dulu, belum perlu transfer.</p>' : `<p class="catatan-peringatan">⚠️ ${h(a.KEBIJAKAN)}</p>`;
    const setujuWaiting = 'Aku paham: waiting list belum dapat slot. Admin akan mengabari lewat WhatsApp kalau ada slot, baru aku transfer.';

    if (urutan[kini] === 'nomor') {
      return `${kepala}
        <section class="jadwal-kartu terpilih">${isiJadwal(s)}
          ${s.alamat ? `<p class="redup">${h(s.alamat)}</p>` : ''}${s.pic ? `<p class="redup">🙋 PIC: ${h(s.pic)}</p>` : ''}${s.catatan ? `<p class="redup">📝 ${h(s.catatan)}</p>` : ''}
          ${amanUrl(s.maps) ? `<a class="tautan" href="${amanUrl(s.maps)}" target="_blank" rel="noopener">Buka petunjuk arah</a>` : ''}</section>
        <form data-f="nomor" class="blok"><label for="waDaftar">Masukkan No. WhatsApp:</label>
          <div class="gabung"><input id="waDaftar" name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx" autocomplete="tel" value="${h(o?.wa || S.wa)}"><button class="btn utama">Cek Nomor</button></div>
          ${o ? '' : '<p class="redup">Kalau sudah pernah ikut, namamu langsung muncul.</p>'}</form>
        ${!o ? ''
        : o.nama ? `<section class="sapa"><p class="alert hijau"><span class="bulat" aria-hidden="true">✓</span><span>Halo Kak ${h(o.nama)}! Data kamu terdaftar sebagai Member.</span></p>
            ${catatanRefund}<button class="btn utama penuh besar" data-a="langkah" data-id="${urutan[2]}">${lanjut}</button></section>`
        : `<p class="alert biru"><span aria-hidden="true">👋</span><span>Nomor ini belum terdaftar. Kenalan dulu yuk, nanti kamu otomatis jadi member.</span></p>
          <form class="kartu" data-f="kenalan"><h2 class="kecil">Data diri</h2><p class="redup">Isi sekali saja.</p>
            <label>Nama Panggilan:<input name="nama" required maxlength="40" autocomplete="nickname" value="${h(S.baru?.nama || '')}"></label>
            ${pilihLevel(S.baru?.level)}
            ${catatanRefund}<button class="btn utama penuh besar">${lanjut}</button></form>`}`;
    }

    const orang = 1 + S.teman.length, total = s.htm * orang;
    if (urutan[kini] === 'bayar') {
      return `${kepala}
        ${kotakTahan()}
        <section class="kartu bayar"><p>Halo Kak ${h(nama)}!</p><p>Silakan transfer <strong>${rp(total)}</strong>${orang > 1 ? ` <small>(${orang} orang × ${rp(s.htm)})</small>` : ''} ke:</p>${kotakRekening(rekeningSesi(s))}</section>
        ${kartuTeman(s)}
        <section class="kartu"><h2 class="kecil">📷 Lampirkan Bukti Transfer</h2><p class="redup">(Foto / Screenshot)</p>${kotakUnggah()}</section>
        <button class="btn utama penuh besar" data-a="keKirim">Lanjut →</button>`;
    }

    return `${kepala}
      ${penuh ? '' : kotakTahan()}
      <form class="kartu" data-f="daftar"><h2>${penuh ? 'Masuk waiting list' : 'Cek lagi sebelum kirim'}</h2>
        ${ringkas([['Nama', h(nama) + (S.teman.length && !penuh ? `<br><small>+ ${S.teman.map((x) => `Kak ${h(x.nama)}`).join(', ')}</small>` : '')], ['Jadwal', `${h(s.judul)}<br>${tglPanjang(s.tanggal)}`], ['Jam', jam(s)],
          !penuh && [orang > 1 ? `HTM (${orang} orang)` : 'HTM', rp(total)]])}
        ${penuh ? '<div class="info">Slot sudah penuh. Masuk waiting list gratis, transfer hanya setelah admin mengabari ada slot.</div>'
          : `<div class="file-bukti"><img src="${S.bukti}" alt="Bukti transfer yang akan dikirim"><span><strong>${h(S.buktiNama || 'Bukti transfer')}</strong><small class="ok">✅ Berhasil diunggah</small></span></div>`}
        <label class="cek"><input type="checkbox" required><span>${penuh ? setujuWaiting : h(a.KEBIJAKAN)}</span></label>
        <button class="btn utama penuh besar">${penuh ? 'Setuju, Masuk Waiting List' : 'Setuju, Kirim &amp; Ambil Slot ✅'}</button>
        ${penuh ? '' : '<p class="catatan-kirim">Slot langsung aman begitu bukti transfer terkirim. Pastikan buktinya benar ya, admin bisa membatalkan kalau tidak sesuai.</p>'}</form>`;
  },

  berhasil() {
    const t = S.hasil;
    if (!t) return HAL.jadwal();
    const s = t.sesi;
    return `<section class="kartu selesai"><div class="centang" aria-hidden="true">✓</div>
      <h1>${t.waitingList ? 'Kamu masuk waiting list' : 'Slot kamu sudah diamankan!'}</h1>
      <p>${t.waitingList ? 'Belum perlu transfer. Admin akan mengabari lewat WhatsApp kalau ada slot.'
        : 'Bukti transfer sudah diterima dan status kamu sudah <strong>Lunas</strong>. Tiketmu bisa dicek kapan saja di Tiketku.'}</p>
      <div class="daftar ringkas"><div class="baris"><span>Nomor tiket</span><strong>${h(t.id)}</strong></div>
        ${s ? `<div class="baris"><span>Jadwal</span><strong>${h(s.judul)}<br>${tglPanjang(s.tanggal)}</strong></div>` : ''}
        <div class="baris"><span>Status</span>${lencana(t.status)}</div></div>
      ${t.teman?.length ? `<div class="info teman-ikut">👭 Teman ikut terdaftar: ${t.teman.map((x) => `<strong>Kak ${h(x.nama)}</strong> (${h(x.id)})`).join(', ')}. Mereka bisa cek tiket dan check-in pakai nomor WA masing-masing.</div>` : ''}
      ${ajakProfil(t)}
      <button class="btn utama penuh besar" data-a="ke" data-id="rotasi">Lihat Giliran Main</button>
      <button class="btn polos penuh besar" data-a="ke" data-id="tiket">Lihat Tiketku</button></section>`;
  },

  tiket() {
    return `<h1 class="judul-langkah">Tiketku</h1>
      <form data-f="cekTiket" class="blok"><label for="waTiket">Masukkan No. WhatsApp:</label><div class="gabung"><input id="waTiket" name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx" autocomplete="tel" value="${h(S.wa)}"><button class="btn utama">Cek Tiket</button></div></form>
      ${S.tiket ? S.tiket.map(kartuTiket).join('') || kosong('Belum ada tiket untuk nomor ini.') : S.wa ? memuat() : ''}
      <button class="btn penuh besar susun" data-a="ke" data-id="rotasi">Cek Giliran Main<small>Siapa yang main sekarang dan berikutnya</small></button>`;
  },

  rotasi: () => halRotasi(),
  admin: () => halAdmin(),
};

/** Ajakan ke Profil sesudah daftar. Tidak wajib, pendaftaran sudah selesai. */
function ajakProfil(t) {
  const m = t.member || {}, nama = h(t.nama);
  const [judul, isi, tombol] = m.baru ? [`Selamat, Kak ${nama} sekarang resmi member! 🎉`, 'Yuk buat PIN dan lengkapi profilmu, cuma sekitar 2 menit.', 'Buat PIN &amp; Lengkapi Profil']
    : !m.adaPin ? ['Atur PIN profilmu yuk 🔐', 'Dengan PIN kamu bisa buka profil, lihat riwayat mabar, dan melengkapi data member.', 'Atur PIN Sekarang']
      : ['Profil member kamu', 'Cek riwayat mabar dan pastikan data profilmu sudah lengkap.', 'Lihat Profil'];
  return `<div class="ajak-profil"><img src="icons/avatar-member.jpg" alt="" width="64" height="64"><div><strong>${judul}</strong><p>${isi}</p></div>
    <button class="btn garis penuh" data-a="keProfil">${tombol} →</button></div>`;
}

const denganNilai = (d, v) => (!v || d.includes(v) ? d : [v, ...d]);
/** Rekening tujuan transfer: mengikuti jadwal (bisa beda tiap jadwal), cadangannya rekening utama di Pengaturan. */
const rekeningSesi = (s) => s?.rekening || { bank: S.publik?.pengaturan.BANK_NAMA, nomor: S.publik?.pengaturan.BANK_REKENING, an: S.publik?.pengaturan.BANK_ATAS_NAMA };
const kotakRekening = (r) => `<div class="rek"><p class="rek-no">🏦 <strong>${h(r.bank)}: ${h(r.nomor)}</strong></p><p>a.n. ${h(r.an)}</p>
  <button type="button" class="btn garis penuh" data-a="salin" data-id="${h((r.nomor || '').replace(/\D/g, ''))}">Salin No. Rekening <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></svg></button></div>`;
const isiUnggah = () => (S.bukti ? `<span class="file-bukti"><img src="${S.bukti}" alt="Bukti transfer"><span><strong>${h(S.buktiNama || 'Bukti transfer')}</strong><small class="ok">✅ Berhasil diunggah</small><small>Ketuk untuk ganti foto</small></span></span>`
  : '<span class="kosong-unggah"><span class="ikon" aria-hidden="true">📷</span><strong>Upload Bukti Transfer</strong><small>Ambil foto atau pilih dari galeri</small></span>');
const kotakUnggah = () => `<label class="unggah ${S.bukti ? 'terisi' : ''}"><input type="file" accept="image/*" data-c="bukti"><span class="pratinjau">${isiUnggah()}</span></label>`;
/** Check-in sendiri dibuka 30 menit sebelum mabar mulai sampai mabar selesai (waktu Jakarta). Server tetap memeriksa ulang. */
const waktuSesi = (s, jam) => new Date(`${String(s.tanggal).slice(0, 10)}T${String(jam).padStart(5, '0')}:00+07:00`).getTime();
const bukaCheckin = (s) => waktuSesi(s, s.mulai) - 30 * 60000;
const bisaCheckin = (s) => !!s && Date.now() >= bukaCheckin(s) && Date.now() <= waktuSesi(s, s.selesai);
const jamBuka = (s) => new Date(bukaCheckin(s)).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const hariIni = (s) => !!s && String(s.tanggal).slice(0, 10) === new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
/** Tombol check-in di tiket Lunas yang belum hadir. Di hari mabar sebelum dibuka, cukup keterangan jamnya. */
function tombolCheckin(t) {
  const s = t.sesi;
  if (t.status !== 'Lunas' || t.hadir || t.pulang || !s) return '';
  if (bisaCheckin(s)) return `<button class="btn hijau penuh besar" data-a="checkin" data-id="${h(t.id)}" data-sesi="${h(s.id)}">📍 Aku Sudah Sampai, Check-in</button>`;
  return hariIni(s) && Date.now() < bukaCheckin(s) ? `<p class="redup">📍 Check-in sendiri dibuka jam ${jamBuka(s)}, 30 menit sebelum mabar mulai.</p>` : '';
}
async function checkinSendiri(b, data) {
  await kerjakan(b, async () => {
    const r = await api('checkinSendiri', data);
    ingatNomor(data.wa);
    if (r.nama.length === 1) simpanan.set('nama', r.nama[0]); // supaya banner "Status Kak ..." di Cek Giliran Main langsung tampil
    tutupDialog();
    toast(`Check-in berhasil! Kak ${r.nama.join(', ')} sudah masuk Antrean Tunggu 🎉`);
    if (S.hal === 'rotasi') await muatRotasi(true); else await muatTiket();
    gambar();
  });
}

/** Daftar bareng teman (maksimal 4): satu kali transfer untuk semua, tiap teman tetap punya tiket dan nomor sendiri. */
const MAKS_AJAK = 4;
const maksTeman = (s) => punyaTahan(s) ? Math.min(MAKS_AJAK, S.tahan.maks) : Math.max(0, Math.min(MAKS_AJAK, sisaSlot(s) - 1));

// ----- Tahan slot 15 menit sejak masuk langkah Bayar (termasuk slot teman), supaya tidak rebutan slot saat transfer. -----
const sisaSlot = (s) => s.kuota - s.terisi - (s.ditahan || 0);
const punyaTahan = (s) => !!(S.tahan && s && S.tahan.sesiId === s.id && S.tahan.wa === S.orang?.wa);
const penuhJadwal = (s) => !punyaTahan(s) && sisaSlot(s) <= 0;
async function tahanSlot(s, jumlah) {
  try {
    const r = await api('tahanSlot', { sesiId: s.id, wa: S.orang.wa, jumlah });
    S.tahan = { sesiId: s.id, wa: S.orang.wa, n: r.n, maks: r.maks, sampai: Date.now() + r.sisaMs };
    return r;
  } catch (e) {
    if (e.kode === 'PENUH') { S.tahan = null; S.teman = []; await muatPublik(); S.langkah = 'nomor'; gambar(); }
    throw e;
  }
}
function lepasTahan() {
  if (!S.tahan) return;
  const t = S.tahan; S.tahan = null;
  api('lepasSlot', { sesiId: t.sesiId, wa: t.wa }).catch(() => {});
}
const sisaWaktu = (ms) => { const d = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`; };
const isiTahan = () => S.tahan.sampai > Date.now()
  ? `<span aria-hidden="true">⏳</span><span>Slot kamu ditahan <b>${sisaWaktu(S.tahan.sampai - Date.now())}</b> lagi. Kirim bukti transfer sebelum waktunya habis ya.</span>`
  : '<span aria-hidden="true">⌛</span><span>Waktu tahan slot sudah habis, slotmu bisa diambil orang lain. <button type="button" class="btn utama kecil" data-a="tahanLagi">Tahan lagi</button></span>';
const kotakTahan = () => S.tahan ? `<p class="tahan-slot ${S.tahan.sampai > Date.now() ? '' : 'habis'}" role="status">${isiTahan()}</p>` : '';
setInterval(() => {
  const el = document.querySelector('.tahan-slot');
  if (!el || !S.tahan) return;
  const habis = S.tahan.sampai <= Date.now();
  if (habis !== el.classList.contains('habis')) { el.classList.toggle('habis', habis); el.innerHTML = isiTahan(); }
  else if (!habis) el.querySelector('b').textContent = sisaWaktu(S.tahan.sampai - Date.now());
}, 1000);
function kartuTeman(s) {
  const maks = maksTeman(s);
  if (!maks && !S.teman.length) return '';
  return `<section class="kartu ajak-teman"><h2 class="kecil">👭 Datang bareng teman?</h2><p class="redup">Daftarkan sekalian, cukup transfer sekali. Teman tetap dapat tiket sendiri.</p>
    ${S.teman.map((x, i) => `<div class="baris teman"><span><strong>Kak ${h(x.nama)}</strong><small>${h(x.wa)}${x.baru ? ' · member baru' : ''}</small></span><button type="button" class="btn polos kecil" data-a="hapusTeman" data-v="${i}">Hapus</button></div>`).join('')}
    ${S.teman.length < maks ? '<button type="button" class="btn garis penuh" data-a="ajakTeman">+ Ajak teman</button>' : `<p class="redup">${S.teman.length >= MAKS_AJAK ? `Maksimal ${MAKS_AJAK} teman sekali daftar.` : 'Sisa slot sudah pas untuk rombonganmu.'}</p>`}</section>`;
}
function kartuTiket(t) {
  const s = t.sesi;
  const pesan = { 'Menunggu Verifikasi': 'Bukti sudah diterima. Admin akan mengecek transfermu.', 'Waiting List': 'Belum perlu transfer. Tunggu kabar dari admin ya.',
    'Menunggu Pembayaran': 'Ada slot untukmu! Transfer lalu kirim buktinya sekarang.' }[t.status];
  return `<article class="kartu tiket">${s ? kartuTanggal(s) : ''}<div class="isi"><div class="baris"><strong>${h(t.id)}</strong>${lencana(t.status)}</div>
    <h3>${h(t.nama)}</h3>${s ? `<p>${h(s.judul)}</p>${rincianSesi(s)}` : ''}<p>${rp(t.nominal)}${t.hadir ? ' · 🟢 Hadir' : ''}</p>
    ${pesan ? `<p class="redup">${pesan}</p>` : ''}${t.status === 'Ditolak' ? `<div class="info merah">Alasan: ${h(t.catatan)}</div>` : ''}
    ${['Ditolak', 'Menunggu Pembayaran'].includes(t.status) ? `<button class="btn utama penuh" data-a="kirimUlang" data-id="${h(t.id)}">Kirim bukti transfer</button>` : ''}${tombolCheckin(t)}</div></article>`;
}

// ---------- Aksi ----------
const KLIK = {
  ke: (b) => ke(b.dataset.id),
  tutup: tutupDialog,
  tutorial: () => bukaPanduan('member'),
  checkin: (b) => checkinSendiri(b, { wa: S.wa, sesiId: b.dataset.sesi, tiketId: b.dataset.id }),
  pdGeser(b) {
    if (b.dataset.v === 'selesai') return tutupDialog();
    const g = $('#dialog .pd-geser'), n = PANDUAN[g.dataset.jenis].langkah.length;
    const ke = Math.min(n - 1, Math.max(0, Math.round(g.scrollLeft / g.clientWidth) + Number(b.dataset.v))), kiri = ke * g.clientWidth;
    g.scrollTo({ left: kiri, behavior: 'smooth' });
    // Cadangan untuk HP yang tidak menjalankan geser halus: langsung pindah.
    setTimeout(() => { if (g.isConnected && Math.abs(g.scrollLeft - kiri) > 4) { g.scrollLeft = kiri; tandaiPanduan(); } }, 450);
  },
  ajakTeman() {
    S.cekTeman = null;
    bukaDialog(`<h2>👭 Ajak teman</h2><form data-f="cekTeman"><label for="waTeman">No. WhatsApp teman:</label>
      <div class="gabung"><input id="waTeman" name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx" autocomplete="off"><button class="btn utama">Cek Nomor</button></div></form><div id="hasilTeman"></div>`);
    $('#waTeman').focus();
  },
  async tambahTeman(b) {
    await kerjakan(b, () => tahanSlot(S.publik.jadwal.find((x) => x.id === S.pilih), 2 + S.teman.length));
    S.teman.push({ wa: S.cekTeman.wa, nama: S.cekTeman.nama }); tutupDialog(); gambar(); toast(`Kak ${S.cekTeman.nama} ikut didaftarkan 👭`);
  },
  hapusTeman(b) {
    S.teman.splice(Number(b.dataset.v), 1); gambar();
    tahanSlot(S.publik.jadwal.find((x) => x.id === S.pilih), 1 + S.teman.length).catch(() => {}); // slot teman yang batal langsung dilepas
  },
  gantiNomor() { lepasTahan(); S.orang = null; S.baru = null; S.langkah = 'nomor'; gambar(); $('input[name=wa]')?.focus(); },
  pilih(b) { if (S.tahan && S.tahan.sesiId !== b.dataset.id) lepasTahan(); S.pilih = b.dataset.id; S.bukti = ''; S.teman = []; S.orang = null; S.baru = null; S.langkah = 'nomor'; S.hal = 'daftar'; gambar(); window.scrollTo(0, 0); },
  async langkah(b) {
    const s = S.publik?.jadwal.find((x) => x.id === S.pilih);
    if (b.dataset.id === 'bayar' && s && !(punyaTahan(s) && S.tahan.sampai > Date.now())) {
      await kerjakan(b.tagName ? b : null, () => tahanSlot(s, 1 + S.teman.length));
      if (!punyaTahan(s)) return;
    }
    S.langkah = b.dataset.id; gambar(); window.scrollTo(0, 0);
  },
  async tahanLagi(b) {
    const s = S.publik.jadwal.find((x) => x.id === S.pilih);
    S.tahan = null;
    await kerjakan(b, () => tahanSlot(s, 1 + S.teman.length));
    if (S.tahan) { gambar(); toast('Slot kamu ditahan lagi 15 menit ✓'); }
  },
  /** Tombol kembali di header: mundur satu langkah pendaftaran, atau ke halaman sebelumnya. */
  kembali() {
    if (S.hal === 'daftar') {
      const s = S.publik?.jadwal.find((x) => x.id === S.pilih), urutan = s && penuhJadwal(s) ? ['nomor', 'kirim'] : ['nomor', 'bayar', 'kirim'];
      const i = urutan.indexOf(S.langkah);
      return i > 0 ? KLIK.langkah({ dataset: { id: urutan[i - 1] } }) : ke('jadwal');
    }
    if (S.hal === 'rotasi' && S.dari === 'admin' && tokenAdmin) return KLIK.adminBuka();
    return ke(S.hal === 'rotasi' ? S.dari || 'jadwal' : 'jadwal');
  },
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
    bukaDialog(`<form data-f="kirimUlang" data-id="${h(t.id)}"><h2>Kirim bukti transfer</h2><p>${h(t.id)} · <strong>${rp(t.nominal)}</strong></p>${kotakRekening(rekeningSesi(t.sesi))}${kotakUnggah()}<br><button class="btn utama penuh">Kirim bukti</button></form>`);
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
    if (S.tahan && S.tahan.wa !== orang.wa) lepasTahan();
    S.orang = orang;
    ingatNomor(S.orang.wa);
    if (orang.nama) simpanan.set('nama', orang.nama);
    gambar();
    $('input[name=nama]')?.focus();
  },
  /** Nomor baru: nama dan level disimpan dulu di HP, baru masuk DB_Members saat bukti dikirim di langkah terakhir. */
  async kenalan(f) {
    S.baru = { nama: f.nama.trim(), level: f.level };
    simpanan.set('nama', S.baru.nama);
    const s = S.publik.jadwal.find((x) => x.id === S.pilih);
    await KLIK.langkah({ dataset: { id: penuhJadwal(s) ? 'kirim' : 'bayar' } });
  },
  async daftar() {
    const s = S.publik.jadwal.find((x) => x.id === S.pilih);
    const waitingList = penuhJadwal(s);
    if (!waitingList && !S.bukti) { KLIK.langkah({ dataset: { id: 'bayar' } }); throw new Error('Upload foto bukti transfer dulu ya.'); }
    let t;
    try {
      t = await api('daftar', { sesiId: s.id, wa: S.orang.wa, nama: S.baru?.nama, level: S.baru?.level, bukti: waitingList ? '' : S.bukti, waitingList,
        teman: waitingList ? [] : S.teman.map(({ wa, nama, level }) => ({ wa, nama, level })) });
    } catch (e) {
      if (e.kode === 'PENUH') { await muatPublik(); gambar(); }
      throw e;
    }
    S.bukti = '';
    S.baru = null;
    S.teman = [];
    S.tahan = null;
    S.hasil = { ...t, waitingList };
    S.hal = 'berhasil';
    gambar();
    window.scrollTo(0, 0);
    muatPublik().catch(() => {}); // sisa slot di halaman Jadwal ikut diperbarui
  },
  async cekTeman(f) {
    const r = await api('cekNomor', { wa: f.wa });
    if (r.wa === S.orang?.wa) throw new Error('Itu nomor kamu sendiri. Masukkan nomor teman ya.');
    if (S.teman.some((x) => x.wa === r.wa)) throw new Error('Teman ini sudah ada di daftar.');
    S.cekTeman = r;
    $('#hasilTeman').innerHTML = r.nama
      ? `<p class="alert hijau"><span class="bulat" aria-hidden="true">✓</span><span>Kak ${h(r.nama)} sudah terdaftar sebagai member.</span></p><button type="button" class="btn utama penuh besar" data-a="tambahTeman">Tambahkan Kak ${h(r.nama)}</button>`
      : `<p class="alert biru"><span aria-hidden="true">👋</span><span>Nomor ini belum terdaftar. Isi nama panggilan dan level teman, nanti otomatis jadi member.</span></p>
        <form data-f="temanBaru"><label>Nama Panggilan teman:<input name="nama" required maxlength="40" autocomplete="off"></label>${pilihLevel('Beginner').replace('Level main kamu', 'Level main teman')}
        <button class="btn utama penuh besar">Tambahkan Teman</button></form>`;
    $('#hasilTeman input[name=nama]')?.focus();
  },
  async temanBaru(f) {
    const nama = f.nama.trim();
    await tahanSlot(S.publik.jadwal.find((x) => x.id === S.pilih), 2 + S.teman.length);
    S.teman.push({ wa: S.cekTeman.wa, nama, level: f.level, baru: true });
    tutupDialog(); gambar(); toast(`Kak ${nama} ikut didaftarkan 👭`);
  },  async cekTiket(f) {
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
    toast('Bukti terkirim. Slot kamu sudah aman.');
  },
};

const UBAH = {
  async bukti(el) {
    if (!el.files[0]) return;
    S.bukti = await kecilkan(el.files[0], 1400);
    S.buktiNama = el.files[0].name;
    el.closest('.unggah').classList.add('terisi');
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
  localStorage.removeItem('pbbl_pic'); // dulu dipakai untuk tombol PIC; sekarang admin/PIC selalu masuk lewat /admin
  const q = new URLSearchParams(location.search);
  if (q.has('admin')) {
    history.replaceState(null, '', location.pathname);
    KLIK.adminBuka();
  } else if (q.has('giliran')) { // link lama Antrean 2.0 (antrean.html) diarahkan ke sini
    history.replaceState(null, '', location.pathname);
    ke('rotasi');
  } else ke('jadwal');
});
