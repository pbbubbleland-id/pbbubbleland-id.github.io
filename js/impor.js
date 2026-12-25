'use strict';
// Import laporan keuangan dari Excel di menu Keuangan admin (keputusan pemilik, 26 Desember 2026).
// File .xlsx dibaca langsung di HP/laptop (tanpa library): zip dibuka dengan DecompressionStream, isinya XML.
// Contoh format juga dibuat di sini (zip tanpa kompresi), jadi tidak ada file tambahan yang perlu diunduh dari server.

const KOLOM_IMPOR = ['Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Nominal', 'Rekening'];

// ---------- Membaca file ----------
async function bukaZip(buf) {
  const v = new DataView(buf), b = new Uint8Array(buf), dec = new TextDecoder();
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('File ini bukan file Excel (.xlsx) yang bisa dibaca.');
  const isi = {};
  let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const cara = v.getUint16(p + 10, true), besar = v.getUint32(p + 20, true), pn = v.getUint16(p + 28, true);
    const pe = v.getUint16(p + 30, true), pk = v.getUint16(p + 32, true), lokal = v.getUint32(p + 42, true);
    const nama = dec.decode(b.subarray(p + 46, p + 46 + pn));
    const mulai = lokal + 30 + v.getUint16(lokal + 26, true) + v.getUint16(lokal + 28, true);
    isi[nama] = { cara, data: b.subarray(mulai, mulai + besar) };
    p += 46 + pn + pe + pk;
  }
  return async (nama) => {
    const f = isi[nama];
    if (!f) return null;
    if (f.cara === 0) return dec.decode(f.data);
    if (f.cara !== 8 || typeof DecompressionStream === 'undefined') throw new Error('HP/browser ini belum bisa membuka file Excel. Coba dari laptop, atau simpan sebagai CSV.');
    return new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
}
const xml = (t) => new DOMParser().parseFromString(t, 'application/xml');
const anak = (el, tag) => [...el.getElementsByTagName(tag)];
const kolomKe = (ref) => [...String(ref).replace(/\d+/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

/** Membaca sheet pertama file .xlsx menjadi daftar baris (array teks/angka). */
async function bacaXlsx(buf) {
  const ambil = await bukaZip(buf);
  const ss = await ambil('xl/sharedStrings.xml');
  const kata = ss ? anak(xml(ss), 'si').map((si) => anak(si, 't').map((t) => t.textContent).join('')) : [];
  let jalur = 'xl/worksheets/sheet1.xml';
  const wb = await ambil('xl/workbook.xml'), rel = await ambil('xl/_rels/workbook.xml.rels');
  if (wb && rel) {
    const s1 = anak(xml(wb), 'sheet')[0], id = s1 && (s1.getAttribute('r:id') || s1.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    const r = anak(xml(rel), 'Relationship').find((x) => x.getAttribute('Id') === id);
    if (r) { const t = r.getAttribute('Target'); jalur = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''); }
  }
  const sh = await ambil(jalur);
  if (!sh) throw new Error('Sheet pertama di file ini tidak ditemukan.');
  return anak(xml(sh), 'row').map((row) => {
    const baris = [];
    anak(row, 'c').forEach((c) => {
      const t = c.getAttribute('t'), v = anak(c, 'v')[0]?.textContent ?? '';
      baris[kolomKe(c.getAttribute('r'))] = t === 's' ? kata[Number(v)] ?? '' : t === 'inlineStr' ? anak(c, 't').map((x) => x.textContent).join('') : t === 'str' || t === 'b' || t === 'e' ? v : v === '' ? '' : Number(v);
    });
    return [...baris].map((x) => x ?? '');
  });
}
/** CSV dari Excel/Google Sheets, pemisah koma atau titik koma. */
function bacaCsv(teks) {
  const pisah = (teks.split('\n')[0].match(/;/g) || []).length > (teks.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const hasil = []; let baris = [], sel = '', kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (kutip) { if (c === '"' && teks[i + 1] === '"') { sel += '"'; i++; } else if (c === '"') kutip = false; else sel += c; }
    else if (c === '"') kutip = true;
    else if (c === pisah) { baris.push(sel); sel = ''; }
    else if (c === '\n') { baris.push(sel.replace(/\r$/, '')); hasil.push(baris); baris = []; sel = ''; }
    else sel += c;
  }
  if (sel || baris.length) { baris.push(sel.replace(/\r$/, '')); hasil.push(baris); }
  return hasil;
}

// ---------- Mengubah baris menjadi catatan ----------
const BULAN_ID = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, agt: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
function tanggalImpor(x) {
  const dua = (n) => String(n).padStart(2, '0');
  if (typeof x === 'number' && x > 20000 && x < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(x) * 864e5); return `${d.getUTCFullYear()}-${dua(d.getUTCMonth() + 1)}-${dua(d.getUTCDate())}`; }
  const s = String(x || '').trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[1]}-${dua(m[2])}-${dua(m[3])}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${dua(m[2])}-${dua(m[1])}`;
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/);
  if (m && BULAN_ID[m[2].toLowerCase()]) return `${m[3]}-${dua(BULAN_ID[m[2].toLowerCase()])}-${dua(m[1])}`;
  return '';
}
function jenisImpor(x) {
  const s = String(x || '').toLowerCase();
  if (/keluar|pengeluaran|^out|biaya/.test(s)) return 'Keluar';
  if (/masuk|pemasukan|^in\b|pendapatan/.test(s)) return 'Masuk';
  return '';
}
/** Teks kolom Rekening -> id kas di app: kosong = rekening utama, "cash/tunai" = cash, selain itu dicocokkan nomor/bank. */
function rekeningImpor(x) {
  const s = String(x || '').trim(), angka = s.replace(/\D/g, ''), kecil = s.toLowerCase();
  if (!s) return 'UTAMA';
  if (/cash|tunai/.test(kecil)) return 'CASH';
  const rek = A.data.rekening;
  const nomor = angka.length >= 4 && rek.filter((r) => String(r.nomor).replace(/\D/g, '').endsWith(angka.slice(-6)));
  if (nomor && nomor.length === 1) return nomor[0].id;
  const bank = rek.filter((r) => r.bank && kecil.includes(String(r.bank).toLowerCase()));
  if (bank.length === 1) return bank[0].id;
  if (/utama/.test(kecil)) return 'UTAMA';
  return '';
}
/** Mencari baris judul (berisi Tanggal dan Nominal), lalu mengubah baris di bawahnya menjadi catatan. */
function barisImpor(tabel) {
  const pola = { tanggal: /tanggal|tgl|date/, jenis: /jenis|tipe|masuk.?\/.?keluar/, kategori: /kategori/, ket: /keterangan|^ket|uraian|deskripsi|catatan/, nominal: /nominal|jumlah|nilai|amount/, rekening: /rekening|akun|^kas|sumber|tujuan|dibayar/ };
  const ke = tabel.findIndex((b) => b.some((x) => pola.tanggal.test(String(x).toLowerCase())) && b.some((x) => pola.nominal.test(String(x).toLowerCase())));
  if (ke < 0) throw new Error('Judul kolom tidak ditemukan. Pakai contoh format: Tanggal, Jenis, Kategori, Keterangan, Nominal, Rekening.');
  const kol = {};
  tabel[ke].forEach((x, i) => { const s = String(x).toLowerCase().trim(); for (const k in pola) if (kol[k] === undefined && pola[k].test(s)) { kol[k] = i; break; } });
  if (kol.jenis === undefined) throw new Error('Kolom Jenis (Masuk/Keluar) tidak ditemukan. Pakai contoh format ya.');
  return tabel.slice(ke + 1).map((b, i) => ({ b, no: ke + i + 2 })).filter(({ b }) => b.some((x) => String(x).trim() !== '')).map(({ b, no }) => {
    const ambil = (k) => (kol[k] === undefined ? '' : b[kol[k]] ?? '');
    const nominalMentah = ambil('nominal'), r = {
      no, tanggal: tanggalImpor(ambil('tanggal')), jenis: jenisImpor(ambil('jenis')), kategori: String(ambil('kategori')).trim() || 'Lainnya',
      ket: String(ambil('ket')).trim(), nominal: typeof nominalMentah === 'number' ? Math.round(Math.abs(nominalMentah)) : Number(String(nominalMentah).replace(/,\d{1,2}$/, '').replace(/\D/g, '')) || 0,
      rekTeks: String(ambil('rekening')).trim(),
    };
    r.rekening = rekeningImpor(r.rekTeks);
    r.salah = !r.tanggal ? 'Tanggal belum benar' : !r.jenis ? 'Jenis harus Masuk atau Keluar' : r.nominal < 1 ? 'Nominal kosong' : !r.rekening ? `Rekening "${r.rekTeks}" tidak dikenal` : '';
    return r;
  });
}

// ---------- Contoh format (.xlsx tanpa kompresi) ----------
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function buatZip(file) {
  const enc = new TextEncoder(), bagian = [], pusat = [];
  let off = 0;
  file.forEach(([nama, teks]) => {
    const n = enc.encode(nama), d = enc.encode(teks), c = crc32(d);
    const l = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [8, 0, 2], [14, c, 4], [18, d.length, 4], [22, d.length, 4], [26, n.length, 2]].forEach(([p, v, s]) => (s === 4 ? l.setUint32(p, v, true) : l.setUint16(p, v, true)));
    const g = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [16, c, 4], [20, d.length, 4], [24, d.length, 4], [28, n.length, 2], [42, off, 4]].forEach(([p, v, s]) => (s === 4 ? g.setUint32(p, v, true) : g.setUint16(p, v, true)));
    bagian.push(l, n, d); pusat.push(g, n); off += 30 + n.length + d.length;
  });
  const besarPusat = pusat.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [8, file.length, 2], [10, file.length, 2], [12, besarPusat, 4], [16, off, 4]].forEach(([p, v, s]) => (s === 4 ? e.setUint32(p, v, true) : e.setUint16(p, v, true)));
  return new Blob([...bagian, ...pusat, e], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function contohExcel() {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rekUtama = A.data.rekening.find((r) => r.utama), namaRek = rekUtama?.bank ? `${rekUtama.bank} ${rekUtama.nomor}` : 'Rekening utama';
  const hari = new Date().toLocaleDateString('sv-SE');
  const isi = [KOLOM_IMPOR, [hari, 'Keluar', 'Sewa Lapangan', 'Contoh: sewa 2 lapangan', 300000, namaRek], [hari, 'Keluar', 'Shuttlecock', 'Contoh: 1 slop kok', 90000, 'Cash'], [hari, 'Masuk', 'Sponsor', 'Contoh: sponsor kaos', 500000, namaRek]];
  const sel = (v, r, c) => { const ref = String.fromCharCode(65 + c) + r; return typeof v === 'number' ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${r === 1 ? ' s="1"' : ''}><is><t>${esc(v)}</t></is></c>`; };
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="14" customWidth="1"/><col min="2" max="2" width="10" customWidth="1"/><col min="3" max="3" width="18" customWidth="1"/><col min="4" max="4" width="34" customWidth="1"/><col min="5" max="5" width="14" customWidth="1"/><col min="6" max="6" width="24" customWidth="1"/></cols><sheetData>${isi.map((b, i) => `<row r="${i + 1}">${b.map((v, c) => sel(v, i + 1, c)).join('')}</row>`).join('')}</sheetData></worksheet>`;
  return buatZip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Laporan Keuangan" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>'],
    ['xl/worksheets/sheet1.xml', sheet],
  ]);
}

// ---------- Dialog import ----------
function dialogImpor() {
  const I = A.impor || {};
  const baris = I.baris || [], benar = baris.filter((r) => !r.salah), salah = baris.filter((r) => r.salah);
  const jum = (j) => benar.filter((r) => r.jenis === j).reduce((a, r) => a + r.nominal, 0);
  const pratinjau = baris.length ? `<div class="impor-ringkas"><span><small>Masuk</small><b class="plus">${benar.filter((r) => r.jenis === 'Masuk').length} baris · ${rp(jum('Masuk'))}</b></span><span><small>Keluar</small><b class="minus">${benar.filter((r) => r.jenis === 'Keluar').length} baris · ${rp(jum('Keluar'))}</b></span></div>
    ${salah.length ? `<div class="info merah"><strong>${salah.length} baris bermasalah, tidak ikut disimpan:</strong><ul>${salah.slice(0, 8).map((r) => `<li>Baris ${r.no}: ${h(r.salah)}</li>`).join('')}${salah.length > 8 ? `<li>dan ${salah.length - 8} baris lain</li>` : ''}</ul></div>` : ''}
    <div class="impor-daftar">${baris.slice(0, 60).map((r) => `<div class="impor-baris${r.salah ? ' salah' : ''}"><div><strong>${h(r.kategori)}</strong>${r.ket ? ` · ${h(r.ket)}` : ''}<br><small>${r.tanggal ? tglPendek(r.tanggal) : 'Tanggal ?'} · ${r.rekening ? h(namaKas(r.rekening)) : h(r.rekTeks || '-')}</small></div><b class="${r.jenis === 'Masuk' ? 'plus' : 'minus'}">${r.jenis === 'Masuk' ? '+' : r.jenis === 'Keluar' ? '−' : '?'}${rp(r.nominal).replace('Rp ', '')}</b></div>`).join('')}${baris.length > 60 ? `<p class="redup">dan ${baris.length - 60} baris lain</p>` : ''}</div>
    <button class="btn utama penuh besar" data-a="admImporSimpan" ${benar.length ? '' : 'disabled'}>Simpan ${benar.length} baris</button>
    <p class="redup">Baris yang sama persis dengan catatan yang sudah ada otomatis dilewati, jadi aman kalau file yang sama ter-import dua kali.</p>` : '';
  bukaDialog(`<h2>📥 Import dari Excel</h2>
    <p class="redup">Isi file dengan kolom <b>Tanggal, Jenis (Masuk/Keluar), Kategori, Keterangan, Nominal, Rekening</b>. Rekening boleh kosong (rekening utama) atau tulis "Cash". Uang masuk dicatat sebagai <b>Pemasukan lain</b>, terpisah dari uang tiket peserta.</p>
    <div class="grid2"><button type="button" class="btn garis" data-a="admImporContoh">⬇️ Unduh contoh Excel</button><button type="button" class="btn utama" data-a="admImporPilih">📂 Pilih file</button></div>
    <input type="file" id="fileImpor" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" data-c="admImporFile" hidden>
    ${I.nama ? `<p><strong>File:</strong> ${h(I.nama)}</p>` : ''}${pratinjau}`);
}

Object.assign(KLIK, {
  admImpor() { A.impor = null; dialogImpor(); },
  admImporPilih() { $('#fileImpor')?.click(); },
  admImporContoh() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(contohExcel()); a.download = 'contoh-import-keuangan-pb-bubble-land.xlsx';
    document.body.append(a); a.click(); a.remove();
    toast('Contoh Excel diunduh. Isi barisnya, lalu import di sini.');
  },
  admImporSimpan(b) {
    const benar = (A.impor?.baris || []).filter((r) => !r.salah);
    if (!benar.length) return;
    return kerjakan(b, async () => {
      const kirim = benar.map(({ no, tanggal, jenis, kategori, ket, nominal, rekening }) => ({ no, tanggal, jenis, kategori, ket, nominal, rekening }));
      const r = await ubahAdmin('adminImpor', { baris: kirim });
      A.impor = null;
      toast(`Tersimpan: ${r.masuk} uang masuk, ${r.keluar} uang keluar${r.lewati ? `, ${r.lewati} baris dobel dilewati` : ''}.`);
    });
  },
  admHapusMasuk(b) {
    const k = A.data.pemasukan.find((x) => x.id === b.dataset.id);
    if (confirm(`Hapus pemasukan ${k.kategori} ${rp(k.nominal)}?`)) return kerjakan(b, () => ubahAdmin('adminHapusPemasukan', { id: k.id }, 'Pemasukan dihapus.'));
  },
});

Object.assign(UBAH, {
  async admImporFile(el) {
    const f = el.files[0];
    if (!f) return;
    try {
      const tabel = /\.csv$/i.test(f.name) || f.type === 'text/csv' ? bacaCsv(await f.text()) : await bacaXlsx(await f.arrayBuffer());
      const baris = barisImpor(tabel);
      if (!baris.length) throw new Error('Tidak ada baris data di bawah judul kolom.');
      A.impor = { nama: f.name, baris };
    } catch (e) { A.impor = { nama: f.name, baris: [] }; dialogImpor(); toast(e.message); return; }
    dialogImpor();
  },
});
