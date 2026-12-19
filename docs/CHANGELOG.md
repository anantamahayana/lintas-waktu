# Catatan perubahan

Yang terbaru di atas. Setiap perubahan yang di-push menambah satu entri di sini (aturannya di `CLAUDE.md`).
Format: `### YYYY-MM-DD · nama` lalu poin singkat. Isinya: apa yang berubah bagi pengguna, file/area utama,
dan **langkah manual** kalau ada. Detail teknis lengkap ada di pesan commit (`git log`).

---

## 2026-12-19 · NantaPakeAI
- Admin › Foto situs: setiap tempat kosong kini menampilkan **foto template** yang sedang tampil di situs (label Template/Fotomu), klik foto untuk menggantinya; tombol **Kembali ke template** per tempat dan **Kembalikan semua ke template**; nama tempat dan halaman berbahasa Indonesia.
- Admin, tahap 1 tampilan baru: sidebar dengan ikon dan kelompok menu, topbar dengan lokasi halaman, menu laci di HP; tombol, kartu, label status, kotak isian, dialog, dan toast bergaya netral (Inter, aksen biru-ungu). Halaman lama langsung ikut; tata letak per halaman menyusul. Pratinjau invoice tetap bergaya brand.
- Admin › Sesi galeri: tab saring dengan jumlah (Semua, Baru, Memilih, Belum dibuka, Selesai, Mau berakhir), tabel dalam kartu dengan bilah progres foto dipilih, kolom Terakhir dibuka/Berakhir, label "Choosing/Completed" tidak lagi berbahasa Inggris.
- Admin › Detail sesi: foto pilihan di kiri dengan tab Pilihan/Catatan klien, kolom kanan berisi Detail sesi (Ubah di tempat), Aktivitas klien, **Alat** (sinkronkan Drive, lihat pilihan besar, XMP ke folder RAW, XMP .zip, CSV, salin nama file) dan Lainnya (buka lagi, kunci ulang, hapus pilihan, hapus sesi). Teks yang masih berbahasa Inggris diterjemahkan.
- Admin › Invoice: kartu angka bulan ini (ditagih, diterima, belum dibayar, lewat jatuh tempo; rupiah saja), tab saring termasuk Batal dan Penawaran, tabel dalam kartu dengan kolom Terbit/Jatuh tempo.
- Admin › Klien: daftar dengan inisial, tab Belum lunas, label sisa tagihan; detail klien dengan kartu profil, angka (sudah dibayar, sisa, galeri & proof, acara berikutnya), riwayat berlabel status Indonesia, kartu Kontak dan Pembayaran.
- Admin › Aktivitas dikelompokkan per hari dengan tab (Galeri, Invoice, Proof album, Pesan) dan ikon berwarna; halaman Login baru; kotak isian tidak lagi memakai dua garis fokus.
- Admin › Detail invoice: status di samping nomor, kartu Pembayaran dengan bilah progres dan tombol Terima pembayaran, kartu Status (dikirim, link klien, kode verifikasi, sesi galeri) dan Riwayat di kanan; isi dokumen + pratinjau di bawah.
- Admin › Pesan masuk: tab status berbahasa Indonesia (Baru, Dibalas, Jadi booking, Selesai), daftar dengan titik belum dibalas dan cuplikan pesan, panel baca baru; pesan WhatsApp balasan mengikuti bahasa formulir pengirim (ID/EN).
- Admin › Kalender: judul bulan berbahasa Indonesia dengan tombol ‹ Hari ini ›, kisi bulan dalam kartu, label booking berwarna per status (sementara, dipesan, diblokir, selesai, batal), hari ini ditandai, daftar Akan datang dalam kartu.
- Admin › Proyek: tab kategori dengan jumlah, kartu proyek bersampul 4:3 dengan nomor urut, label Terbit/unggulan/Draf.
- Admin › halaman form (Sesi baru, Invoice baru, Proyek baru/ubah, Teks situs, Pengaturan, Foto situs): tautan kembali "← …" yang seragam, keterangan halaman, tab Teks situs bergaya baru dan menempel di bawah topbar, teks Inggris yang tersisa diterjemahkan.
- Admin › Foto situs: kotak foto bersudut membulat, tempat kosong bertulisan "+ Pilih foto", tombol "Atur potongan"/"Kosongkan", dialog pilih foto dan editor komposisi bergaya baru.
- Admin › **Beranda baru** di `/admin`: sapaan + tanggal, kartu angka (sesi aktif, menunggu klien, belum dibayar, diterima bulan ini), **Perlu tindakan** (invoice jatuh tempo/lewat tempo dengan tombol Ingatkan via WhatsApp, klien yang baru selesai memilih, pesan baru, galeri mau berakhir), sesi galeri terbaru, agenda 2 minggu, invoice belum lunas, status server. Daftar sesi galeri pindah ke `/admin/sessions` (menu Sesi galeri).
- API: judul Aktivitas dan riwayat klien kini berbahasa Indonesia ("… mengirim pilihan · 48 foto", "… membuka invoice …", "Pesan baru dari …"); judul lama yang tersimpan dalam bahasa Inggris diubah saat dibaca.

## 2026-12-08 · NantaPakeAI
- Aplikasi album 0.5.1: Ekspor PDF (cetak maupun proof) bisa **per halaman** selain per spread. Pilihan "Susunan PDF" di Ekspor; di PDF cetak tiap halaman memakai bleed di keempat sisi (di lipatan diambil dari halaman sebelahnya).

## 2026-12-05 · NantaPakeAI
- Invoice: invoice yang sudah lunas memakai watermark besar miring "LUNAS" ("PAID" untuk invoice EN), juga saat dicetak.

### 2026-12-01 · NantaPakeAI
- Backup harian ke GitHub kini diambil lewat HTTPS dari API (`GET /api/admin/backup/export`, khusus admin; `POST /api/admin/backup/offsite` menandai selesai), bukan SSH. Backup 30 Nov dan 1 Des gagal karena SSH (port 22) ke VPS timeout; situs dan data tidak terpengaruh.
- **Manual:** port 22 VPS perlu dibuka lagi supaya "Deploy API ke VPS" (yang masih memakai SSH) bisa memasang perubahan ini.

### 2026-11-29 · NantaPakeAI
- API: salinan database harian di server kini dibuat setiap hari selama server menyala (sebelumnya hanya saat server dinyalakan/deploy, jadi terakhir 17 Nov), dan status server di admin memilih backup terbaru menurut waktu file, bukan nama. Peringatan "No backup on the server in the last 2 days" hilang setelah deploy.
- **Manual:** tidak ada (API dideploy ulang lewat Actions).

### 2026-11-28 · NantaPakeAI
- Galeri klien: **pratinjau album dinonaktifkan** (tombol "Pratinjau album" di bilah bawah dan di layar terima kasih tidak tampil lagi). Kodenya tetap ada; aktifkan lagi dengan `ALBUM_PREVIEW = true` di `web/src/components/gallery/ClientGallery.tsx`.
- Admin › sesi galeri: klik foto pilihan klien (atau nama file di Catatan klien) untuk **melihatnya besar**: ← → / geser untuk pindah, Esc menutup, nomor urut, nama file (bisa disalin), tanda Ekstra, dan catatan klien di bawah foto.
- **Manual:** tidak ada.

### 2026-11-18 · Yukti (aplikasi album 0.5.0: alur ala Adobe)
- Tata letak: Ctrl+klik (dan Shift+klik) menambah/mengurangi bingkai terpilih, juga saat menarik kotak seleksi.
- Alat baru seperti InDesign: **A** pilih langsung (klik foto langsung mengatur foto di dalam bingkai) dan **Z** alat zoom (klik perbesar, Alt+klik perkecil, kursor kaca pembesar).
- Tata letak: rating seperti modul Book Lightroom: **P** pilih, **X** tolak, **U** hapus tanda, **0–5** bintang untuk bingkai terpilih (bisa beberapa sekaligus); bintang/tanda tolak tampil di pojok bingkai.
- Semua seret di aplikasi (foto ke bingkai, panel foto, filmstrip spread, semua spread, papan produksi, sampul) memakai satu cara seret baru: langsung mengikuti kursor, target menyala tanpa kedip, petunjuk di samping kursor, Esc membatalkan. Foto bisa diseret ke thumbnail spread lain (menahan di atasnya membuka spread itu).
- Teks album seperti panel Character InDesign: pemilih font baru dengan pencarian, pratinjau langsung saat diarahkan, **font yang terpasang di Windows**, Favorit (bintang) dan Terakhir dipakai; ukuran dalam pt, **jarak baris (leading) dalam pt**, jarak huruf dalam 1/1000 em. Album lama tampil sama.
- Import foto: **seret folder/file foto dari Explorer** ke jendela (di Beranda = proyek baru, di proyek = tambah foto); **banyak folder sekaligus** (Ctrl/Shift di dialog), menu File → "Tambah folder foto…" (Ctrl+Shift+I); bilah progres dengan **Batal** (foto yang baru diimpor diambil lagi); **duplikat dilewati** (file yang sama, atau nama + waktu potret sama). Proyek mengingat semua sumbernya; sumber yang hilang dilaporkan, tidak menggagalkan proyek.
- Kenyamanan: pesan info tidak lagi berupa dialog yang menghentikan kerja, tapi catatan kecil di bawah yang hilang sendiri (✕ untuk menutup, berhenti saat diarahkan mouse); status simpan "Tersimpan otomatis 14.32"; panel tampil/sembunyi diingat; pesan galat sistem (file hilang, izin, disk penuh, file dipakai program lain, internet) ditulis dalam bahasa yang bisa ditindaklanjuti.
- Perbaikan dari review: dua impor bersamaan tidak lagi membuat foto impor pertama tanpa thumbnail (impor kedua menunggu); file yang dijatuhkan lalu dibatalkan tidak terpakai diam-diam di proyek baru berikutnya; membuka proyek lama tidak pernah membuang foto mirip; deteksi salinan memakai waktu file; alat A tidak menukar foto saat diseret; seret tidak lagi menggambar ulang seluruh editor tiap gerak mouse.
- **Manual:** tidak ada.

### 2026-11-18 · NantaPakeAI (dokumentasi aplikasi album)
- `docs/ALBUM_APP_PLAN.md` ditulis ulang: status per fase, alur kerja sekarang, fitur per modul, teknologi, langkah rilis, pengujian, masalah yang diketahui, backlog, keputusan. `desktop/README.md`: fitur lengkap per modul dengan pintasan, peta kode per file, aturan saat mengubah.
- Baris format di atas CHANGELOG diperbaiki (sempat tertimpa entri).
- **Manual:** tidak ada.

### 2026-11-18 · Yukti
- Aplikasi album 0.4.8: kalau satu bagian aplikasi galat (mis. setelah Ctrl+Z), layar tidak lagi kosong. Muncul pesan "Bagian ini gagal ditampilkan" dengan tombol Kembalikan (Ulangi) / Urungkan lagi / Tampilkan ulang / Ke Beranda, plus "Salin detail galat" untuk dilaporkan. Ctrl+Z/Ctrl+Y tetap jalan dan memulihkan tampilan. Penyebab layar blank setelah Ctrl+Z belum ditemukan (tidak terulang di browser); detail galat berikutnya akan menunjukkannya.
- Aplikasi album 0.4.9 (editing, dari audit alur kerja harian):
  - Seleksi kotak bisa dimulai dari area gelap di sekitar spread (bukan hanya kertas kosong), Shift menambah.
  - Seret foto antar bingkai kini mengikuti kursor dengan bayangan foto, kedua bingkai menampilkan hasil tukar sebelum dilepas, Esc membatalkan; sorotan tidak berkedip lagi (juga saat menyeret dari panel foto).
  - Prioritas: Susun otomatis menaruh foto berbintang tertinggi di bingkai terbesar tiap halaman; pilih beberapa bingkai lalu **Prioritaskan** (Shift+H) untuk memindahkannya ke bingkai terbesar; menu Album → "Foto berbintang ke bingkai terbesar"; panel foto mengurutkan foto berbintang di atas.
- **Manual:** tidak ada.

### 2026-11-18 · NantaPakeAI
- Yukti boleh push langsung ke `main` dan menjalankan deploy API / rilis aplikasi album; langkah setelah push ada di `CLAUDE.md`.
- Dokumentasi diperbarui untuk kolaborator: `docs/CONTEXT.md` (arsitektur VPS, aplikasi album, proof, pembayaran, klien, bagian "Mulai berkontribusi"), `docs/DEPLOYMENT.md` (VPS menggantikan Railway), `CLAUDE.md` (deploy API lewat Actions, tes `desktop/`).
- **Manual:** tidak ada.

### 2026-11-17 · NantaPakeAI
- Invoice: rekening **BCA 6690749317 a.n. I KOMANG ANANTA MAHAYANA** tercetak otomatis di invoice yang belum lunas (bawaan, juga kalau kolom rekening dikosongkan). Pengaturan situs punya tombol "Pakai rekening BCA (template)".
- Invoice & kuitansi: angka Total dan jumlah diterima memakai huruf yang sama dengan rincian (sans, tebal, lebih besar) supaya mudah dibaca.
- **Manual:** tidak ada.

### 2026-11-13 · NantaPakeAI (proof album di HP)
- Proof klien di HP tegak: satu halaman besar per layar (geser = halaman berikutnya), pilihan Halaman/Spread, strip thumbnail dengan jumlah catatan dan spread yang belum dilihat, tombol "Tulis catatan" utama dengan saran cepat (Ganti foto, Lebih terang, …), "Setujui" aktif setelah semua spread dilihat.
- Proof klien: di halaman terakhir (dan pertama) geser tidak lagi berpindah halaman; label "Halaman terakhir".
- Proof klien (tampilan Halaman): sampul tampil sebagai **Sampul depan** satu halaman, pilihan Halaman/Spread selalu terlihat, thumbnail di strip selalu dimuat.
- Proof klien: laci catatan di HP bisa ditutup dengan menyeret pegangannya ke bawah atau tombol ✕; selama laci terbuka, halaman di belakang tidak ikut tergulir/refresh (Safari).
- Proof klien di HP miring: layar penuh gelap tanpa header, spread memenuhi layar, catatan sebagai laci dari kanan (sebelumnya spread tertutup header dan panel).
- Desain: kanvas "Proof album mobile" (artifact), akan disalin ke Figma saat konektor pulih.
- **Manual:** tidak ada.

### 2026-11-13 · NantaPakeAI (admin berbahasa Indonesia)
- Seluruh antarmuka admin kini berbahasa Indonesia (menu, tombol, formulir, konfirmasi, pesan, tanggal `id-ID`). Dokumen dan pesan untuk klien tetap EN/ID sesuai bahasa klien. Pesan galat dari server masih berbahasa Inggris.
- **Manual:** tidak ada.

### 2026-11-13 · NantaPakeAI (halaman klien)
- Admin: menu **Clients** — daftar klien (dikelompokkan otomatis dari nomor WA, email, nama, dan tautan sesi/invoice/booking) dengan sisa tagihan; halaman klien berisi semua galeri, proof, invoice, booking, inquiry, dan pembayaran.
- **Manual:** tidak ada.

### 2026-11-13 · NantaPakeAI (aktivitas klien)
- Admin: menu **Activity** dengan angka belum dibaca — klien membuka/mengirim galeri, membuka proof, menulis catatan, menyetujui album, membuka invoice/kuitansi, inquiry baru. Buka halaman = semua terbaca.
- API: tabel `activity`, `GET /api/admin/activity`, `POST /api/admin/activity/read`; kunjungan berulang dicatat paling sering tiap 6 jam.
- **Manual:** tidak ada.

### 2026-11-13 · NantaPakeAI (bahasa & pengingat)
- Invoice baru memakai bahasa bawaan dari Settings (default **Bahasa Indonesia**); memilih sesi klien memakai bahasa klien itu.
- Dashboard admin: daftar **Payments due** (jatuh tempo ≤ 7 hari atau telat) dengan tombol pengingat WhatsApp yang sopan (EN/ID).
- Status server: peringatan disk hanya kalau sisa < 2 GB atau < 5%.
- **Manual:** tidak ada.

### 2026-11-13 · NantaPakeAI (status server)
- Admin: baris status server di dashboard Sessions (backup di server, backup di GitHub, sisa disk; merah kalau telat/penuh). API: `GET /api/admin/system`.
- Pemantau otomatis tiap 30 menit (`.github/workflows/uptime.yml`): API/situs mati → email dari GitHub.
- **Manual:** pastikan email notifikasi Actions aktif di GitHub (Settings → Notifications → Actions).

### 2026-11-13 · NantaPakeAI (pembayaran & kuitansi)
- Invoice: kartu **Payments** — "Receive payment" (jumlah, tanggal, metode; tombol 50% / Full balance). Sisa tagihan berkurang otomatis; lunas → otomatis Paid; hapus pembayaran → kembali Sent. Deposit lama otomatis jadi pembayaran pertama.
- Kuitansi untuk setiap pembayaran (`KW-2026-0001`), link klien `/r/<token>` dalam bahasa invoice, bisa dicetak; tombol kirim kuitansi lewat WhatsApp.
- WhatsApp: nomor klien `0812…` dinormalisasi ke `62812…` (tombol "Send via WhatsApp" di invoice sebelumnya bisa gagal).
- **Manual:** tidak ada (API dideploy ulang ke VPS lewat Actions; tabel baru dibuat otomatis).

### 2026-11-13 · NantaPakeAI (invoice)
- Invoice: catatan bawaan mengikuti bahasa dokumen (ganti bahasa = catatan ikut berganti, kecuali sudah diketik sendiri). Pengaturan punya catatan bawaan EN dan ID.
- Invoice: cetak/PDF tidak lagi bisa terpotong di kanan, apa pun kertas, margin, atau skala di dialog cetak.
- **Manual:** tidak ada (API sudah dideploy ulang ke VPS lewat Actions).

### 2026-11-13 · NantaPakeAI (album 0.4.7)
- Tata letak: pin bernomor catatan klien (proof online) tampil di spread, di titik yang sama dengan di web. Klik pin = buka catatannya di tab Revisi. N = tampilkan/sembunyikan pin.

### 2026-11-13 · NantaPakeAI (album 0.4.6)
- Tata letak: pinch-zoom touchpad di tampilan spread kini terpasang andal (pendengar roda di window, bukan di elemen kanvas yang bisa dipasang ulang).

### 2026-11-13 · NantaPakeAI (album 0.4.5)
- Sampul: mode **Panorama** (P) — satu foto melintang dari belakang, punggung, sampai depan; ikut di ekspor dan proof.
- Sampul: seret foto untuk menggeser, pinch/Ctrl+roda untuk memperbesar, klik dua kali = pusatkan, panah = geser, = / - = perbesar/perkecil, Shift+S = tukar foto depan↔belakang, Del = lepas foto, 0 = pusatkan.

### 2026-11-13 · NantaPakeAI (album 0.4.4)
- Tata letak: panah ← → pindah spread saat tidak ada foto/teks yang dipilih (saat ada yang dipilih tetap menggeser 0,5 mm).

### 2026-11-13 · NantaPakeAI (album 0.4.3)
- Revisi: "Buka" pada catatan klien untuk sampul kini membuka modul Sampul.
- Tata letak: pinch-zoom touchpad (halus, di titik kursor), Ctrl+roda zoom di titik kursor, Ctrl+1 = 100%, klik dua kali area kosong = pas layar, seret klik-tengah = geser kanvas, usap dua jari ke samping (saat pas layar) = ganti spread.

### 2026-11-13 · NantaPakeAI (album 0.4.2)
- Backup harian API (database + uploads) terenkripsi di GitHub Actions, 30 hari: `.github/workflows/backup-vps.yml`; cara memulihkan di `docs/DEPLOYMENT.md`.
- Aplikasi album memakai API baru `https://api.lintaswaktuvisual.com` (VPS); Vercel `API_URL` sudah diganti.

### 2026-11-13 · NantaPakeAI (VPS)
- API bisa dipasang di VPS sendiri (IDCloudHost) pengganti Railway: `deploy/vps/` (Docker + Caddy HTTPS, backup DB harian).
- Tombol Actions "Deploy API ke VPS" (`.github/workflows/deploy-vps.yml`): pasang/perbarui tanpa terminal, rahasia dari GitHub Secrets.
- **Manual:** jalankan `setup.sh` di Console VPS; DNS `api.lintaswaktuvisual.com` → IP VPS; ganti `API_URL` di Vercel.

### 2026-11-13 · NantaPakeAI
- Aplikasi album 0.4.1, dari masukan Yukti: **mengubah jumlah foto atau template satu halaman tidak lagi menggeser foto halaman lain** (termasuk yang dikunci). Halaman yang bertambah mendapat bingkai kosong; yang berkurang mengembalikan foto ke panel, dan foto yang diklik tetap tinggal di bingkai terbesar. Halaman terkunci tidak bisa diubah jumlah/templatenya. Menghapus bingkai terakhir tidak lagi menghapus halaman (sebelumnya semua halaman sesudahnya bergeser). Panorama/pisahkan juga hanya mengubah halaman itu.
- **Potong/salin + tempel foto** (Ctrl+X / Ctrl+C lalu Ctrl+V): ke bingkai = tukar, ke halaman = bingkai baru. **Seret foto ke thumbnail spread** di bawah: tahan sebentar untuk membuka spread itu, atau lepas di thumbnail untuk menaruhnya di sana. **Del** = hapus foto saja (bingkai tetap), **Shift+Del** = hapus bingkai. **Jadikan utama** (Shift+H) memindah foto ke bingkai terbesar halamannya. Editor template: kotak tidak lagi "lompat" setelah membuat bingkai. Pegangan bingkai sedikit lebih besar.

### 2026-11-12 · NantaPakeAI
- Aplikasi album 0.4.0: **Kirim proof ke klien** (Album › Kirim proof ke klien…, Ctrl+Shift+K, atau tombol di Ekspor): masuk sekali dengan password admin situs (yang disimpan hanya tanda masuk 8 jam), pilih nama, bahasa klien, masa berlaku, catatan boleh/tidak, tanda air PROOF, sampul; aplikasi membuat gambar ±2.000 px per spread, mengunggah, dan memberi link + PIN + pesan WhatsApp siap kirim. Mengirim lagi = versi baru di link yang sama. Panel kanan editor punya tab **Revisi**: status proof (dibuka berapa kali, disetujui), catatan klien dengan nomor pin, centang Selesai (tersimpan di server), Buka ke halamannya, dan catatan baru otomatis masuk ke Catatan revisi halaman. Setelah terkirim, tahap proyek jadi "Proof ke klien".
  **Manual:** proof online baru jalan setelah branch ini digabung ke `main` (API + situs ter-deploy).
- Situs + API: **proof album online** di `/p/<kode>` (PIN 4 angka, bahasa klien EN/ID). Klien melihat album per spread (panah, keyboard, geser di HP), menulis catatan per halaman sambil menunjuk titik di foto (pin bernomor), menghapus catatannya sendiri, lalu **Setujui album** dengan konfirmasi. Saat pertama dibuka ada **sambutan + tur 4 langkah** (sorotan bagian layar); tombol **?** memutarnya lagi. API baru `/api/admin/proofs` (unggah spread JPEG dari aplikasi album, terbitkan versi, tandai catatan selesai) dan `/api/proof/<kode>` (publik, PIN, gambar bertanda tangan). Hanya versi terbaru yang disimpan; file proof dihapus 60 hari setelah disetujui/kedaluwarsa. Pengiriman dari aplikasi album menyusul di commit berikutnya.
  **Manual:** tidak ada (tabel baru dibuat otomatis saat API start). Setelah merge ke `main`, cek `/api/health` hijau.
- Aplikasi album: **pembaruan otomatis**. 5 detik setelah dibuka aplikasi memeriksa versi baru di GitHub Releases (sekali, tidak berulang; bisa dimatikan), memberi tahu di pojok kanan bawah, mengunduh di latar (tanda di bilah status), lalu memasang saat "Mulai ulang sekarang" atau saat jendela ditutup; proyek disimpan dulu. Menu Bantuan: Periksa pembaruan…, Tentang LW Album. Workflow installer punya pilihan "Terbitkan sebagai pembaruan" yang membuat GitHub Release + `latest.json` bertanda tangan.
  **Manual:** secret GitHub `TAURI_SIGNING_PRIVATE_KEY` (kunci privat pembaruan; kunci publik sudah di repo, lihat `docs/DEPLOYMENT.md` → "Aplikasi album"); installer 0.4.0 dipasang manual sekali, versi berikutnya datang sendiri.
- Aplikasi album: **pilih beberapa bingkai sekaligus** (Shift+klik, seret kotak di kertas, Ctrl+A untuk semua di spread) lalu **ratakan** kiri/tengah/kanan/atas/tengah/bawah (Alt+Shift+A/H/D/W/V/S), **sebar rata** (Alt+Shift+[ dan ]), samakan jarak (mm), samakan lebar/tinggi dengan bingkai yang terakhir diklik; "Rata ke" Seleksi, Halaman (dengan margin), atau Area aman. Bingkai terpilih bisa digeser bersama (pegangan di kotak seleksi atau panah) dan dihapus/dikosongkan bersama. Desain di Figma halaman 05.
- Aplikasi album: **atur foto di dalam bingkai seperti di Canva**. Klik dua kali foto (atau pilih lalu Enter, atau tombol "Atur foto") → seluruh foto tampil samar melewati bingkai; seret untuk menggeser, roda mouse atau lingkaran di sudut untuk memperbesar, panah untuk menggeser halus; Enter, Esc, atau klik dua kali lagi untuk selesai. Satu seretan = satu langkah urungkan. Hasilnya sama dengan slider Perbesar/Geser dan ikut ke ekspor.
- Aplikasi album: **kontrol halaman**. Klik kertas halaman (bukan foto) untuk memilihnya; halaman yang belum ada (mis. halaman terakhir album bernomor ganjil) tampil sebagai "Halaman kosong" yang bisa diklik dan diisi 1–4 **bingkai placeholder** tanpa foto. Di panel Tata letak: Bingkai kosong (F, tidak lagi mengambil foto dari halaman lain), Halaman baru (sisip sesudahnya), Kosongkan (foto kembali ke panel, bingkai tetap), Hapus halaman (Shift+Del); juga di menu Halaman. Hapus spread kini juga bisa untuk spread tanpa foto. **Jadikan panorama** tidak lagi menambah spread baru: foto halaman kedua masuk ke panorama (sampai 4 foto), sisanya baru pindah ke halaman berikutnya.

### 2026-11-11 · NantaPakeAI
- Aplikasi album 0.3.0, **tampilan baru** sesuai desain Figma "Editing Album LW": bilah menu (File, Edit, Foto, Album, Halaman, Tampilan, Bantuan; Alt+huruf membuka menu), bilah modul (Kurasi, Tata letak, Sampul, Ekspor) dan bilah status di bawah; beranda, papan produksi, Kurasi, editor, Sampul, Ekspor, dan semua dialog digambar ulang (tema gelap, Inter, ikon). **Sistem pintasan keyboard** baru: satu daftar untuk menu, tooltip, dan lembar pintasan (Ctrl+/), pintasan bisa diubah sendiri dengan peringatan bentrok (Ctrl+,), pintasan satu huruf tidak aktif saat mengetik, pintasan tetap jalan setelah mengklik tombol, Spasi ditahan untuk menggeser kanvas, Ctrl+=/−/0 untuk zoom, Tab menyembunyikan panel, F11 layar penuh. Pindah modul kini **Ctrl+Alt+1–4** (sebelumnya Ctrl+1–4; angka 1–5 tetap untuk bintang). Baru juga: pemeriksaan sebelum ekspor (bingkai kosong, resolusi rendah, catatan revisi terbuka, sampul) dengan tombol langsung ke halamannya, ukuran bingkai dalam mm dan tanda resolusi rendah di halaman, histogram jam di saringan Kurasi.
  **Manual:** jalankan ulang workflow "Album app (Windows installer)" untuk installer 0.3.0 (sudah dijalankan dari branch `main-83krjd`).
- Aplikasi album, tahap 4–5: **Papan produksi** di beranda (7 tahap dari Desain sampai Diterima, seret kartu antar kolom; tiap album punya klien, tenggat dengan peringatan ≤ 3 hari, percetakan, biaya cetak, harga jual, resi, catatan; ringkasan selisih jual − biaya); **catatan revisi per halaman** (tanda di daftar spread dan di Semua spread, centang "sudah dikerjakan"); **pilihan huruf sampul**; **preset cetak bernama** (simpan, pakai, hapus, ekspor/impor file untuk dibagi ke laptop lain); Ctrl+1–4 pindah tab, judul jendela memuat nama proyek.
- Aplikasi album, tahap 3 "editor bebas": bingkai bisa **digeser dan diubah ukurannya** langsung di halaman (lingkaran biru untuk menggeser, 8 kotak putih untuk ukuran, Shift menjaga bentuk, magnet ke tepi, tengah, margin, zona aman, dan bingkai lain; Alt tanpa magnet; panah menggeser 0,5 mm, Shift+panah 5 mm); **teks** di halaman dengan 6 font bawaan (Cormorant Garamond, Playfair Display, Lora, Marcellus, Montserrat, Great Vibes), ukuran dalam mm, warna, rata, tebal/miring, jarak huruf, ikut tercetak; **gaya halaman** (warna latar per halaman, garis di sekeliling foto); **salin/tempel tata letak** antarhalaman; tampilan **Semua spread** untuk membaca alur cerita dan menyeret spread ke urutan baru (foto, teks, dan tata letaknya ikut).
- Aplikasi album, tahap 2 "kurasi ribuan foto": kisi yang hanya menggambar baris yang terlihat (lancar untuk ribuan foto, panah atas/bawah per baris); **zoom 100%** (Spasi/Z atau klik di titik yang ingin dicek, seret untuk menggeser); **banding** 2–4 foto berdampingan (C atau Shift+klik); **burst** (foto beruntun < 1,5 detik, kamera sama) dengan saringan "satu foto per burst" dan B untuk "ambil ini saja"; saringan jam pemotretan, kamera, dan "dilewati"; bintang tampil di foto; shortcut tetap bekerja setelah klik kotak centang.
- Aplikasi album (Windows, tahap 1 "pondasi"): folder foto dibaca langsung dari disk dan diingat (membuka proyek lama tidak perlu memilih folder lagi; kalau folder pindah, aplikasi minta lokasi barunya); proyek disimpan sebagai file `.lwalbum` di Documents\LW Album\Proyek dengan 30 versi lama di `.versi` (bisa disalin ke laptop lain, "Buka file proyek lain…"); thumbnail dibuat aplikasi secara paralel dan disimpan di cache; **RAW didukung** (CR2, CR3, NEF, ARW, RAF, ORF, RW2, DNG, dan lainnya, lewat pratinjau JPEG di dalam file RAW; RAW+JPEG dihitung satu foto); foto diurutkan menurut waktu pemotretan (EXIF); ekspor langsung ke folder pilihan dan simpan PDF lewat dialog Windows. Pratinjau web tetap seperti sebelumnya.
- Aplikasi album: tab **Sampul** (foto depan dan belakang, penuh atau berbingkai, judul dan keterangan, judul di punggung, warna, lebar punggung dan lipatan papan hardcover) yang ikut diekspor sebagai `_00_Sampul.jpg`; tombol **PDF pratinjau untuk klien** di Ekspor (kecil, tanpa bleed, nomor halaman di bawah tiap spread, sampul di halaman pertama) untuk dikirim lewat WhatsApp, dan **PDF cetak** resolusi penuh (sampul + semua spread, bleed termasuk, ukuran halaman sesuai cetak) untuk percetakan yang meminta PDF. Proof lewat galeri klien belum (butuh perubahan API dan situs).
- Aplikasi album: **beranda** saat dibuka (proyek baru dengan nama, titik awal ukuran, dan semua properti album yang tetap bisa diubah nanti; daftar proyek terakhir, buka dan hapus). **Pilih semua** di Kurasi. **Album kosong diisi sendiri**: tanpa memilih foto pun editor menampilkan semua foto di kiri untuk diseret ke bingkai; ada kosongkan/hapus bingkai dan tambah spread kosong. Tombol **Properti album** di bilah alat editor untuk mengubah ukuran, orientasi, jumlah halaman, jilid, bleed, dpi, margin, dan latar tanpa pindah ke tab Ekspor. Diperbaiki: tombol Susun otomatis, Susun ulang, Batalkan semua, dan Hapus proyek tidak bereaksi di pratinjau web (kotak konfirmasi bawaan browser diblokir di sana; kini memakai kotak konfirmasi aplikasi sendiri); Acak ulang tidak mengubah apa pun di halaman berisi 1 foto (kini ada 4 variasi 1 foto dengan ruang putih, dan pesan penjelasan kalau tetap tidak ada yang bisa diacak). Ekspor di pratinjau web (yang tidak boleh memilih folder) kini menyimpan semua spread dalam satu file .zip lewat dialog simpan claude.ai; di aplikasi Windows tetap ke folder pilihan. Pratinjau foto tegak di Kurasi tidak lagi mendorong deret thumbnail keluar layar.

### 2026-11-10 · NantaPakeAI
- Aplikasi album (`desktop/`, baru): versi pertama yang bisa dipakai. Buka folder foto → kurasi dengan keyboard (P pilih, X lewati, 1–5 bintang, target jumlah) → album disusun otomatis → edit per halaman (jumlah foto 1–4, pilih template, acak, kunci, seret untuk menukar, perbesar/geser foto, margin, jarak, latar, urungkan) → ekspor JPG per spread dari file asli (A4 mendatar bawaan: 7.087 × 2.551 px, 300 dpi, bleed 3 mm; semua angka bisa diubah) dengan peringatan resolusi rendah. Pekerjaan tersimpan otomatis per nama folder. Belum ada: sampul, PDF pratinjau, proof ke galeri, papan produksi. Situs, admin, dan API tidak berubah.
- Aplikasi album: **template buatan sendiri** (atur kisi, tandai bingkai dengan klik dua sudut, sampai 12 foto per halaman, tersimpan untuk semua album) dan **dua halaman menyambung** untuk jilid layflat (satu spread jadi satu lembar, foto boleh melintasi lipatan; 7 template spread bawaan; jenis jilid dipilih di Ekspor, jilid biasa diberi peringatan).
  **Manual:** untuk installer Windows, buka GitHub → Actions → "Album app (Windows installer)" → Run workflow, lalu unduh dari Artifacts (build Windows belum pernah dijalankan; kabari kalau gagal). Untuk mencoba tanpa installer: `cd desktop && npm install && npm run dev`, buka di Chrome/Edge.
- Rencana proyek aplikasi desktop album foto (membuat, mengedit, mengelola produksi album): `docs/ALBUM_APP_PLAN.md`. Baru usulan; situs, admin, dan API tidak berubah. Keputusan pemilik sudah dicatat di bagian 9: Windows, A4 sebagai ukuran bawaan, album sebagai tambahan berbayar, proof lewat galeri atau PDF WhatsApp, hanya untuk Lintas Waktu, dan jalur "kami yang memilih" dengan kurasi cepat untuk acara ribuan foto.
Semua pengaturan cetak (ukuran, orientasi, bleed, zona aman, jilid, format ekspor) dan tata letak tiap halaman dipilih di aplikasi, dengan nilai bawaan umum dan preset yang bisa disimpan.
  **Manual:** sebelum pesanan cetak pertama, cocokkan preset dengan percetakan yang dipakai.

### 2026-10-11 · NantaPakeAI
- Pemasaran: folder `marketing/` berisi riset pasar fotografi wedding Bali (harga pasar lokal vs asing, pesaing, saluran klien), rencana pemasaran 90 hari (13 Okt 2026 – 10 Jan 2027), daftar 45 calon mitra (kontak masih perlu dicek), dan template pesan EN/ID. Situs tidak berubah.

### 2026-10-08 · NantaPakeAI
- Keamanan: Next.js 16.3.5 → 16.3.8 (menambal celah kritis di gambar share `next/og` dan beberapa celah cache/SSRF), sharp diperbarui; API: Pillow, FastAPI/Starlette, python-multipart, uvicorn, lxml dkk. diperbarui, token admin pindah dari python-jose ke PyJWT (sesi admin yang sedang login tetap berlaku). Audit npm (produksi) dan pip: 0 celah. Logo SVG unggahan kini disajikan tanpa izin skrip. 6 tes keamanan baru (47 tes total). Detail: `docs/PLAN.md` → "Pemeriksaan keamanan".
  **Manual:** setelah deploy, cek Railway hijau dan `/api/health` = ok. Disarankan `SECRET_KEY` di Railway ≥ 32 karakter (log API akan memberi peringatan kalau lebih pendek; menggantinya membuat PIN galeri yang sedang aktif perlu dibagikan ulang, jadi lakukan saat tidak ada galeri berjalan).
- SEO: data terstruktur (schema.org) di semua halaman: profil bisnis foto & film di Bali dengan kontak, Instagram/YouTube, area layanan, rentang harga, dan 7 harga paket/layanan yang diambil dari teks admin (selalu sinkron); FAQ di Layanan (bisa tampil di hasil Google); data karya di halaman proyek. Judul & deskripsi Google baru: "Fotografer & Videografer Wedding di Bali", menyebut Editorial & Model dan duo; halaman Layanan berjudul "Layanan & Harga". Lighthouse SEO 100.
- Aksesibilitas: menu HP yang tertutup tidak lagi bisa dijangkau dengan Tab/pembaca layar; abu-abu teks (`mute`) sedikit digelapkan (#77756F → #74726C) agar lolos kontras WCAG AA. Skor aksesibilitas 92 → 96.
- Judul beranda di Google/tab: "Lintas Waktu Visual — Fotografer & Videografer Wedding di Bali"; nama situs untuk Google "Lintas Waktu Visual" (sama dengan kata yang dicari orang). Tampilan situs tetap "Lintas Waktu". Isi Google Business Profile siap salin: `docs/GOOGLE_BUSINESS.md`.
  **Manual:** buat Google Business Profile di business.google.com (panduan di file itu). Kalau judul Meta pernah diedit di Admin → Site text, versi admin yang tampil.
- Teks abu-abu dibuat lebih mudah dibaca: abu-abu isi (`mute`) #66645F dan abu-abu tersier (`faint`, mis. nomor langkah, hak cipta, Bali time) #75736D; keduanya lolos kontras WCAG AA, tingkatannya tetap. Aksesibilitas 100 di beranda, Layanan, Kontak.
  **Manual:** kalau judul/deskripsi pernah diedit di Admin → Site text (bagian Meta), versi admin yang tampil; samakan atau kosongkan. Cek hasilnya di search.google.com/test/rich-results dengan alamat beranda dan /services.
- Sumber animasi logo (Golden Hour, Terbit, Melintas) disimpan di `brand/motion/` beserta cara render ke MP4 dan overlay ProRes transparan (`brand/motion/README.md`). Video tidak disimpan di repo.

### 2026-10-05 · NantaPakeAI
- Domain: alamat situs diseragamkan ke `www.lintaswaktuvisual.com` (env `NEXT_PUBLIC_SITE_URL`, apex dialihkan 308). Sitemap dan link share kini memakai www, supaya Google tidak memegang dua alamat (ikon lama di hasil pencarian ikut diperbarui).
  **Manual:** kirim ulang sitemap `https://www.lintaswaktuvisual.com/sitemap.xml` di Search Console dan minta pengindeksan `https://www.lintaswaktuvisual.com/`.
- Beranda lebih lengkap: **Cara kami bekerja** (4 langkah: ngobrol → kunci tanggal → hari-H → galeri privat), **Paket & harga** (paket wedding dengan IDR/USD + harga mulai Pre-wedding, Acara, Editorial, Personal), **FAQ** (4 pertanyaan teratas, sisanya di Layanan), dan **Cek tanggal** di ajakan penutup: pilih tanggal → form Contact terbuka dengan jenis Wedding dan tanggal sudah terisi. Lighthouse beranda tetap 96, CLS 0.
  **Manual:** teks baru bisa diedit di Admin → Site text → Home (Cara kami bekerja, catatan harga); harga tetap dari tab Packages dan Services.

### 2026-10-01 · NantaPakeAI
- Logo baru **Gerbang Waktu** (gerbang, jalan yang melintas, matahari emas; tulisan LINTAS WAKTU dalam Marcellus) di seluruh situs: nav, menu HP, footer; galeri klien (layar pembuka, PIN, terima kasih); admin dan login admin; halaman cek invoice dan kop invoice. Favicon, ikon iPhone, dan gambar share (WhatsApp/Instagram) ikut baru. Emas Senja `#C8832F` jadi satu-satunya warna aksen (juga tombol pilih di galeri klien, dulu emas pucat). Aturan logo: `docs/BRAND.md` → 1a. Skor Lighthouse dan CLS tidak berubah.
  **Manual:** ganti foto profil Instagram/WhatsApp dengan `web/public/brand/avatar-1080.png` (atau `-dark`). Kalau di Admin → Settings pernah diunggah logo galeri atau nama studio diisi selain "Lintas Waktu", itu yang tampil di galeri klien, bukan logo baru. Pratinjau link lama di WhatsApp bisa masih menampilkan gambar lama sampai cache-nya habis.
- Nav: logo kini tersusun (gerbang di atas, LINTAS WAKTU, deskriptor) dalam satu poros tengah, simetris dengan menu kiri-kanan; garis bawah huruf wordmark di HP tidak lagi terpotong. Ikon di hasil Google sebelumnya adalah favicon bawaan Next/Vercel; file sudah diganti, Google memperbaruinya sendiri.
  **Manual:** di Google Search Console, minta indeks ulang beranda (Inspeksi URL → Minta pengindeksan) agar ikon baru lebih cepat muncul.
- Galeri klien: kartu pembuka memainkan animasi logo **Terbit** (gerbang muncul, jalan setapak terbentuk, matahari terbit, nama muncul per huruf), lalu "Galeri untuk …" menyusul; kartu tampil ±1 detik lebih lama. Hanya untuk sesi bernama Lintas Waktu tanpa logo unggahan. CSS saja (transform/opacity), tidak tampil untuk pengunjung yang mematikan animasi.

### 2026-09-29 · Yukti
- Admin → sesi: peringatan merah kalau paket lebih besar dari jumlah foto di folder (klien tidak akan pernah bisa memenuhinya). Login admin salah password kini "Wrong password" (admin berbahasa Inggris).
- Galeri klien (ID): sapaan seragam "kamu" (sebelumnya campur "Anda" di dialog kirim dan pratinjau album).
- Beranda (EN & ID) kembali punya judul halaman (tab browser, Google, bookmark); sebelumnya kosong.
- Header keamanan (seperti photo-selection-platform): situs tidak bisa dibingkai situs lain; galeri klien, invoice, dan admin tidak diindeks mesin pencari dan alamatnya tidak bocor ke situs lain lewat referrer.
- Form Contact: pesan tidak lagi hilang diam-diam (kalau API gagal, pengunjung diarahkan ke WhatsApp/email, bukan "terkirim"); batas 5 pesan/10 menit kini per pengunjung, bukan untuk seluruh situs; tombol "Lanjutkan di WhatsApp" menyiapkan pesan dalam bahasa pengunjung.
  **Manual:** pastikan `REVALIDATE_SECRET` terisi sama di Vercel dan Railway (sudah dipakai untuk revalidasi).

### 2026-09-29 · NantaPakeAI
- Kategori baru **Editorial & Model**: filter di Work, kartu di Services, pilihan di form Contact, kategori proyek/kalender di admin, slot foto "Services · Editorial & Model" di Site images.
- Teks situs sebagai duo (fotografer + videografer), bukan satu orang atau "studio": About, "Di balik kamera", pengantar Services, menu "Tentang kami". `docs/BRAND.md` diperbarui (nama, skala duo, spesialisasi).
  **Manual:** kalau teks About/Services pernah diedit di Admin → Site text, versi admin yang tampil. Cek dan sesuaikan di sana. Pilih foto untuk slot Editorial di Admin → Site images.
- Harga baru (tingkat freelancer pemula): paket wedding Essential Rp 2,5 jt · **Duo** (dulu Signature) Rp 4 jt · Full Story Rp 5 jt; layanan mulai Rp 500 rb (Personal), 750 rb (Editorial), 1,5 jt (Pre-wedding, Acara), 2,5 jt (Wedding); film saja di catatan paket. Pilihan budget di form Contact jadi < 1 jt · 1–3 jt · 3–5 jt · > 5 jt (inquiry lama tetap terbaca). "Pajak 11%" dihapus dari catatan harga.
  **Manual:** kalau paket/harga pernah diedit di Admin → Site text, versi admin yang tampil. Kosongkan atau samakan di sana.
- Paket: **Duo** diberi label "Rekomendasi kami", baris "Hemat Rp 2 jt dibanding foto + film terpisah", latar sedikit terang, dan tombol terisi. Full Story dirampingkan (Duo + pre-wedding 2 jam); film upacara utuh jadi tambahan Rp 750 rb. Catatan harga + FAQ baru: maksimal 8 wedding per bulan, DP 30% mengunci tanggal, pelunasan H-7. Label dan baris hemat bisa diubah atau dikosongkan per paket di Admin → Site text (kolom Badge, Note).
- Detail visual tahap 1: jam Bali + golden hour hari ini di footer dan Contact (dihitung di browser, diperbarui per menit); foto muncul dari warna kertas hangat saat termuat (kecuali hero/banner); penanda waktu (garis + titik) di footer dan Services; teks tanpa kata yatim dan judul seimbang; footer "Kembali ke awal" + "Dibuat pelan-pelan di Bali". Aturan performa baru di `CLAUDE.md`; patokan Lighthouse sebelum/sesudah di `docs/PLAN.md`.
- Detail visual tahap 2: cap pos "Diterima" bertanggal saat form Contact terkirim; halaman 404 dengan satu foto seperti cetakan lepas + "Lihat karya kami", kini juga untuk alamat salah di bawah /id/… (sebelumnya jatuh ke 404 bawaan berbahasa Inggris tanpa menu); huruf awal besar dan paragraf di cerita proyek; tanda kutip besar di testimoni; foto hero bergerak sangat pelan saat dibuka; garis progres baca tipis di halaman proyek (tanpa JS). JS tidak bertambah, CLS 0.

### 2026-09-28 · Yukti
- Galeri klien: intro (tagline), judul pratinjau link (WhatsApp) dan bahasa halaman kini mengikuti bahasa klien yang dipilih di sesi; sebelumnya tetap Inggris.

### 2026-09-28 · NantaPakeAI
- Repo siap dikerjakan bersama: `docs/CONTEXT.md` (konteks lengkap untuk kolaborator dan Claude-nya), catatan perubahan ini, aturan commit & branch di `CLAUDE.md`, template pull request.

### 2026-09-26 · NantaPakeAI
- Footer & halaman Contact: logo WhatsApp, Email, Instagram, YouTube. Kolom YouTube baru di Admin → Site settings.
  **Manual:** isi link/@handle YouTube di Admin → Site settings.
- Foto proyek tampil utuh sesuai bentuknya. Admin bisa mengatur bingkai foto halaman dan cover proyek (titik fokus, zoom, tampil utuh).
- Dokumentasi: DNS pindah ke Cloudflare.

### 2026-09-25 · NantaPakeAI
- Galeri klien: setelah mengirim, "View my selection" hanya bisa dilihat. Pesan WhatsApp dan galeri memakai bahasa klien (EN/ID per sesi).
- Admin → Site text: semua teks situs publik (EN/ID) bisa diedit, termasuk paket & harga.
- Menu situs: link Home.
- Galeri klien: foto tampil sesuai bentuknya (baris rata), tombol lebih besar, gestur lightbox (geser, cubit, geser-bawah tutup), tombol back menutup overlay, panduan harus ditutup dulu, bilah pilihan menempel di bawah.
- Galeri besar (±800 foto): hanya baris dekat layar yang dipasang; pilihan tersimpan & tersinkron antarperangkat; pemanasan cache lanjut setelah restart; peringatan saat membagikan galeri yang belum siap.
- Railway: API tetap bisa start saat volume penuh; cache foto menyisakan ruang disk. Railway & Vercel pindah ke Singapura.
- Drive: daftar folder kosong tidak lagi di-cache.

### 2026-09-24 · NantaPakeAI
- Galeri klien tidak lagi error 500 kalau pencatatan kunjungan gagal.

### 2026-09-23 · NantaPakeAI
- Siap produksi: API di Railway (volume, `$PORT`, service account dari env), web di Vercel memanggil API lewat domain yang sama. Situs live.
- `ADMIN_PASSWORD_RESET` untuk memulihkan password admin yang lupa.

### 2026-09-19 s.d. 2026-09-22 · NantaPakeAI
- Situs publik (Home, Work, Services, About, Contact), arah desain *classic editorial*, SEO.
- Backend dari photo-selection-platform: admin sesi pemilihan foto, galeri klien ber-PIN `/g/<slug>`, pratinjau album.
- Proyek portofolio & film dari API; foto halaman dipilih dari folder Drive di admin.
- Invoice (tulis, bagikan, cetak, tandai lunas, kode verifikasi + QR) dalam bahasa klien.
- Kalender & booking khusus admin.
