'use strict';
// Menu Profil member: nomor WA + PIN 6 digit. Daftar mabar dan Tiketku tetap tanpa PIN.
// HP hanya menyimpan tanda masuk (token) dari server, tidak pernah menyimpan PIN.

const MINAT_PILIHAN = ['Mabar Rutin', 'Coaching / Latihan Teknik', 'Strength Training / Latihan Fisik', 'Sparing Eksternal', 'Turnamen Internal'];
const P = { token: simpanan.get('profil', ''), cek: null, data: null };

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
  P.token = ''; P.data = null;
  localStorage.removeItem('pbbl_profil');
}

async function apiProfil(aksi, data = {}) {
  try { return await api(aksi, data, P.token); } catch (e) {
    if (e.kode === 'MEMBER') { keluarProfil(); gambar(); }
    throw e;
  }
}

async function muatProfil() {
  if (!S.publik) await (S.muat || muatPublik()).catch(() => {});
  if (P.token) P.data = await apiProfil('memberProfil');
}

const isianPin = (nama, label, auto) => `<label>${label}<input name="${nama}" class="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" minlength="6" required autocomplete="${auto}" placeholder="••••••"></label>`;
const lihatPin = '<label class="cek kecil"><input type="checkbox" data-c="lihatPin"><span>Tampilkan PIN</span></label>';

function halProfil() {
  const judul = '<div class="judul"><h1>Profil</h1></div>';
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

function isiProfil(d) {
  const minat = MINAT_PILIHAN.map((m) => `<label class="cek"><input type="checkbox" name="minat" value="${h(m)}" ${d.minat.includes(m) ? 'checked' : ''}><span>${h(m)}</span></label>`).join('');
  const riwayat = d.riwayat.length ? `<div class="daftar">${d.riwayat.map((t) => `<div class="baris riwayat"><div><strong>${t.sesi ? h(t.sesi.judul) : h(t.id)}</strong><br>
      <small>${t.sesi ? tglPanjang(t.sesi.tanggal) : ''}${t.hadir ? ' · 🟢 Hadir' : ''}</small></div>${lencana(t.status)}</div>`).join('')}</div>`
    : '<p class="redup">Belum ada riwayat mabar. Yuk ikut mabar pertamamu!</p>';
  return `<form data-f="profilSimpan">
    <section class="kartu profil-atas"><div class="avatar" aria-hidden="true">${h((d.nama || '?').charAt(0).toUpperCase())}</div>
      <div><h2>${h(d.nama)}</h2><span class="lencana ungu">Member PB Bubble Land</span></div></section>
    <section class="kartu"><h2>Data utama</h2>
      <label>Nama panggilan<input name="nama" required maxlength="40" autocomplete="nickname" value="${h(d.nama)}"></label>
      <div class="baris data-tetap"><span>Nomor WhatsApp</span><strong>${h(d.wa)}</strong></div>
      <p class="redup">Mau ganti nomor? Hubungi admin lewat tombol di bawah.</p></section>
    <section class="kartu"><h2>Lengkapi profil <small class="redup">(opsional)</small></h2>
      <p class="redup">Boleh diisi kapan saja. Tidak memengaruhi pendaftaran mabar.</p>
      <label>Instagram / Threads<span class="awalan"><b>@</b><input name="ig" maxlength="40" autocapitalize="none" autocomplete="off" value="${h(d.ig)}" placeholder="namaakun"></span></label>
      <label>TikTok<span class="awalan"><b>@</b><input name="tiktok" maxlength="40" autocapitalize="none" autocomplete="off" value="${h(d.tiktok)}" placeholder="namaakun"></span></label>
      <fieldset class="minat"><legend>Minat kegiatan lain</legend>${minat}</fieldset>
      <button class="btn utama penuh besar">Simpan Perubahan</button></section></form>
    <section class="kartu"><h2>Riwayat mabar</h2>${riwayat}</section>
    <section class="kartu"><h2>Bantuan admin</h2><p class="redup">Untuk kendala transfer, ganti nomor, atau oper slot ke teman.</p>
      ${tombolWaAdmin('Hubungi Admin via WhatsApp', `Halo Admin PB Bubble Land, aku ${d.nama} (${d.wa}). Aku mau tanya soal `, 'utama')}</section>
    <button class="btn polos penuh besar" data-a="ke" data-id="rotasi">Cek Giliran Main</button>
    <p style="text-align:center"><button class="tautan" data-a="profilKeluar">Keluar dari profil</button></p>`;
}

HAL.profil = halProfil;

Object.assign(KLIK, {
  profilGanti() { P.cek = null; gambar(); $('input[name=wa]')?.focus(); },
  profilKeluar() {
    if (!confirm('Keluar dari profil di HP ini? Nanti masuk lagi dengan nomor WhatsApp dan PIN.')) return;
    keluarProfil(); P.cek = null; gambar(); toast('Sudah keluar dari profil.');
  },
});

Object.assign(UBAH, {
  lihatPin(el) { el.closest('form').querySelectorAll('input.pin').forEach((i) => { i.type = el.checked ? 'text' : 'password'; }); },
});

function masukProfil(r) {
  P.token = r.token; P.data = r.profil; P.cek = null;
  simpanan.set('profil', r.token);
  ingatNomor(r.profil.wa);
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
  async profilSimpan(f, form) {
    const minat = [...form.querySelectorAll('input[name=minat]:checked')].map((x) => x.value);
    P.data = await apiProfil('memberSimpan', { nama: f.nama, ig: f.ig, tiktok: f.tiktok, minat });
    gambar();
    toast('Perubahan tersimpan ✓');
  },
});
