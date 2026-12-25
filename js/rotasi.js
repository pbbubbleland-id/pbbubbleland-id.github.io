'use strict';
// Halaman Rotasi Lapangan, konsepnya mengikuti Antrean 2.0.
// Peserta hanya melihat nama dan foto (level hanya untuk pemiliknya, admin, dan PIC). PIC yang sudah memasukkan PIN juga melihat jumlah main dan lama tunggu, serta bisa mengatur.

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
/** Kode level hanya di tampilan PIC, dan hanya kalau sudah diverifikasi admin. Peserta tidak menerima level sama sekali. */
const lencanaLevel = (n, cek = true) => (n && cek ? `<span class="lencana ${['', '', 'hijau', 'kuning', 'merah'][n]}" title="Level sudah diverifikasi admin">L${n}</span>` : '');
const ketLevel = () => '<p class="redup ket-level">Kode <span class="lencana">L1</span> sampai <span class="lencana">L4</span> = level yang sudah diverifikasi admin</p>';

/** Lapangan ganda tampak atas, ukuran asli 13,4 x 6,1 m: garis luar, garis samping tunggal, servis pendek, servis panjang ganda, dan garis tengah. */
const GARIS_LAPANGAN = `<svg class="garis" viewBox="0 0 13.4 6.1" preserveAspectRatio="none" aria-hidden="true"><g>
  <rect x="0" y="0" width="13.4" height="6.1"/><line x1="0" y1="0.46" x2="13.4" y2="0.46"/><line x1="0" y1="5.64" x2="13.4" y2="5.64"/>
  <line x1="0.76" y1="0" x2="0.76" y2="6.1"/><line x1="12.64" y1="0" x2="12.64" y2="6.1"/>
  <line x1="4.72" y1="0" x2="4.72" y2="6.1"/><line x1="8.68" y1="0" x2="8.68" y2="6.1"/>
  <line x1="0" y1="3.05" x2="4.72" y2="3.05"/><line x1="8.68" y1="3.05" x2="13.4" y2="3.05"/></g></svg>`;
const ketPemain = (p, menit) => `<span class="ket">${lencanaLevel(p.level, p.cek)}<span>${p.main}x main</span>${menit && p.sejak ? `<span>${Math.max(0, Math.floor((Date.now() + R.selisih - p.sejak) / 60000))} mnt</span>` : ''}</span>`;

/** Satu kotak pemain. tempat + posisi hanya dipakai untuk kotak kosong yang bisa diisi PIC. data-nama dipakai kotak "Cari namamu". */
const kunciNama = (n) => String(n || '').trim().toLowerCase();
const cocokCari = (n) => (R.cari && kunciNama(n).includes(kunciNama(R.cari)) ? ' cocok' : '');
/** Foto profil kecil di samping nama, hanya kalau member sudah memasang foto sendiri. */
const fotoMini = (p) => /^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+$/.test(p.foto || '') ? `<img class="foto-mini" src="${h(p.foto)}" alt="" loading="lazy" onerror="this.remove()">` : '';

function kotakPemain(p, tempat, posisi, menit) {
  if (!p) return tokenAdmin ? `<button class="orang hampa" data-a="rotIsi" data-id="${h(tempat)}" data-v="${posisi}">+ Isi</button>` : '<div class="orang hampa">Kosong</div>';
  return tokenAdmin ? `<button class="orang" data-a="rotPemain" data-id="${h(p.id)}">${fotoMini(p)}${h(p.nama)}${ketPemain(p, menit)}</button>`
    : `<div class="orang${cocokCari(p.nama)}" data-nama="${h(kunciNama(p.nama))}">${fotoMini(p)}${h(p.nama)}${p.level ? `<span class="ket">${lencanaLevel(p.level, p.cek)}</span>` : ''}</div>`;
}// Kiri = Tim A (posisi 1-2), kanan = Tim B (posisi 3-4).
const empatKotak = (slot, tempat) => [0, 2, 1, 3].map((i) => kotakPemain(slot[i], tempat, i + 1)).join('');
const tombolRot = (nama, label, data = '', kelas = 'polos', mati = false) => `<button class="btn kecil ${kelas || 'utama'}" data-a="rotPerintah" data-id="${nama}" ${data} ${mati ? 'disabled' : ''}>${label}</button>`;

function halRotasi() {
  const d = R.data, pic = !!tokenAdmin, jadwal = S.publik?.jadwal;
  // PIC selalu punya jalan balik ke Panel Admin, baik datang dari Panel Admin maupun dari halaman member.
  const kepala = pic ? `<button class="btn garis penuh kembali-admin" data-a="adminBuka">← Kembali ke Panel Admin</button>
    <div class="kop-admin"><div><h1>Antrean &amp; Rotasi Lapangan</h1><small>Atur giliran main tiap lapangan</small></div><div class="aksi"><button class="btn garis kecil" data-a="ke" data-id="rotasi">↻ Muat ulang</button></div></div>` : '';
  if (!jadwal) return kepala + memuat();
  if (!jadwal.length) return kepala + kosong('Belum ada jadwal aktif.');
  return `${kepala}${jadwal.length === 1 ? '' : `<label>Jadwal<select data-c="rotSesi">${opsi(jadwal.map((s) => [s.id, `${tglPendek(s.tanggal)} · ${s.judul}`]), R.sesi)}</select></label>`}
    ${pic ? `<div class="pil">${[['papan', 'Papan Antrean'], ['riwayat', 'Riwayat Main']].map(([id, n]) => `<button data-a="rotTab" data-id="${id}" ${R.tab === id ? 'aria-current="true"' : ''}>${n}</button>`).join('')}</div>` : ''}
    ${R.peringatan ? `<div class="info baris"><span>${h(R.peringatan)}</span><button class="btn polos kecil" data-a="rotTutupInfo">Tutup</button></div>` : ''}
    ${!d ? memuat() : pic && R.tab === 'riwayat' ? riwayatMain(d) : papanAntrean(d, pic)}
    ${pic ? '<button class="btn polos penuh" data-a="admKeluar">Keluar dari mode PIC</button>' : ''}`;
}

/** Posisi pemilik HP ini di papan, dicari dari nama panggilan yang tersimpan saat daftar atau buka Profil. Hanya kalau namanya unik. */
function statusSaya(d) {
  const nama = kunciNama(simpanan.get('nama', ''));
  if (!nama || R.tutupStatus === nama) return '';
  const letak = [];
  d.lapangan.forEach((c) => c.slot.forEach((p) => p && kunciNama(p.nama) === nama && letak.push(c.mulai ? `Sedang Main di ${h(c.nama)}!` : `Bersiap di ${h(c.nama)}, sebentar lagi mulai!`)));
  d.siap1.forEach((p) => p && kunciNama(p.nama) === nama && letak.push('Siap Masuk, giliran berikutnya!'));
  d.siap2.forEach((p) => p && kunciNama(p.nama) === nama && letak.push('Siap Masuk urutan 2, siap-siap ya!'));
  d.tunggu.forEach((p, i) => kunciNama(p.nama) === nama && letak.push(`Di Antrean Tunggu, urutan ${i + 1}.`));
  d.istirahat.forEach((p) => kunciNama(p.nama) === nama && letak.push('Sedang istirahat. Bilang ke PIC kalau sudah siap main lagi.'));
  if (letak.length !== 1) return '';
  return `<div class="banner-status" role="status"><span aria-hidden="true">📌</span><p><strong>Status Kak ${h(simpanan.get('nama', ''))}:</strong> ${letak[0]} ✨</p><button class="tutup-x" data-a="rotTutupStatus" aria-label="Tutup">×</button></div>`;
}

/** Daftar nama dipisah koma, seperti mockup. */
const daftarNama = (orang) => orang.filter(Boolean).map((p) => `<span class="nm${cocokCari(p.nama)}" data-nama="${h(kunciNama(p.nama))}">Kak ${h(p.nama)}</span>`).join(', ');
const kartuDaftar = (kelas, ikon, judul, pil, orang, ket) => `<section class="kartu kelompok ${kelas}"><div class="baris"><h3>${ikon} ${judul}</h3><span class="pil-kecil">${pil}</span></div>
  ${orang.some(Boolean) ? `<p class="nama-daftar">${daftarNama(orang)}</p>` : `<p class="redup">${ket}</p>`}</section>`;
/** Untuk peserta: status diri, cari nama, lapangan, siapa berikutnya, antrean, dan istirahat. */
/** Peserta yang belum terlihat di papan bisa check-in sendiri dari HP, 30 menit sebelum mulai sampai selesai. */
function ajakCheckin(d) {
  const s = S.publik?.jadwal.find((x) => x.id === R.sesi), nama = kunciNama(simpanan.get('nama', ''));
  if (!bisaCheckin(s)) return '';
  const semua = [...d.lapangan.flatMap((c) => c.slot), ...d.siap1, ...d.siap2, ...d.tunggu, ...d.istirahat].filter(Boolean);
  if (S.wa && nama && semua.some((p) => kunciNama(p.nama) === nama)) return '';
  return `<section class="kartu ajak-checkin"><strong>📍 Sudah sampai di lapangan?</strong><p>Check-in sendiri di sini ya Kak, namamu langsung masuk Antrean Tunggu.</p>
    <button class="btn hijau penuh besar" data-a="checkinGiliran">Check-in Sekarang</button></section>`;
}
function papanPeserta(d) {
  return `${ajakCheckin(d)}${statusSaya(d)}
    <div class="cari-nama"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" id="cariNama" placeholder="Cari namamu di sini..." value="${h(R.cari || '')}" aria-label="Cari namamu"></div>
    <div class="dua">${d.lapangan.map((c) => kartuLapangan(c, false)).join('')}</div>
    ${d.siap1.some(Boolean) ? kartuDaftar('kuning', '🔔', 'SIAP MASUK', 'Urutan 1', d.siap1) : ''}
    ${d.siap2.some(Boolean) ? kartuDaftar('kuning', '🔔', 'SIAP MASUK', 'Urutan 2', d.siap2) : ''}
    ${kartuDaftar('teal', '⏳', 'ANTREAN TUNGGU', `${d.tunggu.length} Pemain`, d.tunggu, 'Belum ada yang menunggu.')}
    <details class="kartu lipat ungu" data-lipat="istirahat" ${R.buka?.istirahat ? 'open' : ''}><summary><h3>💤 ISTIRAHAT</h3><span class="pil-kecil">${d.istirahat.length} Pemain</span><svg class="panah" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
      ${d.istirahat.length ? `<p class="nama-daftar">${daftarNama(d.istirahat)}</p><p class="redup">Bilang ke PIC kalau sudah siap main lagi.</p>` : '<p class="redup">Tidak ada yang sedang istirahat.</p>'}</details>
    <details class="kartu lipat" data-lipat="riwayat" ${R.buka?.riwayat ? 'open' : ''}><summary><h3>✅ SUDAH MAIN</h3><span class="pil-kecil">${d.riwayat.length} Game</span><svg class="panah" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>${riwayatMain(d, true)}</details>`;
}
function papanAntrean(d, pic) {
  if (!pic) return papanPeserta(d);
  const ada1 = d.siap1.some(Boolean), ada2 = d.siap2.some(Boolean);
  return `${pic ? `<div class="alat-pic"><button class="btn garis kecil" data-a="rotTambah">+ Peserta</button><button class="btn garis kecil" data-a="rotWa">📋 List WA</button>${tombolRot('tambahLapangan', '+ Lapangan', '', 'garis')}</div>` : ''}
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
  const status = !isi ? '' : c.mulai ? '<span class="status-live"><i class="denyut" aria-hidden="true"></i>Sedang Main</span>' : '<span class="status-siap">Siap Dimulai</span>';
  const tombol = !isi ? tombolRot('pilihkanLapangan', 'Pilihkan', lap) + tombolRot('tarikSiap1', 'Tarik Siap Masuk 1', lap, '', !adaSiap1)
    : c.mulai ? tombolRot('selesai', '✓ Selesai', lap, 'hijau')
      : tombolRot('mulai', 'Mulai Main', lap, 'hijau') + tombolRot('kembalikan', 'Kembalikan', lap);
  const pensil = pic ? `<button class="pensil" data-a="rotNama" data-id="${c.no}" aria-label="Ubah nama ${h(c.nama)}" title="Ubah nama lapangan">✏️</button>` : '';
  return `<section class="kartu lap ${isi ? '' : 'sepi'}"><div class="lap-kop"><span class="kop"><span aria-hidden="true">🏸</span><h3>${h(c.nama)}</h3>${pensil}${status ? `${pic ? '' : '<span class="titik-pisah" aria-hidden="true">•</span>'}${status}` : !isi ? '<span class="redup">Kosong</span>' : ''}</span>
      ${c.mulai ? `<span class="waktu" data-mulai="${c.mulai}">${berjalan(c.mulai)}</span>` : ''}</div>
    <div class="lapangan"><div class="matras"><div class="bidang">${GARIS_LAPANGAN}<div class="net" aria-hidden="true"></div>
      ${c.slot.map((p, i) => `<div class="titik t${i}">${kotakPemain(p, c.no, i + 1)}</div>`).join('')}</div></div></div>
    ${pic ? `<div class="aksi">${tombol}${bisaHapus && !isi ? tombolRot('hapusLapangan', 'Hapus lapangan', '', 'merah') : ''}</div>` : ''}</section>`;
}
const riwayatMain = (d, polos) => `<section class="${polos ? '' : 'kartu '}daftar">${d.riwayat.map((g) => `<div class="baris"><div><strong>${h(g.a)}</strong> vs <strong>${h(g.b)}</strong><br><small>${h(g.lapangan)} · ${durasi(g.detik)}</small></div><small>${h(g.selesai)}</small></div>`).join('') || '<p class="kosong">Belum ada game yang selesai.</p>'}</section>`;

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
  checkinGiliran() {
    const s = S.publik.jadwal.find((x) => x.id === R.sesi);
    bukaDialog(`<h2>📍 Check-in</h2><p>${h(s.judul)} · ${tglPendek(s.tanggal)}, ${h(s.mulai)}</p>
      <form data-f="checkinGiliran"><label for="waCheckin">No. WhatsApp yang dipakai daftar:</label><input id="waCheckin" name="wa" type="tel" inputmode="tel" required placeholder="08xxxxxxxxxx" autocomplete="tel" value="${h(S.wa)}">
      <button class="btn hijau penuh besar">Check-in Sekarang</button></form>`);
  },
  rotTutupStatus() { R.tutupStatus = kunciNama(simpanan.get('nama', '')); gambar(); },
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
  checkinGiliran: (f) => checkinSendiri(null, { wa: f.wa, sesiId: R.sesi }),
  rotNama: (f, el) => perintah('namaLapangan', { lapangan: el.dataset.id, nama: f.nama }),
  rotNomor: (f, el) => ubahAdmin('adminNomor', { tiketId: el.dataset.id, wa: f.wa }, 'Nomor tersimpan, peserta sudah jadi member.'),
});

Object.assign(UBAH, {
  async rotSesi(el) { R.sesi = el.value; R.data = null; R.peringatan = ''; R.versi++; gambar(); await muatRotasi(true); gambar(); },
  rotWaPakai(el) { R.wa[el.dataset.id].pakai = el.checked; },
  rotWaMember(el) { R.wa[el.dataset.id].memberId = el.value; },
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'cariNama') {
    R.cari = e.target.value;
    const q = kunciNama(R.cari);
    document.querySelectorAll('[data-nama]').forEach((el) => el.classList.toggle('cocok', !!q && el.dataset.nama.includes(q)));
  }
  if (e.target.id === 'cariTukar') $('#daftarTukar').innerHTML = daftarTukar(e.target.dataset.id, e.target.value);
  if (e.target.id === 'listWa') { R.wa = bacaListWa(e.target.value); $('#pratinjauWa').innerHTML = pratinjauWa(); }
});

// Bagian yang bisa dibuka-tutup tetap terbuka walau papan disegarkan.
document.addEventListener('toggle', (e) => { const k = e.target.dataset?.lipat; if (k) { R.buka = R.buka || {}; R.buka[k] = e.target.open; } }, true);

// Timer berjalan tiap detik, data disegarkan tiap 10 detik selama halaman ini dibuka.
setInterval(() => document.querySelectorAll('[data-mulai]').forEach((el) => { el.textContent = berjalan(Number(el.dataset.mulai)); }), 1000);
setInterval(async () => {
  if (S.hal !== 'rotasi' || document.hidden || !R.data || ['SELECT', 'INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
  const versi = R.versi;
  try { await muatRotasi(true); if (S.hal === 'rotasi' && versi === R.versi) gambar(); } catch { /* dicoba lagi pada putaran berikutnya */ }
}, 10000);
