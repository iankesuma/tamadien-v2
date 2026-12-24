/* Tamadien — lapisan data.
   Mode 'firebase' (Firebase Auth + Firestore) bila TD_CONFIG.FIREBASE sudah diisi,
   selain itu Mode 'demo' (localStorage) supaya aplikasi bisa dicoba tanpa setup. */
(function () {
  'use strict';

  var DEMO_KEY = 'td2_demo_v1';
  var U = window.TD_UI;
  var backend = {
    mode: 'demo',
    init: function () { return Promise.resolve(); },
    onAuth: function () {},
    subscribe: function () {},
    parentRegister: function () {},
    parentLogin: function () {},
    resetPassword: function () {},
    childLogin: function () {},
    logout: function () {},
    deleteAccount: function () {},
    createChild: function () {},
    removeChild: function () {},
    addTask: function () {},
    removeTask: function () {},
    reportTask: function () {},
    decideReport: function () {},
    savePushToken: function () {},
    renameChild: function () {},
    addCoins: function () { return Promise.resolve(0); },
    saveFarm: function () { return Promise.resolve(); }
  };

  function errMsg(e) {
    var c = (e && e.code) || '';
    var map = {
      'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk.',
      'auth/invalid-email': 'Format email tidak valid.',
      'auth/weak-password': 'Kata sandi minimal 6 karakter.',
      'auth/user-not-found': 'Akun tidak ditemukan.',
      'auth/wrong-password': 'Kata sandi salah.',
      'auth/invalid-credential': 'Email atau kata sandi salah.',
      'auth/invalid-login-credentials': 'Email atau kata sandi salah.',
      'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi beberapa saat.',
      'auth/network-request-failed': 'Tidak ada koneksi internet.',
      'auth/operation-not-allowed': 'Metode login email belum diaktifkan di Firebase Console.',
      'permission-denied': 'Akses ditolak. Periksa aturan Firestore.',
      'unavailable': 'Layanan sedang tidak tersedia. Coba lagi.'
    };
    if (map[c]) return map[c];
    var m = (e && e.message) || 'Terjadi kesalahan.';
    if (m.indexOf('permission') >= 0) return 'Akses ditolak. Periksa aturan Firestore.';
    return m;
  }

  /* ============================================================
     MODE FIREBASE
     ============================================================ */
  function initFirebase() {
    backend.mode = 'firebase';
    var cfg = window.TD_CONFIG.FIREBASE;
    if (!firebase.apps.length) firebase.initializeApp(cfg);
    var auth = firebase.auth();
    var db = firebase.firestore();
    try { db.enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}

    var authCbs = [];
    var subCbs = [];
    var unsubs = [];
    var curSession = null;
    var state = { family: null, children: [], tasks: [], reports: [], ready: false, pendingCount: 0 };
    var recentReports = [], pendingReports = [];
    function tsMs(ts) {
      if (!ts) return 0;
      if (ts.toDate) return ts.toDate().getTime();
      if (ts.seconds) return ts.seconds * 1000;
      return Number(ts) || 0;
    }
    /* gabungkan 120 laporan terbaru (riwayat) + SEMUA laporan pending tanpa batas,
       supaya laporan lama tidak pernah hilang dari antrean orang tua saat katalog 150 kegiatan */
    function rebuildReports() {
      var map = {}, i;
      for (i = 0; i < recentReports.length; i++) map[recentReports[i].id] = recentReports[i];
      for (i = 0; i < pendingReports.length; i++) {
        var r = pendingReports[i];
        if (!map[r.id]) map[r.id] = r;
      }
      var arr = Object.keys(map).map(function (k) { return map[k]; });
      arr.sort(function (a, b) { return tsMs(b.createdAt) - tsMs(a.createdAt); });
      state.reports = arr;
      state.pendingCount = arr.filter(function (x) { return x.status === 'pending'; }).length;
    }

    function emitAuth(s) {
      curSession = s;
      authCbs.forEach(function (cb) { try { cb(s); } catch (e) { console.error(e); } });
    }
    function emitData() {
      subCbs.forEach(function (cb) { try { cb(state); } catch (e) { console.error(e); } });
    }
    function stopSubs() {
      unsubs.forEach(function (u) { try { u(); } catch (e) {} });
      unsubs = [];
      recentReports = []; pendingReports = [];
      state = { family: null, children: [], tasks: [], reports: [], ready: false, pendingCount: 0 };
    }

    function childAuth() {
      var s = firebase.initializeApp(cfg, 'td-child-creator-' + Date.now());
      return s;
    }
    function childEmail(code) { return 'anak.' + String(code).toLowerCase() + '@tamadien.id'; }
    function childPass(code) { return 'td-' + String(code).toLowerCase() + '-anak'; }

    /* Rules: dokumen families/{uid} harus ADA sebelum menulis subkoleksi (tasks/children),
       karena isParent(fid) memakai exists(families/{fid}) yang dievaluasi pada state SEBELUM batch.
       Jadi: tulis families/{uid} dulu (commit), baru batch tasks terpisah. */
    var CATALOG_V = function () { return (window.TD_TASKS && window.TD_TASKS.SEED ? window.TD_TASKS.SEED.length : 0); };
    /* id dokumen tetap per kegiatan (seed-<i>) → aman dipanggil berulang / balapan (overwrite, bukan duplikat) */
    function seedTasks(fid) {
      var batch = db.batch();
      window.TD_TASKS.SEED.forEach(function (t, i) {
        batch.set(db.collection('families/' + fid + '/tasks').doc('seed-' + i), {
          title: t.title, category: t.category, points: t.points, order: i, seed: i,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });
      return batch.commit();
    }
    /* tambahkan kegiatan bawaan yang belum ada (mis. setelah katalog diperluas ke 150 kegiatan) */
    function backfillTasks(fid) {
      if (backfilling[fid]) return Promise.resolve(null);
      backfilling[fid] = 1;
      return db.collection('families/' + fid + '/tasks').get().then(function (qs) {
        var have = {};
        qs.forEach(function (d) { have[d.id] = 1; have['t:' + d.data().title] = 1; });
        var batch = db.batch(), n = 0;
        window.TD_TASKS.SEED.forEach(function (t, i) {
          if (have['seed-' + i] || have['t:' + t.title]) return;
          batch.set(db.collection('families/' + fid + '/tasks').doc('seed-' + i), {
            title: t.title, category: t.category, points: t.points, order: i, seed: i,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          n++;
        });
        return n ? batch.commit().then(function () { return n; }) : 0;
      }).then(function (n) {
        if (n) return db.doc('families/' + fid).update({ tasksVersion: CATALOG_V() });
        return null;
      }).catch(function (e) { console.warn('backfill tasks gagal', e && e.message); })
        .then(function () { delete backfilling[fid]; });
    }
    var backfilling = {};
    function ensureFamily(uid, email) {
      var ref = db.doc('families/' + uid);
      return ref.get().then(function (d) {
        if (d.exists) return null;
        return ref.set({
          parentEmail: email || '', createdAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then(function () { return seedTasks(uid); })
          .then(function () { return ref.update({ tasksVersion: CATALOG_V() }); });
      });
    }

    backend.init = function () {
      return new Promise(function (resolve) {
        auth.onAuthStateChanged(function (user) {
          if (!user) { emitAuth(null); stopSubs(); return; }
          /* Keamanan: pemilik keluarga (families/{uid} ada) SELALU diperlakukan sebagai orang tua.
             Anak tidak boleh membaca families/{uid} miliknya sendiri → get() ditolak → baru cek users/{uid}.
             Indeks users/{uid} hanya dipercaya bila profil anak families/{fid}/children/{uid} benar-benar ada. */
          function detectChild() {
            return db.doc('users/' + user.uid).get().then(function (u) {
              if (u.exists && u.data().role === 'child' && u.data().familyId) {
                var fid = u.data().familyId, cid = u.data().childId || user.uid;
                return db.doc('families/' + fid + '/children/' + cid).get().then(function (c) {
                  if (c.exists) {
                    startFamily(fid, { role: 'child', uid: user.uid, familyId: fid, childId: cid });
                    return;
                  }
                  throw new Error('profil anak tidak ada');
                });
              }
              /* akun yatim (anak.*@tamadien.id tanpa indeks users): jangan pernah dianggap orang tua */
              if (/^anak\..+@tamadien\.id$/i.test(user.email || '')) {
                auth.signOut().catch(function () {});
                emitAuth(null);
                return;
              }
              return ensureFamily(user.uid, user.email).then(function () {
                startFamily(user.uid, { role: 'parent', uid: user.uid, familyId: user.uid });
              });
            });
          }
          db.doc('families/' + user.uid).get().then(function (fam) {
            if (fam.exists) {
              startFamily(user.uid, { role: 'parent', uid: user.uid, familyId: user.uid });
              return null;
            }
            return detectChild();
          }, function () { return detectChild(); }).catch(function (e) {
            console.error('init auth detect gagal', e && e.code, e && e.message);
            try { auth.signOut(); } catch (x) {}
            emitAuth(null);
          });
        });
        resolve();
      });
    };

    function startFamily(fid, session) {
      stopSubs();
      curSession = session;
      var base = db.collection('families').doc(fid);
      var needBackfill = false;
      if (session.role === 'parent') {
        unsubs.push(base.onSnapshot(function (d) {
          var fam = d.exists ? Object.assign({ id: d.id }, d.data()) : { id: fid };
          state.family = fam;
          /* backfill hanya saat versi katalog kegiatan berubah (kegiatan yang dihapus ortu tidak muncul lagi tiap login) */
          if (d.exists && Number(fam.tasksVersion || 0) !== CATALOG_V()) {
            needBackfill = true;
            backfillTasks(fid).then(function () { needBackfill = false; });
          }
          emitData();
        }));
      } else {
        state.family = { id: fid };
      }
      if (session.role === 'parent') {
        unsubs.push(base.collection('children').onSnapshot(function (qs) {
          state.children = qs.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
          state.ready = true;
          emitData();
        }, function (e) {
          console.warn('children listener', e && e.message);
          state.ready = true; state.loadError = errMsg(e); emitData();
        }));
      } else {
        /* anak hanya membaca profilnya sendiri (aturan Firestore menolak baca profil saudara) */
        var ownRef = base.collection('children').doc(session.childId || session.uid);
        unsubs.push(ownRef.onSnapshot(function (d) {
          state.children = d.exists ? [Object.assign({ id: d.id }, d.data())] : [];
          state.ready = true;
          emitData();
        }, function (e) {
          console.warn('child profile listener', e && e.message);
          state.ready = true; state.loadError = errMsg(e); emitData();
        }));
      }
      unsubs.push(base.collection('tasks').orderBy('createdAt', 'asc').onSnapshot(function (qs) {
        state.tasks = qs.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
        emitData();
      }, function (e) { console.warn('tasks listener', e && e.message); }));
      if (session.role === 'parent') {
        unsubs.push(base.collection('reports').orderBy('createdAt', 'desc').limit(120).onSnapshot(function (qs) {
          recentReports = qs.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
          rebuildReports();
          emitData();
        }, function (e) { console.warn('reports listener', e && e.message); }));
        /* semua laporan pending (tanpa limit) — supaya antrean orang tua tidak terpotong */
        unsubs.push(base.collection('reports').where('status', '==', 'pending').onSnapshot(function (qs) {
          pendingReports = qs.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
          rebuildReports();
          emitData();
        }, function (e) { console.warn('pending listener', e && e.message); }));
      } else {
        /* anak hanya membaca laporannya sendiri (tanpa orderBy → cukup indeks otomatis single-field) */
        unsubs.push(base.collection('reports').where('childId', '==', session.childId || session.uid).onSnapshot(function (qs) {
          var all = qs.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
          pendingReports = all.filter(function (r) { return r.status === 'pending'; });
          recentReports = all.sort(function (a, b) {
            function tms(x) { var v = x && x.createdAt; if (v && v.toDate) return v.toDate().getTime(); if (v && v.seconds) return v.seconds * 1000; return Number(v) || 0; }
            return tms(b) - tms(a);
          }).slice(0, 120);
          rebuildReports();
          emitData();
        }, function (e) {
          console.warn('child reports listener', e && e.message);
          pendingReports = []; recentReports = []; rebuildReports(); emitData();
        }));
      }
      emitAuth(session);
    }

    backend.onAuth = function (cb) { authCbs.push(cb); if (curSession) cb(curSession); };
    backend.subscribe = function (cb) {
      subCbs.push(cb);
      if (state.family || state.children.length || state.tasks.length) cb(state);
    };

    backend.parentRegister = function (email, pass) {
      return auth.createUserWithEmailAndPassword(email, pass).then(function (cred) {
        // 1) families/{uid} dulu, 2) baru tasks (lihat catatan ensureFamily).
        return ensureFamily(cred.user.uid, email);
      }).catch(function (e) { throw new Error(errMsg(e)); });
    };

    backend.parentLogin = function (email, pass) {
      return auth.signInWithEmailAndPassword(email, pass).catch(function (e) { throw new Error(errMsg(e)); });
    };

    /* kirim email reset kata sandi Firebase (data keluarga tetap utuh karena UID tidak berubah) */
    backend.resetPassword = function (emailRaw) {
      var email = String(emailRaw || '').trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return Promise.reject(new Error('Format email belum benar.'));
      return auth.sendPasswordResetEmail(email).catch(function (e) {
        var c = (e && e.code) || '';
        if (c === 'auth/user-not-found' || c === 'auth/invalid-email') {
          throw new Error('Email tidak terdaftar. Pastikan email yang dipakai saat mendaftar.');
        }
        if (c === 'auth/too-many-requests') throw new Error('Terlalu banyak percobaan. Coba lagi beberapa menit lagi.');
        throw new Error(errMsg(e));
      });
    };

    backend.childLogin = function (codeRaw) {
      var code = String(codeRaw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length !== 8) return Promise.reject(new Error('Kode anak harus 8 karakter.'));
      return auth.signInWithEmailAndPassword(childEmail(code), childPass(code)).catch(function (e) {
        if ((e.code || '').indexOf('user-not-found') >= 0 || (e.code || '').indexOf('invalid') >= 0 || (e.code || '').indexOf('credential') >= 0) {
          throw new Error('Kode anak tidak ditemukan. Periksa lagi kodenya.');
        }
        throw new Error(errMsg(e));
      });
    };

    backend.logout = function () { stopSubs(); curSession = null; return auth.signOut(); };

    /* hapus seluruh data keluarga (children + indeks users anak, tasks, reports, tokens, family) lalu akun auth ortu */
    backend.deleteAccount = function (password) {
      var s = curSession;
      if (!s || s.role !== 'parent') return Promise.reject(new Error('Hanya orang tua yang bisa menghapus akun.'));
      var user = auth.currentUser;
      if (!user) return Promise.reject(new Error('Sesi berakhir. Silakan masuk lagi.'));
      var pass = String(password || '');
      if (!pass) return Promise.reject(new Error('Masukkan kata sandi dulu untuk konfirmasi.'));
      var fid = s.familyId;
      var cred = firebase.auth.EmailAuthProvider.credential(user.email || '', pass);
      function delCollection(ref) {
        return ref.get().then(function (qs) {
          if (qs.empty) return null;
          var docs = qs.docs, seq = Promise.resolve();
          for (var i = 0; i < docs.length; i += 400) {
            (function (part) {
              seq = seq.then(function () {
                var b = db.batch();
                part.forEach(function (d) { b.delete(d.ref); });
                return b.commit();
              });
            })(docs.slice(i, i + 400));
          }
          return seq;
        });
      }
      function delFamily() {
        var famRef = db.doc('families/' + fid);
        return delCollection(famRef.collection('reports'))
          .then(function () { return delCollection(famRef.collection('tokens')); })
          .then(function () { return delCollection(famRef.collection('tasks')); })
          .then(function () {
            return famRef.collection('children').get().then(function (qs) {
              /* hapus indeks users/{childId} (orang tua berhak) lalu dokumen children */
              var docs = qs.docs, seq = Promise.resolve();
              for (var i = 0; i < docs.length; i += 400) {
                (function (part) {
                  seq = seq.then(function () {
                    var b = db.batch();
                    part.forEach(function (d) { b.delete(db.doc('users/' + d.id)); b.delete(d.ref); });
                    return b.commit().catch(function () {
                      /* bila rules menolak sebagian, tetap hapus dokumen children */
                      var b2 = db.batch();
                      part.forEach(function (d) { b2.delete(d.ref); });
                      return b2.commit();
                    });
                  });
                })(docs.slice(i, i + 400));
              }
              return seq;
            });
          })
          .then(function () { return famRef.delete().catch(function () { return null; }); });
      }
      return user.reauthenticateWithCredential(cred).catch(function (e) {
        var c = (e && e.code) || '';
        if (c.indexOf('wrong-password') >= 0 || c.indexOf('invalid-credential') >= 0) throw new Error('Kata sandi salah.');
        throw new Error(errMsg(e));
      }).then(function () { return delFamily(); }).then(function () { return user.delete(); }).then(function () {
        stopSubs(); curSession = null;
      }).catch(function (e) {
        var c = (e && e.code) || '';
        if (c === 'auth/requires-recent-login') {
          throw new Error('Sesi terlalu lama. Keluar, masuk lagi, lalu ulangi hapus akun.');
        }
        if (e && e.message && !c) throw e;
        throw new Error(errMsg(e));
      });
    };

    backend.createChild = function (o) {
      var s = curSession;
      if (!s || s.role !== 'parent') return Promise.reject(new Error('Hanya orang tua.'));
      var code = (o.code || U.genCode()).toUpperCase();
      var sec = childAuth();
      var secAuth = sec.auth();
      var createdUid = null, fid = s.familyId;
      return secAuth.createUserWithEmailAndPassword(childEmail(code), childPass(code)).then(function (cred) {
        createdUid = cred.user.uid;
        /* URUTAN PENTING: profil children/{uid} dulu (aturan users create mensyaratkan profil anak ada),
           baru indeks users/{uid}. Tidak dalam satu batch karena exists() dievaluasi sebelum batch. */
        return db.doc('families/' + fid + '/children/' + createdUid).set({
          name: o.name, animal: o.animal, code: code,
          xp: 0, points: 0, coins: 0, createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }).then(function () {
        return db.doc('users/' + createdUid).set({
          role: 'child', familyId: fid, childId: createdUid, createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }).then(function () {
        return secAuth.signOut().catch(function () {});
      }).then(function () { return sec.delete().catch(function () {}); }).then(function () {
        return { id: createdUid, code: code };
      }).catch(function (e) {
        /* gagal di tengah: bersihkan akun auth & profil agar kode tidak hangus / akun yatim tidak tertinggal */
        if (createdUid) {
          db.doc('users/' + createdUid).delete().catch(function () {});
          db.doc('families/' + fid + '/children/' + createdUid).delete().catch(function () {});
        }
        try {
          if (createdUid && secAuth.currentUser) secAuth.currentUser.delete().catch(function () {});
        } catch (x) {}
        setTimeout(function () { try { sec.delete(); } catch (x) {} }, 1500);
        var msg = errMsg(e);
        if ((e && e.code || '').indexOf('email-already-in-use') >= 0) msg = 'Kode ini sudah terpakai. Coba buat lagi (kode baru).';
        throw new Error(msg);
      });
    };

    backend.removeChild = function (childId) {
      var fid = curSession.familyId;
      return db.doc('families/' + fid + '/children/' + childId).delete()
        .then(function () {
          /* hapus token push milik anak ini supaya tidak menerima notifikasi keluarga lagi */
          return db.collection('families/' + fid + '/tokens').where('uid', '==', childId).get().then(function (qs) {
            if (qs.empty) return null;
            var b = db.batch();
            qs.forEach(function (d) { b.delete(d.ref); });
            return b.commit();
          });
        })
        .then(function () {
          /* hapus laporan anak ini supaya tidak jadi laporan hantu di antrean orang tua */
          return db.collection('families/' + fid + '/reports').where('childId', '==', childId).get().then(function (qs) {
            if (qs.empty) return null;
            var docs = qs.docs, seq = Promise.resolve();
            for (var i = 0; i < docs.length; i += 400) {
              (function (part) {
                seq = seq.then(function () {
                  var b = db.batch();
                  part.forEach(function (d) { b.delete(d.ref); });
                  return b.commit();
                });
              })(docs.slice(i, i + 400));
            }
            return seq;
          });
        })
        .then(function () {
          /* hapus indeks akun anak (bila rules mengizinkan); bila ditolak, app tetap menolak login anak */
          return db.doc('users/' + childId).delete().catch(function () { return null; });
        })
        .catch(function (e) { throw new Error(errMsg(e)); });
    };

    backend.renameChild = function (childId, name) {
      var fid = curSession.familyId;
      return db.doc('families/' + fid + '/children/' + childId).update({ name: name }).catch(function (e) { throw new Error(errMsg(e)); });
    };

    backend.addTask = function (t) {
      var fid = curSession.familyId;
      return db.collection('families/' + fid + '/tasks').add({
        title: t.title, category: t.category, points: Number(t.points), custom: true,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }).catch(function (e) { throw new Error(errMsg(e)); });
    };

    backend.removeTask = function (taskId) {
      var fid = curSession.familyId;
      return db.doc('families/' + fid + '/tasks/' + taskId).delete().catch(function (e) { throw new Error(errMsg(e)); });
    };

    /* kegiatan buatan anak sendiri: poin SELALU +10 (aturan Firestore membatasi points == 10 untuk anak) */
    backend.addChildTask = function (childId, t) {
      var fid = curSession.familyId;
      var cat = (t.category === 'ibadah' || t.category === 'sekolah') ? t.category : 'rumah';
      return db.collection('families/' + fid + '/tasks').add({
        title: String(t.title || '').trim().slice(0, 60), category: cat, points: 10,
        custom: true, by: 'child', byChild: childId || curSession.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }).catch(function (e) { throw new Error(errMsg(e)); });
    };

    /* lapor banyak kegiatan sekaligus → satu batchId, satu batch write (1 notifikasi ke orang tua) */
    backend.reportTasks = function (childId, tasks) {
      if (!tasks || !tasks.length) return Promise.resolve('');
      var fid = curSession.familyId;
      var child = null;
      state.children.forEach(function (c) { if (c.id === childId) child = c; });
      var batchId = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      var col = db.collection('families/' + fid + '/reports');
      /* PENTING: Firestore Rules membatasi 20 document access call (get/exists) per request.
         Aturan keamanan per laporan memakai beberapa get/exists, jadi batch besar (mis. 50 kegiatan
         sekaligus) ditolak "Akses ditolak". Solusi: tulis per 2 dokumen per batch — semuanya
         memakai batchId sama, jadi anak tetap 1 ketukan dan orang tua tetap 1 notifikasi. */
      var CHUNK = 2;
      var day = U.dayKey();
      var seq = Promise.resolve();
      for (var off = 0; off < tasks.length; off += CHUNK) {
        (function (part) {
          seq = seq.then(function () {
            var batch = db.batch();
            part.forEach(function (task) {
              batch.set(col.doc(), {
                childId: childId, childName: child ? child.name : '',
                taskId: task.id, title: task.title, category: task.category, points: Number(task.points) || 0,
                status: 'pending', day: day, createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                batchId: batchId, batchCount: tasks.length
              });
            });
            return batch.commit();
          });
        })(tasks.slice(off, off + CHUNK));
      }
      return seq.then(function () { return batchId; }).catch(function (e) { throw new Error(errMsg(e)); });
    };
    backend.reportTask = function (childId, task) { return backend.reportTasks(childId, [task]); };

    backend.decideReport = function (reportId, status) {
      if (!curSession) return Promise.reject(new Error('Sesi sudah berakhir. Silakan masuk lagi.'));
      if (status !== 'approved' && status !== 'rejected') return Promise.reject(new Error('Status tidak dikenal.'));
      var fid = curSession.familyId;
      var repRef = db.doc('families/' + fid + '/reports/' + reportId);
      return db.runTransaction(function (tr) {
        var r = null, childRef = null;
        return tr.get(repRef).then(function (snap) {
          if (!snap.exists) throw new Error('Laporan tidak ditemukan.');
          r = snap.data();
          if (r.status !== 'pending') throw new Error('Laporan ini sudah diputuskan.');
          childRef = db.doc('families/' + fid + '/children/' + r.childId);
          return tr.get(childRef);
        }).then(function (cs) {
          tr.update(repRef, { status: status, decidedAt: firebase.firestore.FieldValue.serverTimestamp(), decidedBy: curSession.uid });
          if (status === 'approved') {
            /* profil anak bisa saja sudah dihapus — jangan update dokumen yang tidak ada (NOT_FOUND) */
            if (!cs.exists) throw new Error('Profil anak sudah dihapus; laporan tidak bisa disetujui.');
            tr.update(childRef, {
              xp: firebase.firestore.FieldValue.increment(r.points),
              points: firebase.firestore.FieldValue.increment(r.points)
            });
          }
        });
      }).catch(function (e) { throw new Error(errMsg(e)); });
    };

    /* koin game (mata uang Toko) & kebun (tanam) disimpan di dokumen anak */
    backend.addCoins = function (childId, delta) {
      if (!curSession) return Promise.reject(new Error('Sesi sudah berakhir. Silakan masuk lagi.'));
      var fid = curSession.familyId;
      var ref = db.doc('families/' + fid + '/children/' + childId);
      var remain = Math.round(Number(delta) || 0);
      var last = 0;
      /* aturan Firestore membatasi |Δcoins| ≤ 500 per tulisan → pecah delta besar jadi beberapa transaksi */
      function applyChunk(chunk) {
        return db.runTransaction(function (tr) {
          return tr.get(ref).then(function (snap) {
            if (!snap.exists) throw new Error('Profil anak tidak ditemukan.');
            var next = Math.max(0, (Number(snap.data().coins) || 0) + chunk);
            tr.update(ref, { coins: next });
            return next;
          });
        });
      }
      function loop() {
        if (!remain) return Promise.resolve(last);
        var chunk = Math.max(-450, Math.min(450, remain));
        remain -= chunk;
        return applyChunk(chunk).then(function (next) { last = next; return loop(); });
      }
      return (remain === 0 ? applyChunk(0) : loop()).catch(function (e) { throw new Error(errMsg(e)); });
    };
    backend.saveFarm = function (childId, farm) {
      var fid = curSession.familyId;
      return db.doc('families/' + fid + '/children/' + childId).update({ farm: farm })
        .catch(function (e) { throw new Error(errMsg(e)); });
    };
    /* progres bintang game per anak: {gameId:{stage:stars}} (field 'games' di dokumen anak) */
    backend.saveProgress = function (childId, games) {
      var fid = curSession.familyId;
      return db.doc('families/' + fid + '/children/' + childId).update({ games: games || {} })
        .catch(function (e) { console.warn('simpan progres game gagal', e && e.message); });
    };

    backend.savePushToken = function (token, role, uid) {
      if (!curSession || !token) return Promise.resolve();
      var fid = curSession.familyId;
      return db.doc('families/' + fid + '/tokens/' + token).set({
        role: role, uid: uid || curSession.uid, updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).catch(function () {});
    };

    /* ---------- HADIAH / GOALS (array 'goals' di dokumen anak, ditulis orang tua) ----------
       Disimpan di children/{id}.goals supaya anak bisa membacanya tanpa aturan tambahan
       dan anak tidak bisa mengubahnya (rules anak hanya boleh update coins/farm/games). */
    function withGoals(childId, mutate) {
      var fid = curSession.familyId;
      var ref = db.doc('families/' + fid + '/children/' + childId);
      return db.runTransaction(function (tr) {
        return tr.get(ref).then(function (snap) {
          if (!snap.exists) throw new Error('Profil anak tidak ditemukan.');
          var cur = Array.isArray(snap.data().goals) ? snap.data().goals.slice() : [];
          var next = mutate(cur) || cur;
          tr.update(ref, { goals: next });
          return next;
        });
      }).catch(function (e) { throw new Error(errMsg(e)); });
    }
    backend.addGoal = function (childId, goal) {
      if (!goal || !goal.title || !(Number(goal.target) > 0)) return Promise.reject(new Error('Hadiah belum lengkap.'));
      return withGoals(childId, function (cur) {
        if (cur.length >= 12) throw new Error('Maksimal 12 hadiah per anak. Hapus yang lain dulu.');
        cur.push({
          id: goal.id || ('g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
          title: String(goal.title).slice(0, 60), icon: String(goal.icon || '🎁').slice(0, 8),
          target: Math.max(1, Math.round(Number(goal.target) || 0)),
          createdAt: Date.now(), claimed: false, claimedAt: 0
        });
        return cur;
      });
    };
    backend.claimGoal = function (childId, goalId) {
      return withGoals(childId, function (cur) {
        cur.forEach(function (g) { if (g.id === goalId) { g.claimed = true; g.claimedAt = Date.now(); } });
        return cur;
      });
    };
    backend.removeGoal = function (childId, goalId) {
      return withGoals(childId, function (cur) {
        return cur.filter(function (g) { return g.id !== goalId; });
      });
    };

    return backend;
  }

  /* ============================================================
     MODE DEMO (localStorage)
     ============================================================ */
  function initDemo() {
    backend.mode = 'demo';
    var authCbs = [], subCbs = [], state = null;

    function load() {
      try {
        var raw = localStorage.getItem(DEMO_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return null;
    }
    function fresh() {
      var s = { family: { id: 'demo', name: 'Keluarga Demo', tasksVersion: window.TD_TASKS.SEED.length }, children: [], tasks: [], reports: [], session: null };
      window.TD_TASKS.SEED.forEach(function (t, i) {
        s.tasks.push({ id: 't' + (i + 1), title: t.title, category: t.category, points: t.points, createdAt: Date.now() + i });
      });
      return s;
    }
    if (!state) state = load() || fresh();
    if (!state.family) state.family = { id: 'demo', name: 'Keluarga Demo' };

    function persist() {
      try { localStorage.setItem(DEMO_KEY, JSON.stringify(state)); } catch (e) {}
    }
    function emit() {
      var snap = {
        family: state.family, children: state.children, tasks: state.tasks, reports: state.reports,
        ready: true, pendingCount: state.reports.filter(function (r) { return r.status === 'pending'; }).length
      };
      subCbs.forEach(function (cb) { try { cb(snap); } catch (e) { console.error(e); } });
    }
    function emitAuth() {
      var ses = state.session;
      authCbs.forEach(function (cb) { try { cb(ses); } catch (e) { console.error(e); } });
    }

    /* backfill hanya sekali per versi katalog: kegiatan bawaan yang sengaja dihapus tidak kembali sendiri */
    function demoBackfill() {
      var want = window.TD_TASKS.SEED.length;
      if (Number(state.family.tasksVersion || 0) === want) return 0;
      var have = {};
      state.tasks.forEach(function (t) { have[t.title] = 1; });
      var added = 0;
      window.TD_TASKS.SEED.forEach(function (t, i) {
        if (have[t.title]) return;
        state.tasks.push({ id: 'b' + i, title: t.title, category: t.category, points: t.points, order: i, createdAt: Date.now() + i });
        added++;
      });
      state.family.tasksVersion = want;
      persist();
      return added;
    }
    backend.init = function () {
      if (!load()) persist();
      demoBackfill();
      return Promise.resolve();
    };
    backend.onAuth = function (cb) { authCbs.push(cb); cb(state.session); };
    backend.subscribe = function (cb) {
      subCbs.push(cb);
      emit();
    };
    backend.parentRegister = function (email, pass) {
      if (!/^\S+@\S+\.\S+$/.test(email)) return Promise.reject(new Error('Format email tidak valid.'));
      if (!pass || pass.length < 6) return Promise.reject(new Error('Kata sandi minimal 6 karakter.'));
      state.family.parentEmail = email;
      state.session = { role: 'parent', uid: 'demo-parent', familyId: 'demo' };
      persist(); emitAuth(); emit();
      return Promise.resolve();
    };
    backend.parentLogin = function (email, pass) {
      if (!/^\S+@\S+\.\S+$/.test(email)) return Promise.reject(new Error('Format email tidak valid.'));
      if (!pass || pass.length < 6) return Promise.reject(new Error('Kata sandi salah.'));
      state.session = { role: 'parent', uid: 'demo-parent', familyId: 'demo' };
      persist(); emitAuth(); emit();
      return Promise.resolve();
    };
    backend.resetPassword = function (emailRaw) {
      var email = String(emailRaw || '').trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) return Promise.reject(new Error('Format email belum benar.'));
      return Promise.reject(new Error('Mode Demo tidak memakai kata sandi asli — cukup masuk dengan email & sandi apa pun (min. 6 karakter).'));
    };
    backend.childLogin = function (codeRaw) {
      var code = String(codeRaw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      var found = null;
      state.children.forEach(function (c) { if (c.code === code) found = c; });
      if (!found) return Promise.reject(new Error('Kode anak tidak ditemukan. Periksa lagi kodenya.'));
      state.session = { role: 'child', uid: 'demo-' + found.id, familyId: 'demo', childId: found.id };
      persist(); emitAuth(); emit();
      return Promise.resolve();
    };
    backend.logout = function () {
      state.session = null; persist(); emitAuth(); emit();
      return Promise.resolve();
    };
    backend.deleteAccount = function (password) {
      if (!String(password || '')) return Promise.reject(new Error('Masukkan kata sandi dulu untuk konfirmasi.'));
      try { localStorage.removeItem(DEMO_KEY); } catch (e) {}
      state = fresh();
      emitAuth(); emit();
      return Promise.resolve();
    };
    backend.createChild = function (o) {
      var code = String(o.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!code) {
        do { code = U.genCode(); } while (state.children.some(function (x) { return x.code === code; }));
      }
      if (code.length !== 8) return Promise.reject(new Error('Kode anak harus 8 karakter.'));
      if (state.children.some(function (x) { return x.code === code; })) return Promise.reject(new Error('Kode sudah dipakai anak lain.'));
      var c = { id: 'c' + Date.now().toString(36), name: o.name, animal: o.animal, code: code, xp: 0, points: 0, coins: 0, createdAt: Date.now() };
      state.children.push(c);
      persist(); emit();
      return Promise.resolve({ id: c.id, code: code });
    };
    backend.removeChild = function (childId) {
      state.children = state.children.filter(function (c) { return c.id !== childId; });
      /* samakan dengan Firebase: laporan anak yang dihapus ikut dibersihkan */
      state.reports = state.reports.filter(function (r) { return r.childId !== childId; });
      persist(); emit();
      return Promise.resolve();
    };
    backend.renameChild = function (childId, name) {
      state.children.forEach(function (c) { if (c.id === childId) c.name = name; });
      persist(); emit();
      return Promise.resolve();
    };
    backend.addTask = function (t) {
      state.tasks.push({ id: 't' + Date.now().toString(36), title: t.title, category: t.category, points: Number(t.points), custom: true, createdAt: Date.now() });
      persist(); emit();
      return Promise.resolve();
    };
    backend.removeTask = function (taskId) {
      state.tasks = state.tasks.filter(function (t) { return t.id !== taskId; });
      persist(); emit();
      return Promise.resolve();
    };
    backend.addChildTask = function (childId, t) {
      var cat = (t.category === 'ibadah' || t.category === 'sekolah') ? t.category : 'rumah';
      state.tasks.push({
        id: 't' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
        title: String(t.title || '').trim().slice(0, 60), category: cat, points: 10,
        custom: true, by: 'child', byChild: childId, createdAt: Date.now()
      });
      persist(); emit();
      return Promise.resolve();
    };
    backend.reportTasks = function (childId, tasks) {
      if (!tasks || !tasks.length) return Promise.resolve('');
      var child = null;
      state.children.forEach(function (c) { if (c.id === childId) child = c; });
      var batchId = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      var ts = Date.now();
      tasks.forEach(function (task, i) {
        state.reports.unshift({
          id: 'r' + ts.toString(36) + i + Math.floor(Math.random() * 100),
          childId: childId, childName: child ? child.name : '', taskId: task.id, title: task.title,
          category: task.category, points: Number(task.points) || 0, status: 'pending',
          day: U.dayKey(), createdAt: ts, batchId: batchId, batchCount: tasks.length
        });
      });
      persist(); emit();
      return Promise.resolve(batchId);
    };
    backend.reportTask = function (childId, task) { return backend.reportTasks(childId, [task]); };
    backend.decideReport = function (reportId, status) {
      if (status !== 'approved' && status !== 'rejected') return Promise.reject(new Error('Status tidak dikenal.'));
      var rep = null;
      state.reports.forEach(function (r) { if (r.id === reportId) rep = r; });
      if (!rep) return Promise.reject(new Error('Laporan tidak ditemukan.'));
      if (rep.status !== 'pending') return Promise.reject(new Error('Laporan ini sudah diputuskan.'));
      rep.status = status;
      rep.decidedAt = Date.now();
      rep.decidedBy = state.session ? state.session.uid : '';
      if (status === 'approved') {
        state.children.forEach(function (c) {
          if (c.id === rep.childId) { c.xp = (c.xp || 0) + rep.points; c.points = (c.points || 0) + rep.points; }
        });
      }
      persist(); emit();
      return Promise.resolve();
    };
    backend.addCoins = function (childId, delta) {
      var next = 0;
      state.children.forEach(function (c) { if (c.id === childId) { c.coins = Math.max(0, (Number(c.coins) || 0) + Math.round(Number(delta) || 0)); next = c.coins; } });
      persist(); emit();
      return Promise.resolve(next);
    };
    backend.saveFarm = function (childId, farm) {
      state.children.forEach(function (c) { if (c.id === childId) c.farm = farm; });
      persist(); emit();
      return Promise.resolve();
    };
    backend.saveProgress = function (childId, games) {
      state.children.forEach(function (c) { if (c.id === childId) c.games = games || {}; });
      persist(); emit();
      return Promise.resolve();
    };
    backend.addGoal = function (childId, goal) {
      if (!goal || !String(goal.title || '').trim() || !(Number(goal.target) > 0)) return Promise.reject(new Error('Hadiah belum lengkap.'));
      var c = null;
      state.children.forEach(function (x) { if (x.id === childId) c = x; });
      if (!c) return Promise.reject(new Error('Profil anak tidak ditemukan.'));
      c.goals = Array.isArray(c.goals) ? c.goals : [];
      if (c.goals.length >= 12) return Promise.reject(new Error('Maksimal 12 hadiah per anak. Hapus yang lain dulu.'));
      c.goals.push({
        id: goal.id || ('g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
        title: String(goal.title).trim().slice(0, 60), icon: String(goal.icon || '🎁').slice(0, 8),
        target: Math.max(1, Math.round(Number(goal.target) || 0)),
        createdAt: Date.now(), claimed: false, claimedAt: 0
      });
      persist(); emit();
      return Promise.resolve(c.goals);
    };
    backend.claimGoal = function (childId, goalId) {
      var touched = false;
      state.children.forEach(function (x) {
        if (x.id !== childId) return;
        (x.goals || []).forEach(function (g) { if (g.id === goalId) { g.claimed = true; g.claimedAt = Date.now(); touched = true; } });
      });
      if (!touched) return Promise.reject(new Error('Hadiah tidak ditemukan.'));
      persist(); emit();
      return Promise.resolve();
    };
    backend.removeGoal = function (childId, goalId) {
      var before = 0, after = 0;
      state.children.forEach(function (x) {
        if (x.id !== childId) return;
        before = (x.goals || []).length;
        x.goals = (x.goals || []).filter(function (g) { return g.id !== goalId; });
        after = x.goals.length;
      });
      if (!before && !after) return Promise.reject(new Error('Profil anak tidak ditemukan.'));
      persist(); emit();
      return Promise.resolve();
    };
    backend.savePushToken = function () { return Promise.resolve(); };
    backend._reset = function () { state = fresh(); persist(); emitAuth(); emit(); };
    return backend;
  }

  window.TD_BACKEND = function () {
    if (window.TD_FIREBASE_READY && window.TD_FIREBASE_READY() && window.firebase) {
      try { return initFirebase(); } catch (e) { console.error('Firebase gagal, fallback demo:', e); return initDemo(); }
    }
    return initDemo();
  };
})();
