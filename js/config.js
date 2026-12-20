/* Tamadien — konfigurasi aplikasi.
   FIREBASE diisi dari Firebase Console → Project settings → Your apps → Web app.
   Selama masih berisi "PASTE", aplikasi otomatis memakai Mode Demo (localStorage). */
window.TD_CONFIG = {
  VERSION: '2.0.0',
  UPDATE_URL: '',
  FIREBASE: {
    apiKey: 'PASTE_API_KEY',
    authDomain: 'PASTE.firebaseapp.com',
    projectId: 'PASTE_PROJECT_ID',
    storageBucket: 'PASTE.appspot.com',
    messagingSenderId: 'PASTE_SENDER_ID',
    appId: 'PASTE_APP_ID'
  }
};

window.TD_FIREBASE_READY = function () {
  var f = window.TD_CONFIG.FIREBASE || {};
  return !!(f.apiKey && String(f.apiKey).indexOf('PASTE') !== 0 && f.projectId && String(f.projectId).indexOf('PASTE') !== 0);
};
