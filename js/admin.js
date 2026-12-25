'use strict';
// Panel admin / PIC. Semua izin dicek di server, file ini hanya tampilannya.

const A = { data: null, tab: 'bayar', sesi: '', filter: 'Lunas', cari: '', kembali: '' };
let tokenAdmin = sessionStorage.getItem('pbbl_admin') || '';

const TAB = [['bayar', 'Pembayaran'], ['peserta', 'Peserta'], ['jadwal', 'Jadwal'], ['uang', 'Keuangan'], ['member', 'Member'], ['atur', 'Pengaturan']];
/** Ikon garis untuk menu admin, gayanya sama dengan menu bawah member. */
const IKON_ADMIN = {
  bayar: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
  peserta: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.4"/><path d="M15.5 14.2a4.5 4.5 0 0 1 5.5 4.3"/>',
  jadwal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  uang: '<path d="M4 7.5h14.5A1.5 1.5 0 0 1 20 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M4 7.5 15.5 4v3.5"/><circle cx="16" cy="14" r="1.2"/>',
  member: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.3"/><path d="M5.8 16.2a3.4 3.4 0 0 1 6.4 0M14.5 10h3.5M14.5 13.5h3.5"/>',
  atur: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  rotasi: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7"/>',
};
const ikonAdmin = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IKON_ADMIN[id]}</svg>`;
const LEVEL_MAIN = ['Newbie', 'Beginner', 'Intermediate', 'Advance'];
const PAKAI_SLOT = ['Menunggu Verifikasi', 'Lunas', 'Menunggu Pembayaran'];

const apiAdmin = (aksi, data, opsi) => api(aksi, data, tokenAdmin, opsi);
function adminKeluar() { tokenAdmin = ''; sessionStorage.removeItem('pbbl_admin'); localStorage.removeItem('pbbl_pic'); A.data = null; lupakanData(); tutupDialog(); if (S.hal === 'admin') gambar(); if (S.hal === 'rotasi') ke('rotasi'); }

async function muatAdmin() { pakaiDataAdmin(await apiAdmin('adminData')); }
function pakaiDataAdmin(data) {
  A.data = data;
  if (!A.data.jadwal.some((j) => j.id === A.sesi)) {
    // Utamakan jadwal terdekat yang belum selesai.
    const aktif = A.data.jadwal.filter((j) => j.status !== 'Selesai');
    A.sesi = (aktif[aktif.length - 1] || A.data.jadwal[0])?.id || '';
  }
}
/** Kirim perubahan; server langsung membalas dengan data terbaru (sekali jalan), lalu tampilkan pesan berhasil. */
async function ubahAdmin(aksi, data, pesan) {
  const rotasi = S.hal === 'rotasi', segar = rotasi ? (R.sesi ? 'rotasi:' + R.sesi : '') : 'admin';
  const r = await apiAdmin(aksi, segar ? { ...data, segar } : data, { penuh: true });
  tutupDialog();
  if (r.segar) { if (rotasi) { R.versi++; terimaRotasi(r.segar); } else pakaiDataAdmin(r.segar); }
  else await (rotasi ? muatRotasi() : muatAdmin());
  gambar();
  if (pesan) toast(pesan);
  return r.data;
}

const sesiAktif = () => A.data.jadwal.find((j) => j.id === A.sesi);
const namaSesi = (id) => { const j = A.data.jadwal.find((x) => x.id === id); return j ? `${tglPendek(j.tanggal)} · ${j.judul}` : id || '-'; };
const pilihSesi = () => `<label>Jadwal<select data-c="admSesi">${opsi(A.data.jadwal.map((j) => [j.id, namaSesi(j.id) + (j.status === 'Buka' ? '' : ` (${j.status})`)]), A.sesi)}</select></label>`;
const linkWa = (wa, teks) => (wa ? `<a href="https://wa.me/62${h(wa.slice(1))}${teks ? '?text=' + encodeURIComponent(teks) : ''}" target="_blank" rel="noopener" class="chip-wa">💬 WA</a>` : '');

function halAdmin() {
  if (!tokenAdmin) panaskanServer(); // server dibangunkan selagi admin mengetik PIN
  if (!tokenAdmin) return `<button class="tautan" data-a="ke" data-id="${h(A.kembali || 'jadwal')}">← Kembali</button><form class="kartu" data-f="adminMasuk"><h1>Masuk admin / PIC</h1><br>
    <label>PIN admin<input name="pin" class="pin" type="password" inputmode="numeric" maxlength="12" required autocomplete="current-password"></label><button class="btn utama penuh">Masuk</button></form>`;
  const nunggu = A.data?.peserta.filter((p) => p.status === 'Menunggu Verifikasi' || (p.status === 'Waiting List' && A.data.jadwal.some((j) => j.id === p.sesiId && j.status !== 'Selesai'))).length;
  return `<div class="kop-admin"><div><h1>Panel Admin</h1><small>Kelola mabar PB Bubble Land</small></div>
      <div class="aksi"><button class="btn garis kecil" data-a="admMuat">↻ Muat ulang</button><button class="btn polos kecil" data-a="admKeluar">Keluar</button></div></div>
    ${pesanTutorial({ jenis: 'admin', aksi: 'admTutorial', teks: 'Halo Admin & PIC! Ketuk buat lihat cara mengelola mabar & antrean ya Kak.', label: 'admin dan PIC' })}
    <button class="btn utama penuh besar" data-a="ke" data-id="rotasi">${ikonAdmin('rotasi')} Antrean &amp; Rotasi Lapangan</button>
    <nav class="menu-admin" aria-label="Menu admin">${TAB.map(([id, n]) => `<button data-a="admTab" data-id="${id}" ${A.tab === id ? 'aria-current="true"' : ''}>${ikonAdmin(id)}<span>${n}</span>${id === 'bayar' && nunggu ? `<b class="hitung">${nunggu}</b>` : ''}</button>`).join('')}</nav>
    <h2 class="judul-tab">${(TAB.find((t) => t[0] === A.tab) || TAB[0])[1]}</h2>
    ${A.data ? ISI_ADMIN[A.tab]() : kosong('Memuat data...')}`;
}

const perluJadwal = () => `<div class="kartu kosong"><p>Belum ada jadwal.</p><button class="btn utama" data-a="admJadwal">Buat jadwal pertama</button></div>`;

const ISI_ADMIN = {
  bayar() {
    // Menunggu Verifikasi = aturan lama (sebelum bukti langsung Lunas), hanya tampil kalau masih ada datanya.
    const pilihan = ['Lunas', 'Menunggu Pembayaran', 'Waiting List', 'Ditolak', 'Batal', 'Menunggu Verifikasi'].filter((s) => s !== 'Menunggu Verifikasi' || A.data.peserta.some((p) => p.status === s));
    const daftar = A.data.peserta.filter((p) => p.status === A.filter);
    if (A.filter !== 'Waiting List') daftar.reverse(); // waiting list tetap urut siapa duluan
    return `<p class="redup">Pembayaran dengan bukti transfer otomatis Lunas. Cek buktinya kapan sempat; kalau salah atau palsu, tekan Tolak.</p><label>Status<select data-c="admFilter">${opsi(pilihan.map((s) => [s, `${s} (${A.data.peserta.filter((p) => p.status === s).length})`]), A.filter)}</select></label>
      <section class="kartu daftar">${daftar.map((p) => `<div class="item-admin"><div class="baris atas-item"><strong class="nama-item">${h(p.nama)}</strong><span class="nominal">${rp(p.nominal)}</span></div>
        <div class="info-item"><span>Tiket ${h(p.id)}</span><span>${h(p.metode)}</span>${linkWa(p.wa)}</div><small>📅 ${h(namaSesi(p.sesiId))}</small>${p.catatan ? `<small class="catatan-item">📝 ${h(p.catatan)}</small>` : ''}${tombolBayar(p)}</div>`).join('') || `<p class="kosong">Tidak ada data dengan status ini.</p>`}</section>`;
  },

  peserta() {
    const j = sesiAktif();
    if (!j) return perluJadwal();
    const semua = A.data.peserta.filter((p) => p.sesiId === j.id);
    const ikut = semua.filter((p) => PAKAI_SLOT.includes(p.status));
    const lunas = ikut.filter((p) => p.status === 'Lunas');
    return `${pilihSesi()}<div class="uang">
        <div class="kartu"><small>Slot terisi</small><span class="angka">${ikut.length} / ${j.kuota}</span></div><div class="kartu"><small>Lunas</small><span class="angka">${lunas.length}</span></div>
        <div class="kartu"><small>Hadir</small><span class="angka">${ikut.filter((p) => p.hadir).length}</span></div><div class="kartu"><small>Waiting list</small><span class="angka">${semua.filter((p) => p.status === 'Waiting List').length}</span></div></div>
      <button class="btn garis penuh" data-a="admTambah">+ Tambah peserta (bayar di tempat)</button><br><br>
      <section class="kartu daftar">${ikut.map((p) => `<div class="baris"><div><strong>${h(p.nama)}</strong> <small>${h(p.level)} ${linkWa(p.wa)}</small><br>${p.status === 'Lunas' ? `<small>${p.main} game</small>` : lencana(p.status)}</div>
        <div class="aksi">${p.status === 'Lunas' ? `<button class="btn kecil ${p.hadir ? 'hijau' : 'polos'}" data-a="admHadir" data-id="${h(p.id)}" data-v="${p.hadir ? '' : '1'}">${p.hadir ? 'Hadir' : 'Check-in'}</button>` : ''}<button class="btn kecil garis" data-a="admAlihkan" data-id="${h(p.id)}">Alihkan</button></div></div>`).join('') || '<p class="kosong">Belum ada peserta.</p>'}</section>`;
  },

  jadwal: () => `<button class="btn utama penuh" data-a="admJadwal">+ Buat jadwal</button><br><br>${A.data.jadwal.map((j) => `<article class="kartu tiket">${kartuTanggal(j)}<div class="isi"><div class="baris"><h3>${h(j.judul)}</h3><span class="lencana ${j.status === 'Buka' ? 'hijau' : ''}">${h(j.status)}</span></div>${rincianSesi(j)}
      <p>${rp(j.htm)} · terisi ${j.terisi} / ${j.kuota}</p>${j.rekening ? `<p class="redup">🏦 ${h(j.rekening.bank)} ${h(j.rekening.nomor)}</p>` : ''}<div class="aksi"><button class="btn garis kecil" data-a="admJadwal" data-id="${h(j.id)}">Ubah</button><button class="btn polos kecil" data-a="admSalinJadwal" data-id="${h(j.id)}">Duplikat minggu depan</button></div></div></article>`).join('')}`,

  uang() {
    const d = A.data, kas = saldoKas();
    const lunas = d.peserta.filter((p) => p.status === 'Lunas');
    const jum = (x) => x.reduce((a, b) => a + b.nominal, 0);
    const lain = d.pemasukan || [];
    const masuk = jum(lunas) + jum(lain), keluarUang = jum(d.pengeluaran), tunggu = jum(d.peserta.filter((p) => p.status === 'Menunggu Pembayaran'));
    const bulan = [...new Set([...lunas.map((p) => p.lunasPada.slice(0, 7)), ...lain.map((k) => k.tanggal.slice(0, 7)), ...d.pengeluaran.map((k) => k.tanggal.slice(0, 7))])].filter(Boolean).sort().reverse();
    const namaBulan = (b) => tglObj(b + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const tabel = (judul, baris) => `<section class="kartu"><h3>${judul}</h3><div class="daftar">${baris.map(([n, m, k]) => `<div class="rekap"><strong>${h(n)}</strong><div class="rekap-angka"><span><small>Masuk</small><b class="plus">${rp(m)}</b></span><span><small>Keluar</small><b class="minus">${rp(k)}</b></span><span><small>Selisih</small><b>${rp(m - k)}</b></span></div></div>`).join('')}</div></section>`;
    return `<div class="uang"><div class="kartu"><small>Saldo kas</small><span class="angka">${rp(kas.reduce((a, k) => a + k.saldo, 0))}</span></div><div class="kartu"><small>Pemasukan</small><span class="angka plus">${rp(masuk)}</span></div>
        <div class="kartu"><small>Pengeluaran</small><span class="angka minus">${rp(keluarUang)}</span></div><div class="kartu"><small>Belum dibayar</small><span class="angka">${rp(tunggu)}</span></div></div>
      <div class="grid2"><button class="btn utama" data-a="admKeluarUang">+ Catat pengeluaran</button><button class="btn garis" data-a="admPindahDana">⇄ Pindah dana</button></div>
      <button class="btn garis penuh" data-a="admImpor" style="margin-top:10px">📥 Import dari Excel</button><br>
      ${kartuSaldo(kas)}
      ${bulan.length ? tabel('Per bulan', bulan.map((b) => [namaBulan(b), jum(lunas.filter((p) => p.lunasPada.startsWith(b))) + jum(lain.filter((k) => k.tanggal.startsWith(b))), jum(d.pengeluaran.filter((k) => k.tanggal.startsWith(b)))])) : ''}
      ${d.jadwal.length ? tabel('Per jadwal', d.jadwal.map((j) => [namaSesi(j.id), jum(lunas.filter((p) => p.sesiId === j.id)), jum(d.pengeluaran.filter((k) => k.sesiId === j.id))])) : ''}
      <section class="kartu"><h3>Daftar pengeluaran</h3><div class="daftar">${[...d.pengeluaran].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).map((k) => `<div class="item-admin"><div class="baris atas-item"><strong class="nama-item">${h(k.kategori)}</strong><span class="nominal minus">${rp(k.nominal)}</span></div>${k.ket ? `<div class="info-item"><span>${h(k.ket)}</span></div>` : ''}<div class="baris"><small>📅 ${k.sesiId ? h(namaSesi(k.sesiId)) : tglPendek(k.tanggal)} · dari ${h(namaKas(k.sumber))}</small><button class="tautan" data-a="admHapusUang" data-id="${h(k.id)}">Hapus</button></div></div>`).join('') || '<p class="redup">Belum ada pengeluaran.</p>'}</div></section>
      ${lain.length ? `<section class="kartu"><h3>Pemasukan lain</h3><div class="daftar">${[...lain].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).map((k) => `<div class="item-admin"><div class="baris atas-item"><strong class="nama-item">${h(k.kategori)}</strong><span class="nominal plus">${rp(k.nominal)}</span></div>${k.ket ? `<div class="info-item"><span>${h(k.ket)}</span></div>` : ''}<div class="baris"><small>📅 ${tglPendek(k.tanggal)} · ke ${h(namaKas(k.tujuan))}</small><button class="tautan" data-a="admHapusMasuk" data-id="${h(k.id)}">Hapus</button></div></div>`).join('')}</div></section>` : ''}
      ${d.pindah.length ? `<section class="kartu"><h3>Pindah dana</h3><div class="daftar">${[...d.pindah].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).map((k) => `<div class="item-admin"><div class="baris atas-item"><strong class="nama-item">${h(namaKas(k.dari))} → ${h(namaKas(k.ke))}</strong><span class="nominal">${rp(k.nominal)}</span></div>${k.ket ? `<div class="info-item"><span>${h(k.ket)}</span></div>` : ''}<div class="baris"><small>📅 ${tglPendek(k.tanggal)}</small><button class="tautan" data-a="admHapusPindah" data-id="${h(k.id)}">Hapus</button></div></div>`).join('')}</div></section>` : ''}`;
  },

  member: () => `<label>Cari member<input type="search" id="cariMember" value="${h(A.cari)}" placeholder="Nama atau nomor WA"></label><section class="kartu daftar" id="daftarMember">${daftarMember()}</section>`,

  atur() {
    const a = A.data.pengaturan;
    const isian = (k, label) => `<label>${label}<input name="${k}" value="${h(a[k])}" ${k === 'SALDO_AWAL' ? 'inputmode="numeric"' : ''}></label>`;
    return `<section class="kartu"><div class="baris"><h2>Lokasi</h2><button class="btn garis kecil" data-a="admLokasi">+ Lokasi</button></div><div class="daftar">${A.data.lokasi.map((l) => `<div class="baris"><div><strong>${h(l.nama)}</strong> ${l.aktif ? '' : '<span class="lencana">Nonaktif</span>'}<br><small>${h(l.alamat || 'Alamat belum diisi')}</small></div><button class="btn garis kecil" data-a="admLokasi" data-id="${h(l.id)}">Ubah</button></div>`).join('')}</div></section>
      <section class="kartu"><div class="baris"><h2>Rekening Pembayaran</h2><button class="btn garis kecil" data-a="admRekening">+ Rekening</button></div><p class="redup">Tiap jadwal bisa memakai rekening yang berbeda (pilih di form jadwal).</p><div class="daftar">${A.data.rekening.map((r) => `<div class="baris"><div><strong>🏦 ${h(r.bank)} ${h(r.nomor)}</strong> ${r.utama ? '<span class="lencana hijau">Utama</span>' : r.aktif ? '' : '<span class="lencana">Nonaktif</span>'}<br><small>a.n. ${h(r.an)} · saldo awal ${rp(r.saldoAwal || 0)}</small></div><button class="btn garis kecil" data-a="admRekening" data-id="${h(r.id)}">Ubah</button></div>`).join('')}<div class="baris"><div><strong>💵 Cash di tangan admin</strong><br><small>saldo awal ${rp(saldoCash())}</small></div><button class="btn garis kecil" data-a="admRekening" data-id="CASH">Ubah</button></div></div></section>
      <form class="kartu" data-f="admAturan"><h2>Pendaftaran &amp; kontak</h2><br>${isian('KEBIJAKAN', 'Teks kotak centang sebelum kirim')}${isian('WA_ADMIN', 'Nomor WA admin (tombol Hubungi Admin & Lupa PIN)')}
      <button class="btn utama penuh">Simpan pengaturan</button></form>`;
  },
};

function tombolBayar(p) {
  const t = (status, label, kelas = 'polos') => `<button class="btn kecil ${kelas}" data-a="admStatus" data-id="${h(p.id)}" data-v="${status}">${label}</button>`;
  const bukti = p.adaBukti ? `<button class="btn kecil polos" data-a="admBukti" data-id="${h(p.id)}">Lihat bukti</button>` : '';
  const alih = `<button class="btn kecil garis" data-a="admAlihkan" data-id="${h(p.id)}">Alihkan slot</button>`;
  const isi = {
    'Menunggu Verifikasi': bukti + t('Lunas', 'Sahkan lunas', 'hijau') + t('Ditolak', 'Tolak', 'merah'),
    'Menunggu Pembayaran': t('Lunas', 'Bayar cash, lunas', 'hijau') + alih + t('Batal', 'Batalkan', 'merah'),
    'Waiting List': t('Menunggu Pembayaran', 'Beri slot & minta bayar', 'hijau') + t('Batal', 'Batalkan', 'merah'),
    'Ditolak': bukti + t('Lunas', 'Sahkan lunas') + t('Batal', 'Batalkan', 'merah'),
    'Lunas': bukti + alih + (p.adaBukti ? t('Ditolak', 'Tolak bukti', 'merah') : '') + t('Batal', 'Batalkan', 'merah'),
    'Batal': bukti,
  }[p.status];
  return isi ? `<div class="aksi">${isi}</div>` : '';
}

function daftarMember() {
  const q = A.cari.trim().toLowerCase();
  return A.data.member.filter((m) => !q || (m.nama + ' ' + m.lengkap + ' ' + m.wa).toLowerCase().includes(q))
    .map((m) => `<div class="baris item-admin"><div><div class="nama-level"><strong class="nama-item">${h(m.nama)}</strong><span class="lencana ${m.verif ? 'hijau' : 'kuning'}">${h(m.level)} ${m.verif ? '✓' : '· belum verifikasi'}</span></div>
      <div class="info-item"><span>ID ${h(m.id)}</span>${m.lengkap ? `<span>${h(m.lengkap)}</span>` : ''}${linkWa(m.wa)}</div></div><button class="btn garis kecil" data-a="admMember" data-id="${h(m.id)}">Kelola</button></div>`).join('') || '<p class="kosong">Member tidak ditemukan.</p>';
}

/** Saran kalimat untuk Catatan gaya main saat verifikasi pemain. Bahasa sehari-hari, singkat, tanpa titik di akhir. */
const SARAN_LEVEL = {
  Newbie: ['Baru belajar pukulan dasar', 'Pegangan raket masih perlu dibetulkan', 'Perlu banyak latihan rally santai', 'Cocok main bareng sesama Newbie atau Beginner'],
  Beginner: ['Servis dan rally pendek sudah lancar', 'Mulai paham aturan main ganda', 'Perlu latihan lob sampai ke belakang', 'Bisa naik ke Intermediate kalau rutin latihan'],
  Intermediate: ['Rally sudah stabil dan panjang', 'Variasi pukulan bagus (lob, dropshot, smash)', 'Smash perlu lebih konsisten', 'Bisa jadi pasangan pembimbing untuk Beginner'],
  Advance: ['Pukulan kuat dan terarah', 'Pandai membaca permainan lawan', 'Layak masuk tim inti sparing', 'Cocok jadi partner latihan pemain Intermediate'],
};
const SARAN_GAYA = [
  ['💪 Kelebihan pukulan', ['Smash kuat dan tajam', 'Lob sampai belakang dengan baik', 'Dropshot halus dan terarah', 'Netting rapi di depan net', 'Servis pendek konsisten', 'Pertahanan bagus, smash lawan sering kembali']],
  ['👟 Gerak & posisi', ['Footwork cepat dan lincah', 'Nyaman main di depan (net)', 'Nyaman main di belakang (penyerang)', 'Sudah paham rotasi posisi main ganda', 'Komunikasi dengan pasangan bagus']],
  ['🎯 Perlu dilatih', ['Servis masih sering nyangkut atau keluar', 'Pukulan backhand perlu dilatih', 'Footwork perlu dilatih', 'Posisi saat main ganda perlu dibiasakan', 'Stamina perlu ditingkatkan', 'Sering terburu-buru saat memukul']],
  ['😊 Sikap main', ['Semangat dan cepat belajar', 'Sportif dan ramah ke pasangan', 'Tenang saat poin kritis', 'Siap ikut sparing eksternal']],
];
const pisahCatatan = (teks) => String(teks || '').split(/\.\s*/).map((x) => x.trim()).filter(Boolean);
/** lipat = kelompok bisa dibuka-tutup (otomatis terbuka kalau ada kalimatnya yang sudah dipakai), supaya tombol Simpan tetap dekat. */
const grupSaran = (judul, isi, catatan, lipat) => {
  const ada = pisahCatatan(catatan), chip = `<div class="chip-saran">${isi.map((s) => `<button type="button" class="saran" data-a="admSaran" data-v="${h(s)}" aria-pressed="${ada.includes(s)}">${ada.includes(s) ? '✓ ' : '+ '}${h(s)}</button>`).join('')}</div>`;
  return lipat ? `<details class="grup-saran" ${isi.some((s) => ada.includes(s)) ? 'open' : ''}><summary>${h(judul)}</summary>${chip}</details>` : `<div class="grup-saran"><strong>${h(judul)}</strong>${chip}</div>`;
};

/**
 * Pilih member dengan mengetik nama atau nomor WA. Setelah dipilih, nomor, nama panggilan, dan level terisi dari data member
 * (tidak bisa diubah di sini). Kalau belum jadi member, kosongkan pencarian dan isi datanya: otomatis jadi member.
 * sesiId: member yang sudah terdaftar di jadwal itu ditandai dan tidak bisa dipilih.
 */
const KET_PM = 'Belum jadi member? Isi data di bawah, nanti otomatis jadi member.';
const pilihMember = (sesiId) => `<div class="pilih-member" data-sesi="${h(sesiId)}"><input type="hidden" name="memberId">
    <div class="pm-cari"><label>Cari member<input type="search" data-pm placeholder="Ketik nama atau nomor WA" autocomplete="off" aria-describedby="pmKet"></label><div class="pm-hasil" role="listbox" aria-label="Hasil pencarian member"></div></div>
    <div class="pm-dipilih" hidden></div><p class="redup pm-ket" id="pmKet">${KET_PM}</p>
    <label>Nomor WhatsApp<input name="wa" type="tel" inputmode="tel"></label><label>Nama panggilan<input name="nama" maxlength="40"></label>
    <label>Level<select name="level">${opsi(LEVEL_MAIN, 'Beginner')}</select></label></div>`;
function hasilPilihMember(input) {
  const kotak = input.closest('.pilih-member'), q = input.value.trim().toLowerCase(), angka = q.replace(/\D/g, '');
  const ada = new Set(A.data.peserta.filter((p) => p.sesiId === kotak.dataset.sesi && p.status !== 'Batal').map((p) => p.memberId));
  const cocok = !q ? [] : A.data.member.filter((m) => (m.nama + ' ' + m.lengkap).toLowerCase().includes(q) || (angka.length >= 3 && m.wa.includes(angka))).sort((a, b) => ada.has(a.id) - ada.has(b.id)).slice(0, 8);
  $('.pm-hasil', kotak).innerHTML = !q ? '' : cocok.map((m) => ada.has(m.id)
    ? `<div class="pm-opsi mati"><strong>${h(m.nama)}</strong><small>Sudah terdaftar di jadwal ini</small></div>`
    : `<button type="button" class="pm-opsi" role="option" data-a="admPilihMember" data-id="${h(m.id)}"><strong>${h(m.nama)}</strong><small>${m.lengkap ? h(m.lengkap) + ' · ' : ''}${h(m.wa)} · ${h(m.level)}</small></button>`).join('')
    || '<p class="redup">Tidak ketemu. Kalau belum jadi member, isi data di bawah.</p>';
}

// ----- Kas per rekening: rekening utama, rekening tambahan, dan cash di tangan admin -----
const angkaRp = (v) => Number(String(v || '0').replace(/\D/g, '')) || 0;
const saldoCash = () => angkaRp(A.data.pengaturan.SALDO_CASH);
const namaKas = (id) => { if (id === 'CASH') return 'Cash'; const r = A.data.rekening.find((x) => x.id === (id || 'UTAMA')); return r ? `${r.bank} ${r.nomor}` : id; };
const pilihanKas = () => [...A.data.rekening.map((r) => [r.id, `🏦 ${r.bank} ${r.nomor}`]), ['CASH', '💵 Cash']];
const isiSaldoAwal = (v) => `<label>Saldo awal (Rp)<input name="saldoAwal" inputmode="numeric" value="${h(v)}"></label><p class="redup">Isi saldo saat mulai dicatat di app ini, supaya saldo di laporan sama dengan mutasi bank.</p>`;
/** Rekening tiket lunas: rekening yang tercatat di tiket; tiket lama ikut rekening jadwalnya; bayar di tempat = cash. */
const kasTiket = (p) => p.metode === 'Cash' ? 'CASH' : p.rekeningId || A.data.jadwal.find((j) => j.id === p.sesiId)?.rekeningId || 'UTAMA';
function saldoKas() {
  const d = A.data, jum = (x) => x.reduce((a, b) => a + b.nominal, 0), lunas = d.peserta.filter((p) => p.status === 'Lunas');
  return [...d.rekening.map((r) => ({ id: r.id, nama: `🏦 ${r.bank} ${r.nomor}`, awal: r.saldoAwal || 0, aktif: r.aktif || r.utama })), { id: 'CASH', nama: '💵 Cash di tangan admin', awal: saldoCash(), aktif: true }].map((k) => {
    const masuk = jum(lunas.filter((p) => kasTiket(p) === k.id)) + jum((d.pemasukan || []).filter((x) => (x.tujuan || 'UTAMA') === k.id)), keluar = jum(d.pengeluaran.filter((x) => (x.sumber || 'UTAMA') === k.id));
    const pindahMasuk = jum(d.pindah.filter((x) => x.ke === k.id)), pindahKeluar = jum(d.pindah.filter((x) => x.dari === k.id));
    return { ...k, masuk, keluar, pindahMasuk, pindahKeluar, saldo: k.awal + masuk - keluar + pindahMasuk - pindahKeluar };
  }).filter((k) => k.aktif || k.saldo || k.masuk || k.keluar);
}
function kartuSaldo(kas) {
  const b = (label, n, kelas = '') => n ? `<div class="baris"><span>${label}</span><b class="${kelas}">${rp(n)}</b></div>` : '';
  return `<section class="kartu"><h3>Saldo per rekening</h3><div class="daftar saldo-kas">${kas.map((k) => `<div class="kas"><div class="baris"><strong>${h(k.nama)}</strong><b class="angka-kas${k.saldo < 0 ? ' minus' : ''}">${rp(k.saldo)}</b></div>
    ${b('Saldo awal', k.awal)}${b('Uang masuk (tiket & pemasukan lain)', k.masuk, 'plus')}${b('Pengeluaran', k.keluar, 'minus')}${b('Pindah masuk', k.pindahMasuk, 'plus')}${b('Pindah keluar', k.pindahKeluar, 'minus')}</div>`).join('')}</div></section>`;
}

function formJadwal(j, judul) {
  const rekening = A.data.rekening.filter((r) => r.aktif || r.id === j.rekeningId);
  const lokasi = A.data.lokasi.filter((l) => l.aktif || l.id === j.lokasiId);
  bukaDialog(`<form data-f="admJadwal" data-id="${h(j.id || '')}"><h2>${judul}</h2><br>
    <label>Judul<input name="judul" required maxlength="80" value="${h(j.judul)}"></label>
    <label>Tanggal<input name="tanggal" type="date" required value="${h(j.tanggal)}"></label>
    <div class="grid2"><label>Mulai<input name="mulai" type="time" required value="${h(j.mulai)}"></label><label>Selesai<input name="selesai" type="time" required value="${h(j.selesai)}"></label></div>
    <label>Lokasi<select name="lokasiId" required>${opsi(lokasi.map((l) => [l.id, l.nama]), j.lokasiId)}</select></label><p class="redup">Lokasi baru ditambah di tab Lokasi &amp; Pengaturan.</p>
    <div class="grid2"><label>Jumlah lapangan<input name="lapangan" type="number" min="1" max="12" required value="${h(j.lapangan)}"></label><label>Kuota peserta<input name="kuota" type="number" min="1" required value="${h(j.kuota)}"></label>
    <label>HTM (Rp)<input name="htm" type="number" min="0" required value="${h(j.htm)}"></label></div>
    <label>Rekening tujuan transfer<select name="rekeningId">${opsi(rekening.map((r) => [r.id, `${r.bank} ${r.nomor} (a.n. ${r.an})${r.utama ? ' · utama' : ''}`]), j.rekeningId || 'UTAMA')}</select></label><p class="redup">Rekening baru ditambah di menu Pengaturan.</p>
    <label>PIC<input name="pic" maxlength="60" value="${h(j.pic)}"></label><label>Status<select name="status">${opsi(['Buka', 'Tutup', 'Selesai'], j.status)}</select></label>
    <label>Catatan untuk peserta<textarea name="catatan" rows="2" maxlength="300">${h(j.catatan)}</textarea></label><button class="btn utama penuh">Simpan jadwal</button></form>`);
}

/** Panduan admin & PIC: hanya tampil di Panel Admin setelah masuk PIN. */
Object.assign(KLIK, {
  admTutorial: () => bukaPanduan('admin'),
  async adminBuka() { A.kembali = ''; S.hal = 'admin'; gambar(); window.scrollTo(0, 0); if (tokenAdmin) { await muatAdmin(); gambar(); } },
  admKeluar() { const diRotasi = S.hal === 'rotasi'; adminKeluar(); if (!diRotasi) ke('jadwal'); },
  admTab(b) { A.tab = b.dataset.id; gambar(); },
  admMuat: (b) => kerjakan(b, async () => { await muatAdmin(); gambar(); toast('Data terbaru sudah dimuat.'); }),
  admBukti: (b) => kerjakan(b, async () => {
    const p = A.data.peserta.find((x) => x.id === b.dataset.id);
    const r = await apiAdmin('adminBukti', { tiketId: p.id });
    bukaDialog(`<h2>${h(p.nama)} · ${rp(p.nominal)}</h2><p class="redup">Cek nominal, rekening tujuan, dan mutasi bank sebelum mengesahkan.</p><img class="bukti" src="${h(r.gambar)}" alt="Bukti transfer ${h(p.nama)}">${tombolBayar({ ...p, adaBukti: false })}`);
  }),
  admStatus(b) {
    const { id, v } = b.dataset, p = A.data.peserta.find((x) => x.id === id);
    if (v === 'Ditolak' || v === 'Batal') {
      return bukaDialog(`<form data-f="admTolak" data-id="${h(id)}" data-v="${v}"><h2>${v === 'Batal' ? 'Batalkan' : 'Tolak'} ${h(p.nama)}?</h2><p>${v === 'Batal' ? 'Slotnya dilepas' + (p.status === 'Lunas' ? ' dan uangnya keluar dari pemasukan. Kalau uang tidak dikembalikan, biarkan statusnya Lunas.' : '.') : 'Slotnya dilepas. Peserta melihat alasan ini dan bisa mengirim bukti baru selama slot masih ada.'}</p>
        <label>Alasan<input name="catatan" ${v === 'Ditolak' ? 'required' : ''} maxlength="200" placeholder="Misal: nominal kurang Rp 5.000"></label><button class="btn utama merah penuh">${v === 'Batal' ? 'Ya, batalkan' : 'Tolak bukti'}</button></form>`);
    }
    return kerjakan(b, () => ubahAdmin('adminStatus', { tiketId: id, status: v, metode: p.status === 'Menunggu Pembayaran' ? 'Cash' : '' }, v === 'Lunas' ? `${p.nama} sudah lunas.` : `Slot diberikan. Kabari ${p.nama} lewat WA ya.`));
  },
  admHadir: (b) => kerjakan(b, () => ubahAdmin('adminCheckin', { tiketId: b.dataset.id, hadir: !!b.dataset.v })),
  admTambah() {
    bukaDialog(`<form data-f="admTambah"><h2>Tambah peserta</h2><p class="redup">Langsung tercatat lunas di ${h(namaSesi(A.sesi))}.</p>
      ${pilihMember(A.sesi)}
      <label>Bayar pakai<select name="metode">${opsi(['Cash', 'Transfer'], 'Cash')}</select></label>
      <label class="cek"><input type="checkbox" name="hadir" value="1" checked><span>Sudah hadir di lapangan</span></label><button class="btn utama penuh">Tambah &amp; tandai lunas</button></form>`);
    $('#dialog [data-pm]').focus();
  },
  /** Alihkan slot ke teman pengganti: tanpa refund, pembayaran dan bukti tetap di tiket yang sama. */
  admAlihkan(b) {
    const p = A.data.peserta.find((x) => x.id === b.dataset.id);
    bukaDialog(`<form data-f="admAlihkan" data-id="${h(p.id)}"><h2>Alihkan slot Kak ${h(p.nama)}</h2>
      <p class="redup">${h(namaSesi(p.sesiId))} · ${h(p.status)} · tiket ${h(p.id)}</p>
      <div class="info">Slot dan pembayarannya pindah ke teman pengganti. Tidak ada refund, uang tetap tercatat di jadwal ini.</div>
      ${pilihMember(p.sesiId)}<button class="btn utama penuh">Alihkan slot</button></form>`);
    $('#dialog [data-pm]').focus();
  },
  admPilihMember(b) {
    const m = A.data.member.find((x) => x.id === b.dataset.id), f = b.closest('form');
    f.memberId.value = m.id; f.wa.value = m.wa; f.nama.value = m.nama; f.level.value = LEVEL_MAIN.includes(m.level) ? m.level : 'Beginner';
    f.wa.readOnly = f.nama.readOnly = true; f.level.disabled = true;
    $('.pm-cari', f).hidden = true;
    $('.pm-dipilih', f).innerHTML = `<span>✓ <strong>${h(m.nama)}</strong> <small>${h(m.id)}${m.lengkap ? ` · ${h(m.lengkap)}` : ''}</small></span><button type="button" class="btn polos kecil" data-a="admGantiMember">Ganti</button>`;
    $('.pm-dipilih', f).hidden = false;
    $('.pm-ket', f).textContent = 'Data diambil dari data member terakhir.';
  },
  admGantiMember(b) {
    const f = b.closest('form');
    f.memberId.value = ''; f.wa.value = ''; f.nama.value = ''; f.level.value = 'Beginner';
    f.wa.readOnly = f.nama.readOnly = false; f.level.disabled = false;
    $('.pm-dipilih', f).hidden = true; $('.pm-cari', f).hidden = false;
    $('.pm-ket', f).textContent = KET_PM;
    const c = $('[data-pm]', f); c.value = ''; $('.pm-hasil', f).innerHTML = ''; c.focus();
  },
  admJadwal(b) {
    const j = A.data.jadwal.find((x) => x.id === b.dataset.id);
    formJadwal(j || { judul: 'Mabar', lapangan: 2, kuota: 30, htm: 25000, mulai: '19:00', selesai: '21:00', status: 'Buka' }, j ? 'Ubah jadwal' : 'Buat jadwal');
  },
  admSalinJadwal(b) {
    const j = A.data.jadwal.find((x) => x.id === b.dataset.id), d = tglObj(j.tanggal);
    d.setDate(d.getDate() + 7);
    formJadwal({ ...j, id: '', tanggal: d.toLocaleDateString('sv-SE'), status: 'Buka' }, 'Duplikat jadwal');
  },
  admRekening(b) {
    if (b.dataset.id === 'CASH') return bukaDialog(`<form data-f="admRekening" data-id="CASH"><h2>Cash di tangan admin</h2><p class="redup">Uang tunai dari peserta yang bayar di tempat, dan untuk belanja kecil.</p>${isiSaldoAwal(saldoCash())}<button class="btn utama penuh">Simpan</button></form>`);
    const r = A.data.rekening.find((x) => x.id === b.dataset.id) || { aktif: true };
    bukaDialog(`<form data-f="admRekening" data-id="${h(r.id || '')}"><h2>${r.id ? 'Ubah' : 'Tambah'} rekening${r.utama ? ' utama' : ''}</h2><br>
      <label>Nama bank<input name="bank" required maxlength="60" placeholder="Misal: BCA" value="${h(r.bank)}"></label>
      <label>Nomor rekening<input name="nomor" required inputmode="numeric" maxlength="40" value="${h(r.nomor)}"></label>
      <label>Atas nama<input name="an" required maxlength="80" value="${h(r.an)}"></label>
      ${isiSaldoAwal(r.saldoAwal || 0)}
      ${r.utama ? '<p class="redup">Rekening utama dipakai jadwal yang belum memilih rekening.</p>' : `<label class="cek"><input type="checkbox" name="aktif" value="1" ${r.aktif ? 'checked' : ''}><span>Bisa dipilih untuk jadwal</span></label>`}
      <button class="btn utama penuh">Simpan rekening</button></form>`);
  },
  admLokasi(b) {
    const l = A.data.lokasi.find((x) => x.id === b.dataset.id) || { aktif: true };
    bukaDialog(`<form data-f="admLokasi" data-id="${h(l.id || '')}"><h2>${l.id ? 'Ubah' : 'Tambah'} lokasi</h2><br><label>Nama lapangan / GOR<input name="nama" required maxlength="80" value="${h(l.nama)}"></label>
      <label>Alamat<input name="alamat" maxlength="200" value="${h(l.alamat)}"></label><label>Link Google Maps<input name="maps" type="url" placeholder="https://maps.app.goo.gl/..." value="${h(l.maps)}"></label>
      <label class="cek"><input type="checkbox" name="aktif" value="1" ${l.aktif ? 'checked' : ''}><span>Bisa dipilih untuk jadwal baru</span></label><button class="btn utama penuh">Simpan lokasi</button></form>`);
  },
  admKeluarUang() {
    bukaDialog(`<form data-f="admUang"><h2>Catat pengeluaran</h2><br><label>Tanggal<input name="tanggal" type="date" required value="${new Date().toLocaleDateString('sv-SE')}"></label>
      <label>Jadwal<select name="sesiId">${opsi([['', 'Umum, bukan untuk satu jadwal'], ...A.data.jadwal.map((j) => [j.id, namaSesi(j.id)])], A.sesi)}</select></label>
      <label>Kategori<select name="kategori">${opsi(['Sewa Lapangan', 'Shuttlecock', 'Air Mineral', 'Refund', 'Lainnya'])}</select></label><label>Nominal (Rp)<input name="nominal" type="number" min="1" required></label>
      <label>Dibayar dari<select name="sumber">${opsi(pilihanKas(), 'UTAMA')}</select></label>
      <label>Keterangan<input name="ket" maxlength="200"></label><button class="btn utama penuh">Simpan pengeluaran</button></form>`);
  },
  admPindahDana() {
    const k = pilihanKas();
    bukaDialog(`<form data-f="admPindah"><h2>Pindah dana</h2><p class="redup">Misal setor cash ke rekening, atau pindah uang antar rekening. Tidak dihitung pemasukan atau pengeluaran.</p>
      <label>Tanggal<input name="tanggal" type="date" required value="${new Date().toLocaleDateString('sv-SE')}"></label>
      <label>Dari<select name="dari">${opsi(k, 'CASH')}</select></label><label>Ke<select name="ke">${opsi(k, 'UTAMA')}</select></label>
      <label>Nominal (Rp)<input name="nominal" type="number" min="1" required></label><label>Keterangan<input name="ket" maxlength="200" placeholder="Misal: setor cash mabar Sabtu"></label>
      <button class="btn utama penuh">Simpan pindah dana</button></form>`);
  },
  admHapusPindah(b) {
    const k = A.data.pindah.find((x) => x.id === b.dataset.id);
    if (confirm(`Hapus pindah dana ${namaKas(k.dari)} → ${namaKas(k.ke)} ${rp(k.nominal)}?`)) return kerjakan(b, () => ubahAdmin('adminHapusPindah', { id: k.id }, 'Pindah dana dihapus.'));
  },
  admHapusUang(b) {
    const k = A.data.pengeluaran.find((x) => x.id === b.dataset.id);
    if (confirm(`Hapus pengeluaran ${k.kategori} ${rp(k.nominal)}?`)) return kerjakan(b, () => ubahAdmin('adminHapusPengeluaran', { id: k.id }, 'Pengeluaran dihapus.'));
  },
  /** Saran kalimat: ketuk untuk menambahkan ke Catatan gaya main, ketuk lagi untuk menghapus. */
  admSaran(b) {
    const t = $('#catatanGaya'), s = b.dataset.v, isi = pisahCatatan(t.value), ada = isi.includes(s);
    const baru = (ada ? isi.filter((x) => x !== s) : [...isi, s]).map((x) => x + '.').join(' ');
    if (baru.length > 300) return toast('Catatan sudah penuh (maksimal 300 huruf).');
    t.value = baru;
    b.setAttribute('aria-pressed', String(!ada)); b.textContent = (ada ? '+ ' : '✓ ') + s;
  },
  admMember(b) {
    const m = A.data.member.find((x) => x.id === b.dataset.id);
    bukaDialog(`<form data-f="admSkill" data-id="${h(m.id)}"><h2>${h(m.nama)}</h2><p class="redup">${h(m.lengkap)} · ${h(m.wa)}</p><label>Level terverifikasi<select name="level" data-c="admSaranLevel">${opsi(LEVEL_MAIN, m.level)}</select></label>
      <label>Prioritas sparing<select name="sparing">${opsi(denganNilai([['', 'Belum ditentukan'], 'Tim Inti Sparing', 'Cadangan'], m.sparing), m.sparing)}</select></label>
      <label>Catatan gaya main<textarea name="gaya" id="catatanGaya" rows="4" maxlength="300">${h(m.gaya)}</textarea></label>
      <div class="saran-gaya"><p class="redup">Ketuk kalimat untuk menambahkan ke catatan, ketuk lagi untuk menghapus.</p><div id="saranLevel">${grupSaran('Sesuai level ' + (m.level || LEVEL_MAIN[0]), SARAN_LEVEL[m.level] || SARAN_LEVEL.Newbie, m.gaya)}</div>
      ${SARAN_GAYA.map(([judul, isi]) => grupSaran(judul, isi, m.gaya, true)).join('')}</div>
      <button class="btn utama penuh">Simpan verifikasi</button></form>
      <div class="pin-member"><strong>PIN profil member</strong><p class="redup">${m.adaPin ? 'Sudah punya PIN. Kalau dia lupa PIN, reset di sini lalu minta dia membuat PIN baru di menu Profil.' : 'Belum punya PIN. Member membuatnya sendiri saat pertama buka Profil.'}</p>
      ${m.adaPin ? `<button type="button" class="btn merah penuh" data-a="admResetPin" data-id="${h(m.id)}">Reset PIN</button>` : ''}</div>`);
  },
  admResetPin(b) {
    const m = A.data.member.find((x) => x.id === b.dataset.id);
    if (confirm(`Reset PIN profil ${m.nama}? Dia perlu membuat PIN baru saat buka Profil.`)) return kerjakan(b, () => ubahAdmin('adminResetPin', { memberId: m.id }, 'PIN sudah di-reset.'));
  },
});

Object.assign(KIRIM, {
  async adminMasuk(f) {
    // Data Panel Admin ikut dikirim bersama login (sekali jalan ke server), kecuali PIC masuk dari halaman Antrean.
    // perangkat: tanda HP ini pernah berhasil masuk (bukan PIN), supaya salah PIN orang lain tidak ikut mengunci HP ini.
    const r = await api('adminLogin', { pin: f.pin, data: !A.kembali, perangkat: simpanan.get('perangkat', '') });
    tokenAdmin = r.token;
    if (r.perangkat) simpanan.set('perangkat', r.perangkat);
    lupakanData();
    sessionStorage.setItem('pbbl_admin', tokenAdmin);
    if (A.kembali) { await ke(A.kembali); return; }
    if (r.data) pakaiDataAdmin(r.data); else await muatAdmin();
    gambar();
  },
  admTolak: (f, el) => ubahAdmin('adminStatus', { tiketId: el.dataset.id, status: el.dataset.v, catatan: f.catatan }, 'Status sudah diperbarui.'),
  admTambah: (f) => ubahAdmin('adminTambahPeserta', { ...f, sesiId: A.sesi }, 'Peserta ditambahkan.'),
  admJadwal: (f, el) => ubahAdmin('adminJadwal', { ...f, id: el.dataset.id }, 'Jadwal tersimpan.'),
  admLokasi: (f, el) => ubahAdmin('adminLokasi', { ...f, id: el.dataset.id }, 'Lokasi tersimpan.'),
  admRekening: (f, el) => ubahAdmin('adminRekening', { ...f, id: el.dataset.id }, 'Rekening tersimpan.'),
  admPindah: (f) => ubahAdmin('adminPindahDana', f, 'Pindah dana tercatat.'),
  async admAlihkan(f, el) { const r = await ubahAdmin('adminAlihkan', { ...f, tiketId: el.dataset.id }); toast(`Slot Kak ${r.dari} sudah dialihkan ke Kak ${r.ke}.`); },
  admUang: (f) => ubahAdmin('adminPengeluaran', f, 'Pengeluaran tercatat.'),
  admSkill: (f, el) => ubahAdmin('adminSkill', { ...f, memberId: el.dataset.id }, 'Verifikasi tersimpan.'),
  admAturan: (f) => ubahAdmin('adminPengaturan', { isi: f }, 'Pengaturan tersimpan.'),
});

Object.assign(UBAH, {
  admSesi(el) { A.sesi = el.value; gambar(); },
  admFilter(el) { A.filter = el.value; gambar(); },
  admSaranLevel(el) { $('#saranLevel').innerHTML = grupSaran('Sesuai level ' + el.value, SARAN_LEVEL[el.value] || [], $('#catatanGaya').value); },
});

document.addEventListener('input', (e) => {
  if (e.target.matches('[data-pm]')) return hasilPilihMember(e.target);
  if (e.target.id !== 'cariMember') return;
  A.cari = e.target.value;
  $('#daftarMember').innerHTML = daftarMember();
});
