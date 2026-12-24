# Play Store — Tamadien v2

Status terakhir: **siap upload** (v2.4.3 / versionCode 21). Semua angka di dokumen ini dicek dari AAB rilis.

## Identitas

| Item | Nilai |
|---|---|
| Nama aplikasi | Tamadien — Tumbuhkan Kebaikan |
| Package | `id.tamadien.app` |
| versionCode / versionName | 21 / 2.4.3 |
| targetSdk / compileSdk | 36 / 36 (Android 16) |
| minSdk | 24 (Android 7.0) |
| ABI | armeabi-v7a, arm64-v8a, x86, x86_64 (4 native lib `.so`, all 16 KB aligned, AGP 8.13.0) |
| Ukuran | AAB ±23,7 MB unduhan (±30,2 MB isi) |
| Kategori | Pendidikan (Education) / Cocok juga Gaya Hidup |
| Harga | Gratis, tanpa iklan, tanpa pembelian dalam app |
| Ikon | `Play Assets/play-icon-512.png` (512×512 RGBA) |
| Feature graphic | `Play Assets/feature-graphic-1024x500.png` (1024×500) |
| Screenshot | 7 file `Play Assets/screenshot-*.png` (1080×1920, UI v2.4.3 dengan 50 karakter HD) |
| Signing | upload key `amalquest-release.p12`, DN `CN=Ian Kesuma, O=AmalQuest, C=ID`, SHA-256 `d766dc2c3442a8c5832acc3cb507cf6857702041881adb56ca182b3e8655136b` |
| Upload key backup | `C:\Users\lenovo\Documents\AmalQuest\keys\amalquest-release.p12` (juga `.b64`) — **backup ganda** |
| Privacy policy URL | `https://iankesuma.github.io/tamadien-v2/privacy.html` |
| Hapus akun URL | `https://iankesuma.github.io/tamadien-v2/hapus-akun.html` |
| Repo | `https://github.com/iankesuma/tamadien-v2` |

Package `id.tamadien.app` dipertahankan dari v1 supaya jalur pembaruan tetap ada (kunci tanda tangan sama).

## Izin Android

| Izin | Alasan |
|---|---|
| `INTERNET` | Firebase Auth/Firestore/FCM |
| `POST_NOTIFICATIONS` | Notifikasi laporan & konfirmasi |
| `VIBRATE` | Umpan balik getar |

Tidak ada lokasi, kamera, mikrofon, kontak, maupun `AD_ID`. `allowBackup=false`, `usesCleartextTraffic=false`, portrait.

## Data safety (isi Play Console)

- **Data dikumpulkan:** Email (orang tua), Nama panggilan (anak), Aktivitas dalam aplikasi (daftar tugas & laporan kegiatan, poin/XP), ID perangkat/token FCM.
- **Tujuan:** fungsi aplikasi (akun, sinkronisasi keluarga, notifikasi). **Tidak** untuk iklan dan **tidak** untuk analitik pihak ketiga.
- **Dibagikan ke pihak ketiga?** Tidak (hanya diproses Google Firebase sebagai penyedia infrastruktur).
- **Dienkripsi saat transit:** Ya (TLS). **Dihapus pengguna:** bisa tiap saat — *Profil → Hapus Akun & Semua Data* (instan) atau *menu Anak → Hapus* per anak; juga lewat email di halaman `hapus-akun.html`.
- **Anak:** aplikasi dipasang/diatur orang tua; anak masuk dengan kode 8 karakter tanpa email sendiri. Target usia pemakai anak SD (7–12) dengan pendampingan ortu — lengkapi **Families Policy** di Play Console (tidak ada iklan ✓, tidak ada pelacakan ✓, privacy policy ✓).

## Teks listing

**Judul (≤30):** `Tamadien: Kebaikan Anak`

**Deskripsi singkat (≤80):** `Anak lapor kegiatan baik, orang tua konfirmasi, karakter HD tumbuh berkembang.`

**Deskripsi lengkap:**

> Tamadien membantu keluarga membiasakan kegiatan baik setiap hari: sholat, mengaji, hafalan, belajar, PR sekolah, dan membantu di rumah.
>
> CARA KERJA
> • Orang tua membuat profil anak lalu membagikan kode anak 8 karakter.
> • Anak masuk di HP-nya dan melaporkan kegiatan baik yang sudah dikerjakan.
> • Orang tua menerima notifikasi, lalu mengonfirmasi (setujui/tolak), bisa sekaligus banyak.
> • Setiap kegiatan yang disetujui memberi poin dan XP.
>
> KARAKTER HD YANG TUMBUH
> XP menumbuhkan karakter pilihan anak dari telur → bayi → remaja → dewasa. Tersedia 50 karakter HD dalam 5 grup: Naga & Dino, Laut & Es, Langit, Rimba, Api & Bayangan.
>
> FITUR
> • 150 kegiatan bawaan (Ibadah, Sekolah, Rumah) terurut dari bangun tidur sampai waktu tidur + tugas buatan orang tua & anak
> • Buku hadiah (goals): orang tua menetapkan target poin untuk hadiah yang diinginkan anak (sepeda, boneka, buku, dll)
> • Riwayat berbentuk kalender bulanan
> • 15 mini game seru 100 stage untuk menambah koin toko
> • Lupa kata sandi via email, dan hapus akun & data langsung dari aplikasi
> • Tidak ada iklan, tidak ada pelacakan, tidak meminta lokasi/kontak/galeri
>
> Cocok untuk anak SD dan orang tua yang ingin mendampingi kebiasaan baik tanpa ribet.

## Catatan reviewer / App access

- Login **orang tua**: email + kata sandi (bisa daftar akun baru langsung dari aplikasi, email apa pun yang valid — **disarankan isi langkah ini di kolom App access**).
- Login **anak**: kode 8 karakter yang didapat setelah orang tua menambahkan anak di menu **Anak → + Tambah Anak** (pilih karakter HD → Buat & dapatkan kode).
- Akun uji yang sudah ada (bila masih aktif): `uji.flow@contoh.id` (kata sandi ada di catatan internal pemilik, jangan tulis di listing). Reviewer juga bisa membuat akun sendiri dari layar Masuk → Daftar.
- Mode Demo hanya aktif bila konfigurasi Firebase tidak disertakan; build Play wajib memuat `TD_FIREBASE_CONFIG` + `TD_GOOGLE_SERVICES_JSON_B64`.
- Push notifikasi saat app tertutup membutuhkan Cloud Functions (Blaze) yang belum di-deploy; notifikasi lokal/foreground tetap muncul saat app dibuka.

## Checklist unggah (Play Console)

- [x] AAB release v2.4.3 (21) ditanda tangani upload key: `Documents\Tamadien V2 APK\Tamadien-2.4.3-release.aab`
- [x] targetSdk 36, 64-bit, 16 KB page size aligned
- [x] Ikon 512×512 (baru), feature graphic 1024×500 (baru, karakter HD), 7 screenshot 1080×1920 (UI v2.4.3)
- [x] Privacy policy URL aktif + halaman hapus akun aktif (`/hapus-akun.html`)
- [x] Fitur hapus akun di dalam app: **Profil → Hapus Akun & Semua Data** (konfirmasi kata sandi; menghapus akun auth + profil anak + tugas + laporan + token + hadiah)
- [x] `docs/PLAYSTORE.md` diperbarui
- [ ] Play Console → **App access**: pilih "semua konten di balik login" lalu tulis langkah/kredensial reviewer
- [ ] Play Console → **Data safety**: isi sesuai bagian di atas
- [ ] Play Console → **Content rating** (kuesioner IARC): pilih kategori Pendidikan/Referensi, isi konten buatan pengguna (judul kegiatan custom & laporan teks) dengan jujur
- [ ] Play Console → **Ads**: "Tidak ada iklan"
- [ ] Play Console → **Target audience & content**: pilih kelompok usia anak (7–12) + lengkapi **Families Policy** (privacy policy, tidak ada iklan, tidak ada pelacakan)
- [ ] Play Console → **Store listing**: judul, deskripsi singkat/lengkap, ikon, feature graphic, 7 screenshot, email kontak
- [ ] Play Console → **App category**: Education (atau Parenting/Lifestyle)
- [ ] Upload AAB → **Closed testing** (akun personal baru wajib 12 tester × 14 hari; akun organisasi tidak wajib) → **Produksi**
- [ ] Opsional: deploy Cloud Functions (`firebase deploy --only functions`, perlu Blaze) agar push notif saat app tertutup aktif

## Verifikasi cepat sebelum upload (opsional)

- Install `Tamadien-2.4.3-release.apk` di HP Android 15/16 → cek edge-to-edge (status bar & nav bar), login ortu, tambah anak (modal layar penuh), login anak, lapor, setujui, lupa sandi, hapus akun uji.
- Cek `https://iankesuma.github.io/tamadien-v2/hapus-akun.html` bisa dibuka dan email link berfungsi.
