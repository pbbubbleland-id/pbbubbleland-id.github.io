'use strict';
// Dibuat otomatis oleh dev/tutorial/buat-panduan.ps1. Jangan diubah langsung: ubah CC adegan di buat-tutorial*.ps1 lalu jalankan ulang.
const PANDUAN = {
    "member":  {
                   "judul":  "Cara Pakai App PB Bubble Land",
                   "sampul":  "panduan/member/sampul.jpg?v=220fc36a",
                   "langkah":  [
                                   {
                                       "g":  "panduan/member/01.jpg?v=08c31411",
                                       "bab":  "Daftar Mabar",
                                       "cc":  "Buka app PB Bubble Land. Di halaman Jadwal, pilih jadwal mabar yang mau kamu ikuti."
                                   },
                                   {
                                       "g":  "panduan/member/02.jpg?v=26f742a4",
                                       "bab":  "Daftar Mabar",
                                       "cc":  "Ketik nomor WhatsApp kamu, lalu ketuk Cek Nomor."
                                   },
                                   {
                                       "g":  "panduan/member/03.jpg?v=9bf389a6",
                                       "bab":  "Daftar Mabar",
                                       "cc":  "Baru pertama kali? Isi nama panggilan kamu dulu."
                                   },
                                   {
                                       "g":  "panduan/member/04.jpg?v=57b1a0d2",
                                       "bab":  "Daftar Mabar",
                                       "cc":  "Pilih level main yang paling mendekati, lalu ketuk Lanjut. Nomor kamu otomatis jadi member."
                                   },
                                   {
                                       "g":  "panduan/member/05.jpg?v=4769d0cc",
                                       "bab":  "Daftar Mabar",
                                       "cc":  "Sudah pernah daftar? Nama kamu langsung muncul. Tinggal ketuk Lanjut."
                                   },
                                   {
                                       "g":  "panduan/member/06.jpg?v=1d2a2359",
                                       "bab":  "Daftar Mabar",
                                       "cc":  "Slot kamu ditahan 15 menit. Transfer sesuai total HTM ke rekening yang tertera, ketuk Salin No. Rekening biar gampang."
                                   },
                                   {
                                       "g":  "panduan/member/07.jpg?v=836cbc0a",
                                       "bab":  "Daftar Bareng Teman",
                                       "cc":  "Datang bareng teman? Ketuk + Ajak teman (maksimal 4). Totalnya otomatis dikali jumlah orang, cukup transfer sekali."
                                   },
                                   {
                                       "g":  "panduan/member/08.jpg?v=2a49148d",
                                       "bab":  "Daftar Bareng Teman",
                                       "cc":  "Ketik nomor WhatsApp teman. Kalau belum pernah daftar, isi nama panggilan dan levelnya. Tiap teman dapat tiket sendiri."
                                   },
                                   {
                                       "g":  "panduan/member/09.jpg?v=edabe5e7",
                                       "bab":  "Daftar Mabar",
                                       "cc":  "Ketuk Upload Bukti Transfer dan pilih foto bukti dari galeri. Lalu ketuk Lanjut."
                                   },
                                   {
                                       "g":  "panduan/member/10.jpg?v=622fe5d3",
                                       "bab":  "Daftar Mabar",
                                       "cc":  "Cek ringkasannya, centang persetujuan, lalu ketuk Setuju, Kirim \u0026 Ambil Slot."
                                   },
                                   {
                                       "g":  "panduan/member/11.jpg?v=3c40809d",
                                       "bab":  "Daftar Mabar",
                                       "cc":  "Selesai! Slot kamu langsung aman. Dari sini bisa lihat giliran main atau tiketmu."
                                   },
                                   {
                                       "g":  "panduan/member/12.jpg?v=915a59ac",
                                       "bab":  "Tiketku",
                                       "cc":  "Menu Tiketku: lihat semua tiket dan status bayar kamu, cukup pakai nomor WhatsApp."
                                   },
                                   {
                                       "g":  "panduan/member/13.jpg?v=ecb3dde5",
                                       "bab":  "Check-in di Lapangan",
                                       "cc":  "Sudah sampai di lapangan? Buka Tiketku, lalu ketuk Aku Sudah Sampai, Check-in. Tombolnya muncul 30 menit sebelum mabar mulai."
                                   },
                                   {
                                       "g":  "panduan/member/14.jpg?v=f0c4a060",
                                       "bab":  "Check-in di Lapangan",
                                       "cc":  "Bisa juga dari Cek Giliran Main: ketuk Check-in Sekarang, lalu masukkan nomor WhatsApp yang dipakai daftar."
                                   },
                                   {
                                       "g":  "panduan/member/15.jpg?v=d5893566",
                                       "bab":  "Check-in di Lapangan",
                                       "cc":  "Berhasil! Nama kamu langsung masuk Antrean Tunggu. Tinggal tunggu dipanggil main ya Kak."
                                   },
                                   {
                                       "g":  "panduan/member/16.jpg?v=94dcc656",
                                       "bab":  "Cek Giliran Main",
                                       "cc":  "Ketuk Cek Giliran Main. Status kamu tampil paling atas, dan kamu bisa cari nama di kolom pencarian."
                                   },
                                   {
                                       "g":  "panduan/member/17.jpg?v=f6a22996",
                                       "bab":  "Cek Giliran Main",
                                       "cc":  "Di sini kelihatan siapa yang sedang main di tiap lapangan, siapa yang siap masuk, dan urutan antrean."
                                   },
                                   {
                                       "g":  "panduan/member/18.jpg?v=fcdd2fb3",
                                       "bab":  "Profil Member",
                                       "cc":  "Menu Profil: masukkan nomor WhatsApp kamu, lalu ketuk Lanjut."
                                   },
                                   {
                                       "g":  "panduan/member/19.jpg?v=89208181",
                                       "bab":  "Profil Member",
                                       "cc":  "Pertama kali? Buat PIN 6 angka. Jangan pakai angka berurutan atau yang mudah ditebak ya."
                                   },
                                   {
                                       "g":  "panduan/member/20.jpg?v=c12c879e",
                                       "bab":  "Profil Member",
                                       "cc":  "Ini Kartu Member kamu. Belum ada tanda Terverifikasi? Ketuk Verifikasi Akun untuk menghubungi admin."
                                   },
                                   {
                                       "g":  "panduan/member/21.jpg?v=201d7081",
                                       "bab":  "Profil Member",
                                       "cc":  "Ketuk Ganti Foto untuk pasang foto profil. Ketuk Bagikan Profil untuk pamer kartu member kamu."
                                   },
                                   {
                                       "g":  "panduan/member/22.jpg?v=baf4b58a",
                                       "bab":  "Profil Member",
                                       "cc":  "Pilih Bagikan untuk kirim ke Story IG, Status WA, atau TikTok. Atau Simpan ke Galeri."
                                   },
                                   {
                                       "g":  "panduan/member/23.jpg?v=72c53553",
                                       "bab":  "Profil Member",
                                       "cc":  "Ketuk Laporan Kas Komunitas untuk melihat uang kas: saldo, masuk, keluar, dan rincian tiap mabar."
                                   },
                                   {
                                       "g":  "panduan/member/24.jpg?v=e76c0a84",
                                       "bab":  "Profil Member",
                                       "cc":  "Di Pengaturan ada Edit Profil, Ganti PIN, dan pilihan Tema Tampilan."
                                   },
                                   {
                                       "g":  "panduan/member/25.jpg?v=8991935e",
                                       "bab":  "Profil Member",
                                       "cc":  "Suka warna lain? Pilih tema favoritmu, warna app langsung berubah."
                                   },
                                   {
                                       "g":  "panduan/member/26.jpg?v=7a393b7f",
                                       "bab":  "Profil Member",
                                       "cc":  "Ada kendala transfer atau lupa PIN? Ketuk Hubungi Admin lewat WhatsApp. Selamat main!"
                                   }
                               ]
               },
    "admin":  {
                  "judul":  "Panduan Admin \u0026 PIC",
                  "sampul":  "panduan/admin/sampul.jpg?v=bc30aed8",
                  "langkah":  [
                                  {
                                      "g":  "panduan/admin/01.jpg?v=56e3c049",
                                      "bab":  "Masuk Admin",
                                      "cc":  "Buka pbbubbleland-id.github.io/admin di browser HP, ketik PIN admin, lalu ketuk Masuk."
                                  },
                                  {
                                      "g":  "panduan/admin/02.jpg?v=2c858947",
                                      "bab":  "Masuk Admin",
                                      "cc":  "Ini Panel Admin. Semua menu ada di sini: Pembayaran, Peserta, Jadwal, Keuangan, Member, dan Pengaturan."
                                  },
                                  {
                                      "g":  "panduan/admin/03.jpg?v=60b58a47",
                                      "bab":  "Jadwal",
                                      "cc":  "Menu Jadwal: ketuk + Buat jadwal untuk membuka jadwal mabar baru."
                                  },
                                  {
                                      "g":  "panduan/admin/04.jpg?v=46b3dad8",
                                      "bab":  "Jadwal",
                                      "cc":  "Isi judul, tanggal, jam, lokasi, jumlah lapangan, kuota, dan HTM, lalu ketuk Simpan jadwal."
                                  },
                                  {
                                      "g":  "panduan/admin/05.jpg?v=29b776fc",
                                      "bab":  "Jadwal",
                                      "cc":  "Jadwal sama untuk minggu depan? Ketuk Duplikat minggu depan, cek, lalu simpan."
                                  },
                                  {
                                      "g":  "panduan/admin/06.jpg?v=a95fcf69",
                                      "bab":  "Pembayaran",
                                      "cc":  "Menu Pembayaran: bukti transfer otomatis Lunas. Pilih status untuk melihat daftarnya."
                                  },
                                  {
                                      "g":  "panduan/admin/07.jpg?v=19395c9a",
                                      "bab":  "Pembayaran",
                                      "cc":  "Ketuk Lihat bukti dan cocokkan dengan mutasi bank. Kalau salah atau palsu, ketuk Tolak bukti."
                                  },
                                  {
                                      "g":  "panduan/admin/08.jpg?v=b12a7608",
                                      "bab":  "Peserta",
                                      "cc":  "Menu Peserta: lihat slot terisi, yang lunas, dan yang hadir. Ketuk Check-in saat peserta datang."
                                  },
                                  {
                                      "g":  "panduan/admin/09.jpg?v=8d535c5a",
                                      "bab":  "Peserta",
                                      "cc":  "Ada yang bayar di tempat? Ketuk + Tambah peserta, lalu ketik nama atau nomor member. Nomor WA, nama, dan level terisi otomatis."
                                  },
                                  {
                                      "g":  "panduan/admin/10.jpg?v=e19f2c7f",
                                      "bab":  "Peserta",
                                      "cc":  "Belum jadi member? Kosongkan pencarian, isi nomor WhatsApp, nama panggilan, dan level. Otomatis jadi member."
                                  },
                                  {
                                      "g":  "panduan/admin/11.jpg?v=688025fc",
                                      "bab":  "Peserta",
                                      "cc":  "Peserta berhalangan? Tidak ada refund, tapi slotnya bisa dialihkan. Ketuk Alihkan, pilih atau isi data pengganti, lalu Alihkan slot."
                                  },
                                  {
                                      "g":  "panduan/admin/12.jpg?v=2d1c960e",
                                      "bab":  "Member",
                                      "cc":  "Menu Member: cari pakai nama atau nomor WA, lalu ketuk Kelola."
                                  },
                                  {
                                      "g":  "panduan/admin/13.jpg?v=35b2cedb",
                                      "bab":  "Member",
                                      "cc":  "Pilih level terverifikasi, ketuk saran kalimat untuk catatan gaya main, lalu Simpan verifikasi."
                                  },
                                  {
                                      "g":  "panduan/admin/14.jpg?v=b68c160f",
                                      "bab":  "Member",
                                      "cc":  "Member lupa PIN? Ketuk Reset PIN di halaman Kelola, lalu minta dia membuat PIN baru di Profil."
                                  },
                                  {
                                      "g":  "panduan/admin/15.jpg?v=b8a7941c",
                                      "bab":  "Keuangan",
                                      "cc":  "Menu Keuangan: saldo kas, pemasukan, dan pengeluaran. Ketuk + Catat pengeluaran untuk sewa lapangan atau kok."
                                  },
                                  {
                                      "g":  "panduan/admin/16.jpg?v=ba0e6035",
                                      "bab":  "Keuangan",
                                      "cc":  "Saat catat pengeluaran, pilih Dibayar dari: rekening yang mana, atau Cash."
                                  },
                                  {
                                      "g":  "panduan/admin/17.jpg?v=29e1ed11",
                                      "bab":  "Keuangan",
                                      "cc":  "Saldo per rekening: tiap rekening dan cash punya saldo sendiri, jadi gampang dicocokkan dengan mutasi bank."
                                  },
                                  {
                                      "g":  "panduan/admin/18.jpg?v=ad18d020",
                                      "bab":  "Keuangan",
                                      "cc":  "Setor cash ke rekening atau pindah uang antar rekening? Ketuk Pindah dana. Tidak dihitung pemasukan atau pengeluaran."
                                  },
                                  {
                                      "g":  "panduan/admin/19.jpg?v=662dc70c",
                                      "bab":  "Pengaturan",
                                      "cc":  "Menu Pengaturan: lokasi, teks persetujuan, dan nomor WA admin untuk tombol bantuan."
                                  },
                                  {
                                      "g":  "panduan/admin/20.jpg?v=ba84bc33",
                                      "bab":  "Pengaturan",
                                      "cc":  "Rekening Pembayaran: ketuk + Rekening untuk menambah rekening, atau Ubah untuk mengisi saldo awal. Cash juga punya saldo awal."
                                  },
                                  {
                                      "g":  "panduan/admin/21.jpg?v=3737e24b",
                                      "bab":  "Pengaturan",
                                      "cc":  "Tiap jadwal bisa beda rekening: di form jadwal, pilih Rekening tujuan transfer. Peserta otomatis melihat rekening itu."
                                  },
                                  {
                                      "g":  "panduan/admin/22.jpg?v=8c4cd43d",
                                      "bab":  "Antrean \u0026 Rotasi (PIC)",
                                      "cc":  "Saat mabar, ketuk Antrean \u0026 Rotasi Lapangan. PIC juga masuk lewat link /admin dengan PIN."
                                  },
                                  {
                                      "g":  "panduan/admin/23.jpg?v=f0fb35b6",
                                      "bab":  "Antrean \u0026 Rotasi (PIC)",
                                      "cc":  "Peserta yang sudah bayar ada di Belum Datang. Ketuk Datang begitu mereka sampai di lapangan."
                                  },
                                  {
                                      "g":  "panduan/admin/24.jpg?v=0aba6d2c",
                                      "bab":  "Antrean \u0026 Rotasi (PIC)",
                                      "cc":  "Ada pemain tambahan? Ketuk + Peserta atau tempel daftar grup lewat List WA. + Lapangan untuk menambah lapangan."
                                  },
                                  {
                                      "g":  "panduan/admin/25.jpg?v=047b44ca",
                                      "bab":  "Antrean \u0026 Rotasi (PIC)",
                                      "cc":  "Lapangan kosong? Ketuk Pilihkan. App memilih 4 pemain yang paling lama menunggu."
                                  },
                                  {
                                      "g":  "panduan/admin/26.jpg?v=7a2a9176",
                                      "bab":  "Antrean \u0026 Rotasi (PIC)",
                                      "cc":  "Cek keempat pemain, lalu ketuk Mulai Main. Timer langsung berjalan."
                                  },
                                  {
                                      "g":  "panduan/admin/27.jpg?v=c129d694",
                                      "bab":  "Antrean \u0026 Rotasi (PIC)",
                                      "cc":  "Siapkan pemain berikutnya: ketuk Pilihkan di Siap Masuk 1 dan Siap Masuk 2."
                                  },
                                  {
                                      "g":  "panduan/admin/28.jpg?v=847cea74",
                                      "bab":  "Antrean \u0026 Rotasi (PIC)",
                                      "cc":  "Game selesai? Ketuk Selesai. Lalu masukkan pemain Siap Masuk 1 ke lapangan."
                                  },
                                  {
                                      "g":  "panduan/admin/29.jpg?v=792eeea4",
                                      "bab":  "Antrean \u0026 Rotasi (PIC)",
                                      "cc":  "Ketuk nama pemain untuk ubah level, tukar posisi, istirahat, atau hapus dari sesi."
                                  },
                                  {
                                      "g":  "panduan/admin/30.jpg?v=49e62224",
                                      "bab":  "Antrean \u0026 Rotasi (PIC)",
                                      "cc":  "Selesai bertugas? Ketuk Keluar dari mode PIC supaya HP tetap aman."
                                  }
                              ]
              }
};
