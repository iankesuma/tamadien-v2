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
  function initPush(onToken) {
    var PN = cap().PushNotifications;
    if (!isNative() || !PN || pushReady) return Promise.resolve(false);
    pushReady = true;
    return new Promise(function (resolve) {
      try {
        PN.addListener('registration', function (t) {
          if (t && t.value && onToken) onToken(t.value);
          resolve(true);
        });
        PN.addListener('registrationError', function (e) {
          console.warn('Push registration error', e);
          resolve(false);
        });
        PN.addListener('pushNotificationActionPerformed', function () {
          window.dispatchEvent(new CustomEvent('td-push-open'));
        });
        PN.requestPermissions().then(function (r) {
          if (r && r.receive === 'granted') {
            PN.register();
          } else {
            resolve(false);
          }
        }).catch(function () { resolve(false); });
      } catch (e) { resolve(false); }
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
