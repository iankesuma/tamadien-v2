/* Tamadien — konfigurasi aplikasi.
   FIREBASE diisi dari Firebase Console → Project settings → Your apps → Web app.
   Selama masih berisi "PASTE", aplikasi otomatis memakai Mode Demo (localStorage). */
window.TD_CONFIG = {
  VERSION: '2.4.2',
  UPDATE_URL: '',
  FIREBASE: {
      "apiKey": "AIzaSyD9HpMYndcgXBtP0C2vI_wdApw69lely1U",
      "authDomain": "tamadien.firebaseapp.com",
      "projectId": "tamadien",
      "storageBucket": "tamadien.firebasestorage.app",
      "messagingSenderId": "253892087586",
      "appId": "1:253892087586:web:ab306ffd7463d711f75f7b"
  }
};

window.TD_FIREBASE_READY = function () {
  var f = window.TD_CONFIG.FIREBASE || {};
  var key = String(f.apiKey || ''), pid = String(f.projectId || '');
  /* apiKey web Firebase selalu 39 karakter diawali AIza; placeholder/terpotong = Mode Demo */
  return /^AIza[0-9A-Za-z_-]{35}$/.test(key) && !!(pid && pid.indexOf('PASTE') !== 0);
};
