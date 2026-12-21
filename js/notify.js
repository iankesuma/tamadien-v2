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
  /* Aman dipanggil setiap login: listener hanya dipasang sekali, token terakhir langsung
     diserahkan ke callback sesi terbaru (ganti akun/peran di HP yang sama tetap dapat token). */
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
    return new Promise(function (resolve) {
      try {
        PN.addListener('registration', function (t) {
          if (t && t.value) {
            pushToken = t.value;
            if (tokenCb) { try { tokenCb(pushToken); } catch (e) {} }
          }
          resolve(true);
        });
        PN.addListener('registrationError', function (e) {
          console.warn('Push registration error', e);
          pushReady = false; listening = false;
          resolve(false);
        });
        PN.addListener('pushNotificationActionPerformed', function () {
          window.dispatchEvent(new CustomEvent('td-push-open'));
        });
        PN.requestPermissions().then(function (r) {
          if (r && r.receive === 'granted') {
            listening = true;
            PN.register();
          } else {
            pushReady = false;
            resolve(false);
          }
        }).catch(function () { pushReady = false; resolve(false); });
      } catch (e) { pushReady = false; resolve(false); }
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
