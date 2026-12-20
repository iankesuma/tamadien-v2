# Play Store — Tamadien v2

## Identitas

| Item | Nilai |
|---|---|
| Nama aplikasi | Tamadien — Tumbuhkan Kebaikan |
| Package | `id.tamadien.app` |
| versionCode / versionName | 3 / 2.0.0 |
| targetSdk / compileSdk | 36 / 36 |
| minSdk | 24 (Android 7.0) |
| Kategori | Pendidikan / Gaya Hidup (bukan game) |
| Harga | Gratis (sarankan: tanpa iklan, tanpa pembelian) |
| Ikon | telur pixel-art (sama dengan Tamadien v1) |
| Signing | `amalquest-release.p12`, DN `CN=Ian Kesuma, O=AmalQuest, C=ID` |

Package `id.tamadien.app` dipertahankan dari v1 supaya jalur pembaruan untuk pemasangan lama tetap ada (kunci tanda tangan sama).

## Izin Android

| Izin | Alasan | Data safety |
|---|---|---|
| `INTERNET` | Firebase Auth/Firestore/FCM | — |
| `POST_NOTIFICATIONS` | Notifikasi laporan & konfirmasi | — |
| `VIBRATE` | Umpan balik getar | — |

`allowBackup=false`, `usesCleartextTraffic=false`, portrait. Layanan notifikasi (FCM) menambah izin internal dari plugin; tidak ada lokasi/kamera/mikrofon/kontak.

## Data safety (isi Play Console)

- **Data dikumpulkan:** Email (orang tua), Nama (nama panggilan anak), ID perangkat (token FCM).
- **Tujuan:** fungsi aplikasi (manajemen akun, sinkronisasi keluarga, notifikasi). Tidak untuk iklan.
- **Dibagikan ke pihak ketiga?** Tidak (diproses Google Firebase sebagai penyedia).
- **Dienkripsi saat transit:** Ya. **Penghapusan data:** tersedia lewat menu Anak (hapus profil) dan email kontak.
- **Anak:** aplikasi dipasang/diatur orang tua; anak usia 4–12 dapat memakainya di bawah akun orang tua. Kategori konten: *Bukan untuk anak di bawah 13* bila listing diarahkan ke orang tua — atau pilih *Anak* hanya jika siap Families Policy (tidak ada iklan/lokasi — aplikasi ini tidak memakai keduanya, tetapi verifikasi ulang sebelum memilih).

## Teks listing (saran)

**Judul (≤30):** `Tamadien: Kebaikan Anak`

**Deskripsi singkat (≤80):** `Anak lapor kegiatan baik, orang tua konfirmasi, hewan peliharaan tumbuh.`

**Deskripsi lengkap:**

> Tamadien membantu keluarga membiasakan kegiatan baik setiap hari: sholat, mengaji, hafalan, belajar, PR sekolah, dan membantu di rumah.
>
> CARA KERJA
> • Orang tua membuat profil anak lalu membagikan kode anak 8 karakter.
> • Anak masuk di HP-nya dan melaporkan kegiatan baik yang sudah dikerjakan.
> • Orang tua menerima notifikasi, lalu mengonfirmasi (setujui/tolak).
> • Setiap kegiatan yang disetujui memberi poin dan XP.
>
> HEWAN PELIHARAAN
> XP menumbuhkan hewan pilihan anak: dari telur → bayi → remaja → dewasa dengan penampilan berbeda di setiap fase.
>
> FITUR
> • 34 kegiatan bawaan (Ibadah, Sekolah, Rumah) + tugas buatan orang tua
> • Konfirmasi dua arah dengan notifikasi (push FCM)
> • 6 hewan peliharaan pilihan: kucing, kelinci, burung, ikan, beruang, rusa
> • Tidak ada iklan, tidak ada pelacakan, tidak meminta lokasi/kontak/galeri
>
> Cocok untuk anak SD dan orang tua yang ingin mendampingi kebiasaan baik tanpa ribet.

## Catatan reviewer / uji coba

- **Login orang tua:** email + kata sandi (buat akun baru dari aplikasi).
- **Login anak:** kode 8 karakter dari menu Anak orang tua. Reviewer dapat membuat anak sendiri dari akun orang tua yang dibuatnya.
- Mode Demo aktif hanya bila konfigurasi Firebase tidak disertakan (build CI tanpa secret); build Play wajib menyertakan `TD_FIREBASE_CONFIG` + `TD_GOOGLE_SERVICES_JSON_B64`.
- Notifikasi butuh Cloud Functions (`functions/`) untuk jalan saat app tertutup; saat app terbuka, notifikasi lokal otomatis muncul.

## Checklist unggah

- [ ] Isi `TD_FIREBASE_CONFIG` + `TD_GOOGLE_SERVICES_JSON_B64` di repo secrets, push ulang agar build menyertakan Firebase.
- [ ] Uji akun tester: daftar orang tua → tambah anak → login anak → lapor → setujui → poin & fase pet.
- [ ] Uji notifikasi di perangkat fisik.
- [ ] Privacy policy URL: `https://iankesuma.github.io/tamadien-v2-privacy/` (host `docs/privacy.html`) — atau URL hosting lain.
- [ ] Upload AAB ke Play Console → closed testing → produksi.
- [ ] Data safety sesuai tabel di atas; konten rating: semua usia (tanpa iklan).
- [ ] Simpan APK/AAB versi rilis di `Documents\Tamadien V2 APK\`.
