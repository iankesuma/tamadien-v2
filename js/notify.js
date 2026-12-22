/* Tamadien — notifikasi: push FCM (native, @capacitor/push-notifications) +
   notifikasi lokal saat aplikasi terbuka (pengganti saat Cloud Function belum aktif). */
(function () {
  'use strict';

  var seq = 5000;
  function cap() { return (window.Capacitor && window.Capacitor.Plugins) || {}; }
  function isNative() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }

  function local(title, body, extra) {
    var LN = cap().LocalNotifications;
    if (LN && LN.schedule) {
      try {
        LN.schedule({
          notifications: [{
            id: ++seq,
            title: title,
            body: body,
            extra: extra || {}
          }]
        }).catch(function () {});
        return;
      } catch (e) {}
    }
    if (window.Notification && Notification.permission === 'granted') {
      try { new Notification(title, { body: body }); } catch (e) {}
    }
  }

  var pushReady = false;
  var pushToken = null;
  var tokenCb = null;
  var listening = false;
  var pushHandles = [];
  var regTimer = null;
  function removePushHandles() {
    pushHandles.forEach(function (h) { try { if (h && h.remove) h.remove(); } catch (e) {} });
    pushHandles = [];
  }
  function ensureChannel(PN) {
    /* Android 8+: channel 'default' (dipakai FCM) harus ada agar notifikasi muncul sebagai heads-up + suara */
    try {
      if (PN.createChannel) {
        PN.createChannel({ id: 'default', name: 'Tamadien', description: 'Notifikasi laporan & persetujuan', importance: 5, visibility: 1, vibration: true, sound: 'default' }).catch(function () {});
      }
    } catch (e) {}
  }
  /* Aman dipanggil setiap login: listener dipasang sekali (dihapus dulu bila mendaftar ulang),
     ada timeout pendaftaran supaya kegagalan tidak mengunci percobaan berikutnya. */
  function initPush(onToken) {
    tokenCb = onToken || null;
    var PN = cap().PushNotifications;
    if (!isNative() || !PN) return Promise.resolve(false);
    if (listening) {
      if (pushToken && tokenCb) { try { tokenCb(pushToken); } catch (e) {} }
      return Promise.resolve(!!pushToken);
    }
    if (pushReady) return Promise.resolve(false);
    pushReady = true;
    removePushHandles();
    return new Promise(function (resolve) {
      var settled = false;
      function done(v) { if (settled) return; settled = true; if (regTimer) { clearTimeout(regTimer); regTimer = null; } resolve(!!v); }
      try {
        Promise.resolve(PN.addListener('registration', function (t) {
          if (t && t.value) {
            pushToken = t.value;
            if (tokenCb) { try { tokenCb(pushToken); } catch (e) {} }
          }
          done(true);
        })).then(function (h) { pushHandles.push(h); }, function () {});
        Promise.resolve(PN.addListener('registrationError', function (e) {
          console.warn('Push registration error', e);
          pushReady = false; listening = false;
          removePushHandles();
          done(false);
        })).then(function (h) { pushHandles.push(h); }, function () {});
        Promise.resolve(PN.addListener('pushNotificationActionPerformed', function () {
          window.dispatchEvent(new CustomEvent('td-push-open'));
        })).then(function (h) { pushHandles.push(h); }, function () {});
        PN.requestPermissions().then(function (r) {
          if (r && r.receive === 'granted') {
            ensureChannel(PN);
            listening = true;
            PN.register();
            /* jangan biarkan pushReady terkunci bila registration tidak pernah datang */
            regTimer = setTimeout(function () {
              if (!pushToken) { pushReady = false; done(false); }
            }, 12000);
          } else {
            pushReady = false;
            done(false);
          }
        }).catch(function () { pushReady = false; done(false); });
      } catch (e) { pushReady = false; done(false); }
    });
  }

  function requestLocalPermission() {
    var LN = cap().LocalNotifications;
    if (LN && LN.requestPermissions) {
      try { LN.requestPermissions().catch(function () {}); } catch (e) {}
      return;
    }
    if (window.Notification && Notification.permission === 'default') {
      try { Notification.requestPermission(); } catch (e) {}
    }
  }

  window.TD_NOTIFY = { local: local, initPush: initPush, requestLocalPermission: requestLocalPermission, isNative: isNative };
})();
