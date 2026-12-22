'use strict';
// Halaman Rotasi Lapangan, konsepnya mengikuti Antrean 2.0.
// Peserta melihat nama dan kode level yang sudah diverifikasi. PIC yang sudah memasukkan PIN juga melihat jumlah main dan lama tunggu, serta bisa mengatur.

const R = { sesi: '', data: null, tab: 'papan', selisih: 0, versi: 0, peringatan: '', wa: [] };

/** Data peserta dan data PIC bentuknya beda, jadi dikosongkan setiap kali masuk atau keluar mode PIC. */
function lupakanData() { R.data = null; R.peringatan = ''; R.versi++; }
function terimaRotasi(d) { R.data = d; R.selisih = d.kini - Date.now(); }

async function muatRotasi(sekilas) {
  const versi = R.versi;
  if (!S.publik) await muatPublik();
  else if (!sekilas) {
    muatPublik().then(() => {
      if (S.hal !== 'rotasi') return;
      if (S.publik.jadwal.some((s) => s.id === R.sesi)) gambar(); else muatRotasi(true).then(gambar).catch((e) => toast(e.message));
    }).catch((e) => toast(e.message));
  }
  const ada = S.publik.jadwal;
  if (!ada.some((s) => s.id === R.sesi)) { R.sesi = ada[0]?.id || ''; R.data = null; }
  if (!R.sesi) return;
  const sesi = R.sesi;
  const d = tokenAdmin ? await apiAdmin('adminRotasi', { sesiId: sesi }) : await api('rotasi', { sesiId: sesi });
  // Jawaban lama dibuang kalau sementara itu PIC sudah mengubah sesuatu atau pindah jadwal.
  if (versi === R.versi && sesi === R.sesi) terimaRotasi(d);
}

/** Mengirim perintah PIC. Server langsung membalas dengan keadaan antrean terbaru. */
async function perintah(nama, data = {}) {
  R.versi++;
  const r = await apiAdmin('adminAntrean', { sesiId: R.sesi, perintah: nama, ...data });
  R.versi++;
  terimaRotasi(r.data);
  R.peringatan = r.peringatan || '';
  tutupDialog();
  gambar();
  toast(r.pesan);
}

// ---------- Tampilan ----------
const duaAngka = (n) => String(n).padStart(2, '0');
const durasi = (detik) => { const d = Math.max(0, Math.floor(detik)); return `${duaAngka(Math.floor(d / 60))}:${duaAngka(d % 60)}`; };
const berjalan = (mulai) => durasi((Date.now() + R.selisih - mulai) / 1000);
/** Kode level hanya tampil kalau sudah diverifikasi admin, untuk peserta maupun PIC. Yang belum diverifikasi cukup nama. */
const lencanaLevel = (n, cek = true) => (n && cek ? `<span class="lencana ${['', '', 'hijau', 'kuning', 'merah'][n]}" title="Level sudah diverifikasi admin">L${n}</span>` : '');
const ketLevel = () => '<p class="redup ket-level">Kode <span class="lencana">L1</span> sampai <span class="lencana">L4</span> = level yang sudah diverifikasi admin</p>';

/** Lapangan ganda tampak atas, ukuran asli 13,4 x 6,1 m: garis luar, garis samping tunggal, servis pendek, servis panjang ganda, dan garis tengah. */
const GARIS_LAPANGAN = `<svg class="garis" viewBox="0 0 13.4 6.1" preserveAspectRatio="none" aria-hidden="true"><g>
  <rect x="0" y="0" width="13.4" height="6.1"/><line x1="0" y1="0.46" x2="13.4" y2="0.46"/><line x1="0" y1="5.64" x2="13.4" y2="5.64"/>
  <line x1="0.76" y1="0" x2="0.76" y2="6.1"/><line x1="12.64" y1="0" x2="12.64" y2="6.1"/>
  <line x1="4.72" y1="0" x2="4.72" y2="6.1"/><line x1="8.68" y1="0" x2="8.68" y2="6.1"/>
  <line x1="0" y1="3.05" x2="4.72" y2="3.05"/><line x1="8.68" y1="3.05" x2="13.4" y2="3.05"/></g></svg>`;
const ketPemain = (p, menit) => `<span class="ket">${lencanaLevel(p.level, p.cek)}<span>${p.main}x main</span>${menit && p.sejak ? `<span>${Math.max(0, Math.floor((Date.now() + R.selisih - p.sejak) / 60000))} mnt</span>` : ''}</span>`;

/** Satu kotak pemain. tempat + posisi hanya dipakai untuk kotak kosong yang bisa diisi PIC. */
function kotakPemain(p, tempat, posisi, menit) {
  if (!p) return tokenAdmin ? `<button class="orang hampa" data-a="rotIsi" data-id="${h(tempat)}" data-v="${posisi}">+ Isi</button>` : '<div class="orang hampa">Kosong</div>';
  return tokenAdmin ? `<button class="orang" data-a="rotPemain" data-id="${h(p.id)}">${h(p.nama)}${ketPemain(p, menit)}</button>` : `<div class="orang">${h(p.nama)}${p.level ? `<span class="ket">${lencanaLevel(p.level, p.cek)}</span>` : ''}</div>`;
}
// Kiri = Tim A (posisi 1-2), kanan = Tim B (posisi 3-4).
const empatKotak = (slot, tempat) => [0, 2, 1, 3].map((i) => kotakPemain(slot[i], tempat, i + 1)).join('');
const tombolRot = (nama, label, data = '', kelas = 'polos', mati = false) => `<button class="btn kecil ${kelas}" data-a="rotPerintah" data-id="${nama}" ${data} ${mati ? 'disabled' : ''}>${label}</button>`;

function halRotasi() {
  const d = R.data, pic = !!tokenAdmin, jadwal = S.publik?.jadwal;
  const kepala = `<div class="judul baris"><h1>${pic ? 'Antrean &amp; Rotasi Lapangan' : 'Giliran Main'}</h1><button class="btn polos kecil" data-a="ke" data-id="rotasi">Muat ulang</button></div>`;
  if (!jadwal) return kepala + memuat();
  if (!jadwal.length) return kepala + kosong('Belum ada jadwal aktif.');
  return `${kepala}${jadwal.length === 1 ? '' : `<label>Jadwal<select data-c="rotSesi">${opsi(jadwal.map((s) => [s.id, `${tglPendek(s.tanggal)} · ${s.judul}`]), R.sesi)}</select></label>`}
    <div class="pil">${[['papan', pic ? 'Papan Antrean' : 'Sekarang'], ['riwayat', pic ? 'Riwayat Main' : 'Sudah main']].map(([id, n]) => `<button data-a="rotTab" data-id="${id}" ${R.tab === id ? 'aria-current="true"' : ''}>${n}</button>`).join('')}</div>
    ${R.peringatan ? `<div class="info baris"><span>${h(R.peringatan)}</span><button class="btn polos kecil" data-a="rotTutupInfo">Tutup</button></div>` : ''}
    ${!d ? memuat() : R.tab === 'riwayat' ? riwayatMain(d) : papanAntrean(d, pic)}
    ${pic ? '<button class="btn polos penuh" data-a="admKeluar">Keluar dari mode PIC</button>' : hpPic() ? '<p style="text-align:center"><button class="tautan" data-a="rotMasuk">Khusus PIC: atur antrean</button></p>' : ''}`;
}

/** Untuk peserta: hanya yang mereka cari, yaitu siapa main sekarang, siapa berikutnya, siapa masih menunggu. */
function papanPeserta(d) {
  const grup = (judul, ket, slot, tempat) => (slot.some(Boolean) ? `<section class="kartu"><h2>${judul}</h2><p class="redup">${ket}</p><div class="siap">${empatKotak(slot, tempat)}</div></section>` : '');
  const daftar = (judul, ket, orang) => (orang.length ? `<section class="kartu"><h2>${judul} (${orang.length})</h2><p class="redup">${ket}</p><div class="antre">${orang.map((p) => kotakPemain(p)).join('')}</div></section>` : '');
  return `${ketLevel()}<div class="dua">${d.lapangan.map((c) => kartuLapangan(c, false)).join('')}</div>
    ${grup('Main berikutnya', 'Siap-siap ya, kalian main setelah ini.', d.siap1, 'SIAP_1')}
    ${grup('Setelah itu', 'Giliran kalian sesudah grup di atas.', d.siap2, 'SIAP_2')}
    ${daftar('Masih menunggu', 'Belum dipilih. Tunggu dipanggil PIC.', d.tunggu)}${daftar('Istirahat', 'Bilang ke PIC kalau sudah siap main lagi.', d.istirahat)}`;
}

function papanAntrean(d, pic) {
  if (!pic) return papanPeserta(d);
  const ada1 = d.siap1.some(Boolean), ada2 = d.siap2.some(Boolean);
  return `${pic ? `<div class="aksi" style="margin:0 0 12px"><button class="btn kecil" data-a="rotTambah">+ Peserta</button><button class="btn polos kecil" data-a="rotWa">Tempel List WA</button>${tombolRot('tambahLapangan', '+ Lapangan')}</div>` : ''}
    ${ketLevel()}<div class="dua">${d.lapangan.map((c, i) => kartuLapangan(c, pic, ada1, i > 0 && i === d.lapangan.length - 1)).join('')}</div>
    <div class="dua">
      <section class="kartu"><h3>Siap Masuk 1</h3><div class="siap">${empatKotak(d.siap1, 'SIAP_1')}</div>
        ${pic ? `<div class="aksi">${tombolRot('pilihkanSiap', 'Pilihkan', 'data-v="1"')}${d.lapangan.filter((c) => !c.slot.some(Boolean)).map((c) => tombolRot('tarikSiap1', `Masuk ke ${h(c.nama)}`, `data-lap="${c.no}"`, '', !ada1)).join('')}</div>` : ''}</section>
      <section class="kartu"><h3>Siap Masuk 2</h3><div class="siap">${empatKotak(d.siap2, 'SIAP_2')}</div>
        ${pic ? `<div class="aksi">${tombolRot('pilihkanSiap', 'Pilihkan', 'data-v="2"')}${tombolRot('naikkan', 'Naikkan ke Siap Masuk 1', '', '', !ada2 || ada1)}</div>` : ''}</section>
    </div>
    <section class="kartu"><h3>Antrean Tunggu${d.tunggu.length ? ` (${d.tunggu.length})` : ''}</h3>
      ${d.tunggu.length ? `<div class="antre">${d.tunggu.map((p) => kotakPemain(p, '', 0, true)).join('')}</div>` : '<p class="redup">Tidak ada pemain di Antrean Tunggu.</p>'}</section>
    <section class="kartu"><h3>Istirahat</h3>${d.istirahat.length ? `<div class="antre">${d.istirahat.map((p) => kotakPemain(p)).join('')}</div>` : '<p class="redup">Tidak ada pemain yang sedang istirahat.</p>'}</section>
    ${pic ? `<section class="kartu"><h3>Belum Datang${d.belum.length ? ` (${d.belum.length})` : ''}</h3><div class="daftar">${d.belum.map((p) => `<div class="baris"><div><strong>${h(p.nama)}</strong> ${lencanaLevel(p.level, p.cek)} ${p.lunas ? '' : '<span class="lencana kuning">Belum bayar</span>'}</div>
      ${p.lunas ? tombolRot('datang', 'Datang', `data-pemain="${h(p.id)}"`, 'hijau') : `<button class="btn kecil polos" data-a="rotCash" data-id="${h(p.id)}">Bayar cash &amp; datang</button>`}</div>`).join('') || '<p class="redup">Semua peserta sudah datang.</p>'}</div></section>` : ''}`;
}

function kartuLapangan(c, pic, adaSiap1, bisaHapus) {
  const isi = c.slot.some(Boolean), lap = `data-lap="${c.no}"`;
  const status = !isi ? '<span class="lencana">Kosong</span>' : c.mulai ? '<span class="lencana hijau main"><i class="denyut" aria-hidden="true"></i>Sedang Main</span>' : '<span class="lencana kuning">Siap Dimulai</span>';
  const tombol = !isi ? tombolRot('pilihkanLapangan', 'Pilihkan', lap) + tombolRot('tarikSiap1', 'Tarik Siap Masuk 1', lap, '', !adaSiap1)
    : c.mulai ? tombolRot('selesai', '✓ Selesai', lap, 'hijau')
      : tombolRot('mulai', 'Mulai Main', lap, 'hijau') + tombolRot('kembalikan', 'Kembalikan', lap);
  const pensil = pic ? `<button class="pensil" data-a="rotNama" data-id="${c.no}" aria-label="Ubah nama ${h(c.nama)}" title="Ubah nama lapangan">✏️</button>` : '';
  return `<section class="kartu"><div class="baris"><div class="kop"><h3>${h(c.nama)}</h3>${pensil}${status}</div>${c.mulai ? `<span class="waktu" data-mulai="${c.mulai}">${berjalan(c.mulai)}</span>` : ''}</div>
    <div class="lapangan"><div class="matras"><div class="bidang">${GARIS_LAPANGAN}<div class="net" aria-hidden="true"></div>
      ${c.slot.map((p, i) => `<div class="titik t${i}">${kotakPemain(p, c.no, i + 1)}</div>`).join('')}</div></div></div>
    ${pic ? `<div class="aksi">${tombol}${bisaHapus && !isi ? tombolRot('hapusLapangan', 'Hapus lapangan', '', 'merah') : ''}</div>` : ''}</section>`;
}

const riwayatMain = (d) => `<section class="kartu daftar">${d.riwayat.map((g) => `<div class="baris"><div><strong>${h(g.a)}</strong> vs <strong>${h(g.b)}</strong><br><small>${h(g.lapangan)} · ${durasi(g.detik)}</small></div><small>${h(g.selesai)}</small></div>`).join('') || '<p class="kosong">Belum ada game yang selesai.</p>'}</section>`;

// ---------- Dialog PIC ----------
/** Semua pemain yang sudah datang, beserta letaknya. */
function letakPemain() {
  const d = R.data, x = (daftar, letak) => daftar.filter(Boolean).map((p) => ({ ...p, letak }));
  return [...x(d.tunggu, 'Antrean Tunggu'), ...x(d.siap1, 'Siap Masuk 1'), ...x(d.siap2, 'Siap Masuk 2'), ...d.lapangan.flatMap((c) => x(c.slot, c.nama)), ...x(d.istirahat, 'Istirahat')];
}
function daftarTukar(id, cari = '') {
  const q = cari.trim().toLowerCase();
  return letakPemain().filter((p) => p.id !== id && (!q || `${p.nama} ${p.letak} L${p.level}`.toLowerCase().includes(q)))
    .map((p) => `<button type="button" class="baris" data-a="rotPerintah" data-id="tukar" data-pa="${h(id)}" data-pb="${h(p.id)}"><span>${h(p.nama)} <small>${h(p.letak)}</small></span><span class="ket">${lencanaLevel(p.level, p.cek)}<span>${p.main}x</span></span></button>`).join('') || '<p class="redup">Tidak ada pemain yang cocok.</p>';
}

/** Membaca daftar bernomor dari WA. Catatan dalam kurung dan sapaan dibuang, sama seperti Antrean 2.0. */
function bacaListWa(teks) {
  const peserta = A.data.peserta.filter((p) => p.sesiId === R.sesi && p.status !== 'Batal');
  const kecil = (x) => x.trim().toLowerCase(), terlihat = new Set(), hasil = [];
  for (const baris of teks.split('\n')) {
    const m = baris.trim().match(/^(?:\d+\s*[.)\-:]|[-•*])\s*(.+)$/);
    if (!m) continue;
    const bersih = m[1].replace(/\(.*?\)|\[.*?\]/g, '').trim().replace(/^(bu|mbak|kak|ibu)\s+/i, '').trim();
    const depan = bersih.split(/\s+/)[0];
    if (depan.length < 2) continue;
    const cari = (n) => A.data.member.filter((x) => kecil(x.nama) === kecil(n));
    const utuh = cari(bersih), cocok = utuh.length ? utuh : cari(depan), nama = cocok[0]?.nama || depan;
    if (terlihat.has(kecil(nama))) continue;
    terlihat.add(kecil(nama));
    // Kalau ada beberapa member dengan nama sama, PIC yang memilih orangnya.
    const bebas = cocok.filter((x) => !peserta.some((p) => p.memberId === x.id));
    const sudah = cocok.length ? !bebas.length : peserta.some((p) => kecil(p.nama) === kecil(nama));
    hasil.push({ nama, cocok: bebas, sudah, memberId: bebas[0]?.id || '', pakai: !sudah });
  }
  return hasil;
}
const pratinjauWa = () => R.wa.map((x, i) => `<div><label class="cek" style="margin:0"><input type="checkbox" data-c="rotWaPakai" data-id="${i}" ${x.pakai ? 'checked' : ''} ${x.sudah ? 'disabled' : ''}><span><strong>${h(x.nama)}</strong> ${x.sudah ? '<span class="lencana">Sudah terdaftar</span>' : x.cocok.length ? '<span class="lencana hijau">Member</span>' : '<span class="lencana kuning">Baru, tanpa nomor</span>'}</span></label>
    ${x.cocok.length > 1 ? `<select data-c="rotWaMember" data-id="${i}" aria-label="Pilih member bernama ${h(x.nama)}">${opsi(x.cocok.map((m) => [m.id, `${m.lengkap || m.nama} · ${m.wa}`]), x.memberId)}</select>` : ''}</div>`).join('') || '<p class="redup">Belum ada nama bernomor yang terbaca.</p>';

async function siapkanAdmin() { await muatAdmin(); A.sesi = R.sesi; }

Object.assign(KLIK, {
  rotMasuk() { A.kembali = 'rotasi'; S.hal = 'admin'; gambar(); window.scrollTo(0, 0); },
  rotTab(b) { R.tab = b.dataset.id; gambar(); },
  rotTutupInfo() { R.peringatan = ''; gambar(); },
  rotPerintah(b) {
    const d = b.dataset;
    if (d.id === 'hapus' && !confirm('Hapus pemain ini dari antrean? Pembayarannya tetap tercatat.')) return undefined;
    return kerjakan(b, () => perintah(d.id, { lapangan: d.lap, nomor: d.v, id: d.pemain, a: d.pa, b: d.pb, level: d.level, tempat: d.tempat, posisi: d.pos }));
  },
  rotCash(b) {
    const p = R.data.belum.find((x) => x.id === b.dataset.id);
    if (confirm(`${p.nama} sudah bayar cash? Pembayarannya akan tercatat lunas.`)) return kerjakan(b, () => perintah('datang', { id: p.id, cash: true }));
  },
  rotNama(b) {
    const c = R.data.lapangan.find((x) => x.no === b.dataset.id);
    bukaDialog(`<form data-f="rotNama" data-id="${c.no}"><h2>Ubah nama lapangan</h2><br><label>Nama lapangan<input name="nama" required maxlength="40" value="${h(c.nama)}"></label><button class="btn utama penuh">Simpan nama</button></form>`);
  },
  rotIsi(b) {
    const { id, v } = b.dataset;
    bukaDialog(`<h2>Isi posisi kosong</h2><p class="redup">Pilih dari Antrean Tunggu. Urutan teratas yang paling berhak main.</p><div class="pilihan">${R.data.tunggu.map((p) => `<button type="button" class="baris" data-a="rotPerintah" data-id="isiKosong" data-pemain="${h(p.id)}" data-tempat="${h(id)}" data-pos="${h(v)}"><span>${h(p.nama)}</span>${ketPemain(p, true)}</button>`).join('') || '<p class="redup">Antrean Tunggu kosong.</p>'}</div>`);
  },
  rotPemain(b) {
    const p = letakPemain().find((x) => x.id === b.dataset.id), id = `data-pemain="${h(p.id)}"`;
    bukaDialog(`<h2>${h(p.nama)}</h2><p class="redup">${h(p.letak)} · ${p.main}x main</p>
      <label style="margin:12px 0 0">Level untuk jadwal ini</label><div class="aksi" style="margin-top:4px">${LEVEL_MAIN.map((l, i) => tombolRot('level', `L${i + 1} ${l}`, `${id} data-level="${l}"`, p.level === i + 1 ? '' : 'polos')).join('')}</div>
      <label style="margin:16px 0 0">Tukar posisi dengan<input type="search" id="cariTukar" data-id="${h(p.id)}" placeholder="Cari nama atau posisi"></label><div class="pilihan" id="daftarTukar">${daftarTukar(p.id)}</div>
      ${p.tanpaNomor ? `<form data-f="rotNomor" data-id="${h(p.id)}"><label>Nomor HP, supaya jadi member<input name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx"></label><button class="btn utama kecil">Simpan nomor</button></form>` : ''}
      <div class="aksi">${p.letak === 'Istirahat' ? tombolRot('kembali', 'Kembali ke Antrean Tunggu', id, '') : tombolRot('istirahat', 'Istirahat', id, '')}${tombolRot('hapus', 'Hapus dari sesi', id, 'merah')}</div>`);
  },
  rotTambah: (b) => kerjakan(b, async () => { await siapkanAdmin(); KLIK.admTambah(); }),
  rotWa: (b) => kerjakan(b, async () => {
    await siapkanAdmin();
    R.wa = [];
    bukaDialog(`<h2>Tempel List WA</h2><label>Daftar bernomor dari grup<textarea id="listWa" rows="6" placeholder="1. Rina&#10;2. Bu Sari&#10;3. Maya (telat)"></textarea></label><div class="pilihan" id="pratinjauWa"></div>
      <label>Pembayaran<select id="waBayar">${opsi([['', 'Belum bayar'], ['Cash', 'Sudah bayar cash'], ['Transfer', 'Sudah transfer']], '')}</select></label>
      <p class="redup">Yang belum bayar masuk ke Belum Datang dan baru bisa main setelah lunas.</p>
      <div class="aksi"><button type="button" class="btn polos" data-a="rotWaKirim">Belum datang</button><button type="button" class="btn utama" data-a="rotWaKirim" data-v="1">Sudah datang</button></div>`);
  }),
  rotWaKirim: (b) => kerjakan(b, async () => {
    const items = R.wa.filter((x) => x.pakai).map((x) => ({ nama: x.nama, memberId: x.memberId }));
    const r = await ubahAdmin('adminListWa', { sesiId: R.sesi, items, bayar: $('#waBayar').value, datang: !!b.dataset.v });
    toast(`${r.masuk} pemain ditambahkan.${r.dobel ? ` ${r.dobel} sudah terdaftar.` : ''}${r.penuh ? ` ${r.penuh} tidak masuk karena kuota penuh.` : ''}`);
  }),
});

Object.assign(KIRIM, {
  rotNama: (f, el) => perintah('namaLapangan', { lapangan: el.dataset.id, nama: f.nama }),
  rotNomor: (f, el) => ubahAdmin('adminNomor', { tiketId: el.dataset.id, wa: f.wa }, 'Nomor tersimpan, peserta sudah jadi member.'),
});

Object.assign(UBAH, {
  async rotSesi(el) { R.sesi = el.value; R.data = null; R.peringatan = ''; R.versi++; gambar(); await muatRotasi(true); gambar(); },
  rotWaPakai(el) { R.wa[el.dataset.id].pakai = el.checked; },
  rotWaMember(el) { R.wa[el.dataset.id].memberId = el.value; },
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'cariTukar') $('#daftarTukar').innerHTML = daftarTukar(e.target.dataset.id, e.target.value);
  if (e.target.id === 'listWa') { R.wa = bacaListWa(e.target.value); $('#pratinjauWa').innerHTML = pratinjauWa(); }
});

// Timer berjalan tiap detik, data disegarkan tiap 10 detik selama halaman ini dibuka.
setInterval(() => document.querySelectorAll('[data-mulai]').forEach((el) => { el.textContent = berjalan(Number(el.dataset.mulai)); }), 1000);
setInterval(async () => {
  if (S.hal !== 'rotasi' || document.hidden || !R.data || document.activeElement?.tagName === 'SELECT') return;
  const versi = R.versi;
  try { await muatRotasi(true); if (S.hal === 'rotasi' && versi === R.versi) gambar(); } catch { /* dicoba lagi pada putaran berikutnya */ }
}, 10000);
