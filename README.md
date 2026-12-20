# Tamadien v2 — Tumbuhkan Kebaikan

Aplikasi Android keluarga: **anak** melaporkan kegiatan baik (ibadah, sekolah, rumah), **orang tua** mengonfirmasi lewat HP-nya, anak dapat poin & XP, dan hewan peliharaannya tumbuh **telur → bayi → remaja → dewasa**.

Dibangun dengan stack ringan: HTML + CSS + vanilla JS, dibungkus **Capacitor 8**, data di **Firebase Authentication + Cloud Firestore**, notifikasi **FCM** (push) + notifikasi lokal.

## Isi repo

```
index.html          SPA shell (splash, pilih peran, login orang tua/anak, shell aplikasi)
css/app.css         tema pastel hangat
js/config.js        konfigurasi Firebase web (TD_CONFIG.FIREBASE)  ← isi di sini
js/tasks.js         34 kegiatan bawaan (Ibadah/Sekolah/Rumah)
js/pet.js           6 hewan × 4 fase sprite SVG prosedural
js/ui.js            util (toast, modal, kode anak, tanggal lokal)
js/backend.js       lapisan data: Firebase (produksi) / Demo lokal (tanpa setup)
js/notify.js        FCM push + notifikasi lokal
js/app.js           router + layar orang tua & anak
vendor/             Firebase JS SDK compat (app, auth, firestore) — di-bundle lokal
privacy.html        kebijakan privasi (juga disalin ke docs/ untuk hosting)
firestore.rules     aturan keamanan per keluarga
functions/          Cloud Functions: push ke orang tua saat lapor, ke anak saat dikonfirmasi
android/            proyek Capacitor (Java, ikon telur, splash)
.github/workflows/build-apk.yml   CI: build debug + release APK + AAB, tanda tangan, verifikasi, rilis
```

## Alur aplikasi

1. **Pilih peran** — "Saya Orang Tua" atau "Saya Anak".
2. **Orang tua** daftar/masuk (email + kata sandi). Membuat profil anak (nama + hewan), lalu mendapat **kode anak 8 karakter**.
3. **Anak** masuk dengan kode itu di HP-nya. Melihat kegiatan baik; tap **Lapor** → status *menunggu*.
4. **Orang tua** menerima notifikasi + melihat laporan; **Setujui** → poin & XP masuk ke anak (transaksi Firestore), anak melihat perayaan 🎉.
5. **Hewan peliharaan** tumbuh dari XP: Telur (0) → Bayi (50) → Remaja (150) → Dewasa (400).

## Setup Firebase (wajib untuk sinkron 2 HP + notifikasi)

1. Buat project di <https://console.firebase.google.com> (paket Spark cukup untuk Auth + Firestore).
2. **Authentication → Sign-in method → Email/Password → Enable**.
3. **Firestore Database → Create database** (mode production).
4. **Project settings → Your apps → Web app** → salin konfigurasi ke `js/config.js` bagian `FIREBASE`.
5. **Project settings → Your apps → Android app** dengan package `id.tamadien.app` → unduh `google-services.json` → simpan di `android/app/google-services.json`.
6. Terapkan aturan: `firebase deploy --only firestore:rules` (atau tempel isi `firestore.rules` di console).
7. (Disarankan) Deploy Cloud Functions agar push jalan saat aplikasi tertutup:
   `npm --prefix functions install && firebase deploy --only functions` — butuh paket Blaze.
   Tanpa Functions, notifikasi tetap muncul saat aplikasi orang tua sedang terbuka (notifikasi lokal).

### Untuk CI GitHub Actions (secret repo)

| Secret | Isi |
|---|---|
| `TD_FIREBASE_CONFIG` | JSON konfigurasi web Firebase (satu baris) — disuntik ke `js/config.js` saat build |
| `TD_GOOGLE_SERVICES_JSON_B64` | `base64 -w0 android/app/google-services.json` |
| `TD_KEYSTORE_B64` | `base64 -w0 tamadien-release.p12` |
| `TD_KEYSTORE_PASSWORD`, `TD_KEY_PASSWORD`, `TD_KEY_ALIAS` | kredensial keystore (`amalquest`) |

Jika secret Firebase kosong, APK tetap terbangun dalam **Mode Demo** (localStorage, tanpa sinkron).

## Perintah

```bash
npm install
node sync_www.js                                  # root → www/
npx cap sync android                              # www → android assets
python -m http.server 8771 --bind 127.0.0.1       # coba di browser
```

Build APK/AAB dilakukan CI pada setiap push `main` (`.github/workflows/build-apk.yml`), hasil: `Tamadien-<versi>-debug.apk`, `-release.apk`, `-release.aab` + GitHub Release `v<versi>-apk`.

Bump versi: `client` → `android/app/build.gradle` (`versionCode` + `versionName`), `package.json`, `js/config.js` (`VERSION`), dan query `?v=` di `index.html`.
