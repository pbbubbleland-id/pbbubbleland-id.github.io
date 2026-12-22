'use strict';
// Panel admin / PIC. Semua izin dicek di server, file ini hanya tampilannya.

const A = { data: null, tab: 'bayar', sesi: '', filter: 'Menunggu Verifikasi', cari: '', kembali: '' };
let tokenAdmin = sessionStorage.getItem('pbbl_admin') || '';

const TAB = [['bayar', 'Pembayaran'], ['peserta', 'Peserta'], ['jadwal', 'Jadwal'], ['uang', 'Keuangan'], ['member', 'Member'], ['atur', 'Lokasi & Pengaturan']];
const LEVEL_MAIN = ['Newbie', 'Beginner', 'Intermediate', 'Advance'];
const PAKAI_SLOT = ['Menunggu Verifikasi', 'Lunas', 'Menunggu Pembayaran'];

const apiAdmin = (aksi, data) => api(aksi, data, tokenAdmin);
function adminKeluar() { tokenAdmin = ''; sessionStorage.removeItem('pbbl_admin'); localStorage.removeItem('pbbl_pic'); A.data = null; lupakanData(); tutupDialog(); if (S.hal === 'admin') gambar(); if (S.hal === 'rotasi') ke('rotasi'); }

async function muatAdmin() {
  A.data = await apiAdmin('adminData');
  if (!A.data.jadwal.some((j) => j.id === A.sesi)) {
    // Utamakan jadwal terdekat yang belum selesai.
    const aktif = A.data.jadwal.filter((j) => j.status !== 'Selesai');
    A.sesi = (aktif[aktif.length - 1] || A.data.jadwal[0])?.id || '';
  }
}
/** Kirim perubahan, ambil ulang data dari server, baru tampilkan pesan berhasil. */
async function ubahAdmin(aksi, data, pesan) {
  const r = await apiAdmin(aksi, data);
  tutupDialog();
  await (S.hal === 'rotasi' ? muatRotasi() : muatAdmin());
  gambar();
  if (pesan) toast(pesan);
  return r;
}

const sesiAktif = () => A.data.jadwal.find((j) => j.id === A.sesi);
const namaSesi = (id) => { const j = A.data.jadwal.find((x) => x.id === id); return j ? `${tglPendek(j.tanggal)} · ${j.judul}` : id || '-'; };
const pilihSesi = () => `<label>Jadwal<select data-c="admSesi">${opsi(A.data.jadwal.map((j) => [j.id, namaSesi(j.id) + (j.status === 'Buka' ? '' : ` (${j.status})`)]), A.sesi)}</select></label>`;
const linkWa = (wa, teks) => (wa ? `<a href="https://wa.me/62${h(wa.slice(1))}${teks ? '?text=' + encodeURIComponent(teks) : ''}" target="_blank" rel="noopener">WA</a>` : '');

function halAdmin() {
  if (!tokenAdmin) return `<button class="tautan" data-a="ke" data-id="${h(A.kembali || 'jadwal')}">← Kembali</button><form class="kartu" data-f="adminMasuk"><h1>Masuk admin / PIC</h1><br>
    <label>PIN admin<input name="pin" class="pin" type="password" inputmode="numeric" maxlength="12" required autocomplete="current-password"></label><button class="btn utama penuh">Masuk</button></form>`;
  const nunggu = A.data?.peserta.filter((p) => p.status === 'Menunggu Verifikasi').length;
  return `<div class="judul baris"><h1>Panel admin</h1><div class="aksi" style="margin:0"><button class="btn kecil" data-a="ke" data-id="rotasi">Antrean &amp; Rotasi</button><button class="btn polos kecil" data-a="admMuat">Muat ulang</button><button class="btn polos kecil" data-a="admKeluar">Keluar</button></div></div>
    <div class="pil">${TAB.map(([id, n]) => `<button data-a="admTab" data-id="${id}" ${A.tab === id ? 'aria-current="true"' : ''}>${n}${id === 'bayar' && nunggu ? ` (${nunggu})` : ''}</button>`).join('')}</div>
    ${A.data ? ISI_ADMIN[A.tab]() : kosong('Memuat data...')}`;
}

const perluJadwal = () => `<div class="kartu kosong"><p>Belum ada jadwal.</p><button class="btn utama" data-a="admJadwal">Buat jadwal pertama</button></div>`;

const ISI_ADMIN = {
  bayar() {
    const pilihan = ['Menunggu Verifikasi', 'Menunggu Pembayaran', 'Waiting List', 'Ditolak', 'Lunas', 'Batal'];
    const daftar = A.data.peserta.filter((p) => p.status === A.filter);
    if (A.filter !== 'Waiting List') daftar.reverse(); // waiting list tetap urut siapa duluan
    return `<label>Status<select data-c="admFilter">${opsi(pilihan.map((s) => [s, `${s} (${A.data.peserta.filter((p) => p.status === s).length})`]), A.filter)}</select></label>
      <section class="kartu daftar">${daftar.map((p) => `<div><div class="baris"><div><strong>${h(p.nama)}</strong> <small>${h(p.id)} ${linkWa(p.wa)}</small><br><small>${h(namaSesi(p.sesiId))}</small>${p.catatan ? `<br><small>${h(p.catatan)}</small>` : ''}</div><div style="text-align:right"><strong>${rp(p.nominal)}</strong><br><small>${h(p.metode)}</small></div></div>${tombolBayar(p)}</div>`).join('') || `<p class="kosong">Tidak ada data dengan status ini.</p>`}</section>`;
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
      <button class="btn penuh" data-a="admTambah">+ Tambah peserta (bayar di tempat)</button><br><br>
      <section class="kartu daftar">${ikut.map((p) => `<div class="baris"><div><strong>${h(p.nama)}</strong> <small>${h(p.level)} ${linkWa(p.wa)}</small><br>${p.status === 'Lunas' ? `<small>${p.main} game</small>` : lencana(p.status)}</div>
        ${p.status === 'Lunas' ? `<button class="btn kecil ${p.hadir ? 'hijau' : 'polos'}" data-a="admHadir" data-id="${h(p.id)}" data-v="${p.hadir ? '' : '1'}">${p.hadir ? 'Hadir' : 'Check-in'}</button>` : ''}</div>`).join('') || '<p class="kosong">Belum ada peserta.</p>'}</section>`;
  },

  jadwal: () => `<button class="btn utama penuh" data-a="admJadwal">+ Buat jadwal</button><br><br>${A.data.jadwal.map((j) => `<article class="kartu tiket">${kartuTanggal(j)}<div class="isi"><div class="baris"><h3>${h(j.judul)}</h3><span class="lencana ${j.status === 'Buka' ? 'hijau' : ''}">${h(j.status)}</span></div>${rincianSesi(j)}
      <p>${rp(j.htm)} · terisi ${j.terisi} / ${j.kuota}</p><div class="aksi"><button class="btn polos kecil" data-a="admJadwal" data-id="${h(j.id)}">Ubah</button><button class="btn polos kecil" data-a="admSalinJadwal" data-id="${h(j.id)}">Duplikat minggu depan</button></div></div></article>`).join('')}`,

  uang() {
    const d = A.data, awal = Number((d.pengaturan.SALDO_AWAL || '0').replace(/\D/g, ''));
    const lunas = d.peserta.filter((p) => p.status === 'Lunas');
    const jum = (x) => x.reduce((a, b) => a + b.nominal, 0);
    const masuk = jum(lunas), keluarUang = jum(d.pengeluaran), tunggu = jum(d.peserta.filter((p) => p.status === 'Menunggu Verifikasi'));
    const bulan = [...new Set([...lunas.map((p) => p.lunasPada.slice(0, 7)), ...d.pengeluaran.map((k) => k.tanggal.slice(0, 7))])].filter(Boolean).sort().reverse();
    const namaBulan = (b) => tglObj(b + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const tabel = (judul, baris) => `<section class="kartu"><h3>${judul}</h3><div class="gulir"><table><thead><tr><th></th><th>Masuk</th><th>Keluar</th><th>Selisih</th></tr></thead><tbody>${baris.map(([n, m, k]) => `<tr><td>${h(n)}</td><td class="plus">${rp(m)}</td><td class="minus">${rp(k)}</td><td><strong>${rp(m - k)}</strong></td></tr>`).join('')}</tbody></table></div></section>`;
    return `<div class="uang"><div class="kartu"><small>Saldo kas</small><span class="angka">${rp(awal + masuk - keluarUang)}</span></div><div class="kartu"><small>Pemasukan</small><span class="angka plus">${rp(masuk)}</span></div>
        <div class="kartu"><small>Pengeluaran</small><span class="angka minus">${rp(keluarUang)}</span></div><div class="kartu"><small>Belum diverifikasi</small><span class="angka">${rp(tunggu)}</span></div></div>
      <button class="btn utama penuh" data-a="admKeluarUang">+ Catat pengeluaran</button><br><br>
      ${bulan.length ? tabel('Per bulan', bulan.map((b) => [namaBulan(b), jum(lunas.filter((p) => p.lunasPada.startsWith(b))), jum(d.pengeluaran.filter((k) => k.tanggal.startsWith(b)))])) : ''}
      ${d.jadwal.length ? tabel('Per jadwal', d.jadwal.map((j) => [namaSesi(j.id), jum(lunas.filter((p) => p.sesiId === j.id)), jum(d.pengeluaran.filter((k) => k.sesiId === j.id))])) : ''}
      <section class="kartu"><h3>Daftar pengeluaran</h3><div class="daftar">${[...d.pengeluaran].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).map((k) => `<div class="baris"><div><strong>${h(k.kategori)}</strong> ${h(k.ket)}<br><small>${tglPendek(k.tanggal)}${k.sesiId ? ' · ' + h(namaSesi(k.sesiId)) : ''}</small></div><div style="text-align:right">${rp(k.nominal)}<br><button class="tautan" data-a="admHapusUang" data-id="${h(k.id)}">Hapus</button></div></div>`).join('') || '<p class="redup">Belum ada pengeluaran.</p>'}</div></section>`;
  },

  member: () => `<label>Cari member<input type="search" id="cariMember" value="${h(A.cari)}" placeholder="Nama atau nomor WA"></label><section class="kartu daftar" id="daftarMember">${daftarMember()}</section>`,

  atur() {
    const a = A.data.pengaturan;
    const isian = (k, label) => `<label>${label}<input name="${k}" value="${h(a[k])}" ${k === 'SALDO_AWAL' ? 'inputmode="numeric"' : ''}></label>`;
    return `<section class="kartu"><div class="baris"><h2>Lokasi</h2><button class="btn kecil" data-a="admLokasi">+ Lokasi</button></div><div class="daftar">${A.data.lokasi.map((l) => `<div class="baris"><div><strong>${h(l.nama)}</strong> ${l.aktif ? '' : '<span class="lencana">Nonaktif</span>'}<br><small>${h(l.alamat || 'Alamat belum diisi')}</small></div><button class="btn polos kecil" data-a="admLokasi" data-id="${h(l.id)}">Ubah</button></div>`).join('')}</div></section>
      <form class="kartu" data-f="admAturan"><h2>Pembayaran</h2><br>${isian('BANK_NAMA', 'Nama bank')}${isian('BANK_REKENING', 'Nomor rekening')}${isian('BANK_ATAS_NAMA', 'Atas nama')}${isian('SALDO_AWAL', 'Saldo kas awal (Rp)')}${isian('KEBIJAKAN', 'Teks kotak centang sebelum kirim')}${isian('WA_ADMIN', 'Nomor WA admin (tombol Hubungi Admin & Lupa PIN)')}
      <button class="btn utama penuh">Simpan pengaturan</button></form>`;
  },
};

function tombolBayar(p) {
  const t = (status, label, kelas = 'polos') => `<button class="btn kecil ${kelas}" data-a="admStatus" data-id="${h(p.id)}" data-v="${status}">${label}</button>`;
  const bukti = p.adaBukti ? `<button class="btn kecil polos" data-a="admBukti" data-id="${h(p.id)}">Lihat bukti</button>` : '';
  const isi = {
    'Menunggu Verifikasi': bukti + t('Lunas', 'Sahkan lunas', 'hijau') + t('Ditolak', 'Tolak', 'merah'),
    'Menunggu Pembayaran': t('Lunas', 'Bayar cash, lunas', 'hijau') + t('Batal', 'Batalkan', 'merah'),
    'Waiting List': t('Menunggu Pembayaran', 'Beri slot & minta bayar', 'hijau') + t('Batal', 'Batalkan', 'merah'),
    'Ditolak': bukti + t('Lunas', 'Sahkan lunas') + t('Batal', 'Batalkan', 'merah'),
    'Lunas': bukti + t('Batal', 'Batalkan', 'merah'),
    'Batal': bukti,
  }[p.status];
  return isi ? `<div class="aksi">${isi}</div>` : '';
}

function daftarMember() {
  const q = A.cari.trim().toLowerCase();
  return A.data.member.filter((m) => !q || (m.nama + ' ' + m.lengkap + ' ' + m.wa).toLowerCase().includes(q))
    .map((m) => `<div class="baris"><div><strong>${h(m.nama)}</strong> <small>${h(m.id)} · ${h(m.lengkap)} ${linkWa(m.wa)}</small><br><span class="lencana ${m.verif ? 'hijau' : ''}">${h(m.level)}${m.verif ? ' ✓' : ''}</span></div><button class="btn polos kecil" data-a="admMember" data-id="${h(m.id)}">Kelola</button></div>`).join('') || '<p class="kosong">Member tidak ditemukan.</p>';
}

function formJadwal(j, judul) {
  const lokasi = A.data.lokasi.filter((l) => l.aktif || l.id === j.lokasiId);
  bukaDialog(`<form data-f="admJadwal" data-id="${h(j.id || '')}"><h2>${judul}</h2><br>
    <label>Judul<input name="judul" required maxlength="80" value="${h(j.judul)}"></label>
    <label>Tanggal<input name="tanggal" type="date" required value="${h(j.tanggal)}"></label>
    <div class="grid2"><label>Mulai<input name="mulai" type="time" required value="${h(j.mulai)}"></label><label>Selesai<input name="selesai" type="time" required value="${h(j.selesai)}"></label></div>
    <label>Lokasi<select name="lokasiId" required>${opsi(lokasi.map((l) => [l.id, l.nama]), j.lokasiId)}</select></label><p class="redup">Lokasi baru ditambah di tab Lokasi &amp; Pengaturan.</p>
    <div class="grid2"><label>Jumlah lapangan<input name="lapangan" type="number" min="1" max="12" required value="${h(j.lapangan)}"></label><label>Kuota peserta<input name="kuota" type="number" min="1" required value="${h(j.kuota)}"></label>
    <label>HTM (Rp)<input name="htm" type="number" min="0" required value="${h(j.htm)}"></label></div>
    <label>PIC<input name="pic" maxlength="60" value="${h(j.pic)}"></label><label>Status<select name="status">${opsi(['Buka', 'Tutup', 'Selesai'], j.status)}</select></label>
    <label>Catatan untuk peserta<textarea name="catatan" rows="2" maxlength="300">${h(j.catatan)}</textarea></label><button class="btn utama penuh">Simpan jadwal</button></form>`);
}

Object.assign(KLIK, {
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
    const ada = A.data.peserta.filter((p) => p.sesiId === A.sesi && p.status !== 'Batal').map((p) => p.memberId);
    bukaDialog(`<form data-f="admTambah"><h2>Tambah peserta</h2><p class="redup">Langsung tercatat lunas di ${h(namaSesi(A.sesi))}.</p>
      <label>Member<select name="memberId">${opsi([['', 'Belum terdaftar (isi di bawah)'], ...A.data.member.filter((m) => !ada.includes(m.id)).map((m) => [m.id, `${m.nama}${m.lengkap ? ` (${m.lengkap})` : ''}`])], '')}</select></label>
      <p class="redup">Kalau belum terdaftar, isi data ini dan dia otomatis jadi member.</p><label>Nomor WhatsApp<input name="wa" type="tel" inputmode="tel"></label><label>Nama panggilan<input name="nama" maxlength="40"></label>
      <div class="grid2"><label>Level<select name="level">${opsi(LEVEL_MAIN, 'Beginner')}</select></label><label>Bayar pakai<select name="metode">${opsi(['Cash', 'Transfer'], 'Cash')}</select></label></div>
      <label class="cek"><input type="checkbox" name="hadir" value="1" checked><span>Sudah hadir di lapangan</span></label><button class="btn utama penuh">Tambah &amp; tandai lunas</button></form>`);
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
      <label>Keterangan<input name="ket" maxlength="200"></label><button class="btn utama penuh">Simpan pengeluaran</button></form>`);
  },
  admHapusUang(b) {
    const k = A.data.pengeluaran.find((x) => x.id === b.dataset.id);
    if (confirm(`Hapus pengeluaran ${k.kategori} ${rp(k.nominal)}?`)) return kerjakan(b, () => ubahAdmin('adminHapusPengeluaran', { id: k.id }, 'Pengeluaran dihapus.'));
  },
  admMember(b) {
    const m = A.data.member.find((x) => x.id === b.dataset.id);
    bukaDialog(`<form data-f="admSkill" data-id="${h(m.id)}"><h2>${h(m.nama)}</h2><p class="redup">${h(m.lengkap)} · ${h(m.wa)}</p><label>Level terverifikasi<select name="level">${opsi(LEVEL_MAIN, m.level)}</select></label>
      <label>Prioritas sparing<select name="sparing">${opsi(denganNilai([['', 'Belum ditentukan'], 'Tim Inti Sparing', 'Cadangan'], m.sparing), m.sparing)}</select></label>
      <label>Catatan gaya main<textarea name="gaya" rows="3" maxlength="300">${h(m.gaya)}</textarea></label><button class="btn utama penuh">Simpan verifikasi</button></form>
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
    const r = await api('adminLogin', { pin: f.pin });
    tokenAdmin = r.token;
    lupakanData();
    sessionStorage.setItem('pbbl_admin', tokenAdmin);
    simpanan.set('pic', true);
    if (A.kembali) { await ke(A.kembali); return; }
    await muatAdmin();
    gambar();
  },
  admTolak: (f, el) => ubahAdmin('adminStatus', { tiketId: el.dataset.id, status: el.dataset.v, catatan: f.catatan }, 'Status sudah diperbarui.'),
  admTambah: (f) => ubahAdmin('adminTambahPeserta', { ...f, sesiId: A.sesi }, 'Peserta ditambahkan.'),
  admJadwal: (f, el) => ubahAdmin('adminJadwal', { ...f, id: el.dataset.id }, 'Jadwal tersimpan.'),
  admLokasi: (f, el) => ubahAdmin('adminLokasi', { ...f, id: el.dataset.id }, 'Lokasi tersimpan.'),
  admUang: (f) => ubahAdmin('adminPengeluaran', f, 'Pengeluaran tercatat.'),
  admSkill: (f, el) => ubahAdmin('adminSkill', { ...f, memberId: el.dataset.id }, 'Verifikasi tersimpan.'),
  admAturan: (f) => ubahAdmin('adminPengaturan', { isi: f }, 'Pengaturan tersimpan.'),
});

Object.assign(UBAH, {
  admSesi(el) { A.sesi = el.value; gambar(); },
  admFilter(el) { A.filter = el.value; gambar(); },
});

document.addEventListener('input', (e) => {
  if (e.target.id !== 'cariMember') return;
  A.cari = e.target.value;
  $('#daftarMember').innerHTML = daftarMember();
});
