/* Tamadien — aplikasi utama: router, layar orang tua & anak. */
(function () {
  'use strict';

  var U = window.TD_UI;
  var $ = U.$, $all = U.$all, esc = U.esc;
  var B = null;
  var session = null;
  var data = { family: null, children: [], tasks: [], reports: [] };
  var view = { tab: null, cat: 'all', paMode: 'login', childTasksLoaded: false, histMonth: null, histDay: null, goalChild: null };
  var booted = false;
  var seenPending = {};
  var seenDecision = {};
  var firstData = true;
  var appStart = Date.now();
  var pendingNewChild = null;
  var lastPoints = null;
  var lastPhase = {};
  var chipPop = false;
  var petJump = false;
  var flashTask = null;
  var bulkSel = {};
  var bulkChild = 'all';
  var bulkBusy = false;
  var bulkToken = null;      /* objek penanda jalannya antrean setujui/tolak; diganti saat logout */
  var childSel = {};

  function sfx(name) { if (window.TD_SFX) window.TD_SFX.play(name); }

  /* salin teks (kode anak) dengan umpan balik yang benar di WebView tanpa izin clipboard */
  function copyText(text) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) { U.toast('Kode disalin: ' + text, 'ok'); return; }
      } catch (e) {}
      U.toast('Salin manual: ' + text, 'warn');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { U.toast('Kode disalin: ' + text, 'ok'); }, fallback);
    } else fallback();
  }

  /* ---------- util ---------- */
  function tsOf(v) {
    if (!v) return 0;
    if (typeof v === 'number') return v;
    if (v.toDate) return v.toDate().getTime();
    if (v.seconds) return v.seconds * 1000;
    return 0;
  }
  function childById(id) {
    for (var i = 0; i < data.children.length; i++) if (data.children[i].id === id) return data.children[i];
    return null;
  }
  var CAT_ORDER = { ibadah: 0, sekolah: 1, rumah: 2 };
  function ownTaskOfChild(t, cid) {
    /* kegiatan buatan anak hanya untuk anak yang membuatnya (saudara tidak boleh melihat/melaporkan) */
    return !(t.custom && t.by === 'child' && t.byChild && t.byChild !== cid);
  }
  function sortTasks(list) {
    var rank = (window.TD_TASKS && window.TD_TASKS.RANK) || {};
    function rankOf(t) {
      /* urutan kronologis katalog (bangun tidur → tidur) berdasarkan judul; berlaku juga untuk
         tugas yang sudah tersimpan di keluarga lama yang field `order`-nya masih urutan lama */
      return Object.prototype.hasOwnProperty.call(rank, t.title)
        ? rank[t.title]
        : (1000 + (typeof t.order === 'number' ? t.order : 1e9));
    }
    return list.slice().sort(function (a, b) {
      var ca = CAT_ORDER[a.category], cb = CAT_ORDER[b.category];
      if (ca !== cb) return (ca == null ? 9 : ca) - (cb == null ? 9 : cb);
      var oa = rankOf(a), ob = rankOf(b);
      if (oa !== ob) return oa - ob;
      return String(a.title).localeCompare(String(b.title), 'id');
    });
  }
  function todayReports(childId) {
    var t = U.dayKey();
    return data.reports.filter(function (r) { return r.childId === childId && r.day === t; });
  }
  function statusOfTask(childId, taskId) {
    var day = U.dayKey();
    var list = data.reports.filter(function (r) { return r.childId === childId && r.taskId === taskId && r.day === day; });
    if (!list.length) return null;
    // utamakan approved, lalu pending, terakhir rejected
    var best = null;
    list.forEach(function (r) {
      if (r.status === 'approved') best = r;
      else if (r.status === 'pending' && (!best || best.status === 'rejected')) best = r;
      else if (!best) best = r;
    });
    return best;
  }
  function show(id) {
    /* splash tampil minimal BOOT_MIN ms agar gambar splash sempat terlihat */
    var bootEl = document.getElementById('scr-boot');
    if (bootEl && bootEl.classList.contains('active') && id !== 'scr-boot') {
      var elapsed = Date.now() - (bootAt || window.__bootAt || 0);
      if (elapsed < BOOT_MIN) {
        pendingShow = id;
        if (!window.__bootTimer) {
          window.__bootTimer = setTimeout(function () {
            window.__bootTimer = null;
            var to = pendingShow; pendingShow = null;
            if (to) show(to);
          }, Math.max(20, BOOT_MIN - elapsed));
        }
        return;
      }
    }
    pendingShow = null;
    $all('.screen').forEach(function (s) { s.classList.toggle('active', s.id === id); });
    window.scrollTo(0, 0);
  }

  /* ---------- boot ---------- */
  var bootAt = 0, BOOT_MIN = 1200, pendingShow = null;
  function boot() {
    if (booted) return;
    booted = true;
    bootAt = Date.now();
    B = window.TD_BACKEND();
    bindStatic();
    B.init().then(function () {
      var note = $('#mode-note');
      if (note) {
        note.textContent = B.mode === 'firebase'
          ? 'Terhubung ke Firebase.'
          : 'Mode Demo aktif (data tersimpan di perangkat ini saja). Isi konfigurasi Firebase untuk sinkron antar HP.';
      }
      B.onAuth(onAuth);
      B.subscribe(onData);
      setTimeout(function () { if (!session) show('scr-role'); }, 650);
    }).catch(function (e) {
      console.error(e);
      U.toast('Gagal memulai: ' + (e.message || e), 'err');
      show('scr-role');
    });
    setupBackButton();
  }

  function bindStatic() {
    $all('#scr-role .role-card').forEach(function (b) {
      b.addEventListener('click', function () {
        sfx('tap');
        var role = b.dataset.role;
        if (role === 'parent') { view.paMode = 'login'; renderParentAuth(); show('scr-parent-auth'); }
        else { renderChildAuth(); show('scr-child-auth'); }
      });
    });
    $all('[data-go="role"]').forEach(function (b) {
      b.addEventListener('click', function () { show('scr-role'); });
    });
    $all('#pa-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        view.paMode = b.dataset.mode;
        renderParentAuth();
      });
    });
    $('#pa-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('#pa-email').value.trim();
      var pass = $('#pa-pass').value;
      var err = $('#pa-err');
      err.textContent = '';
      var btn = $('#pa-submit');
      btn.disabled = true;
      var p = view.paMode === 'register' ? B.parentRegister(email, pass) : B.parentLogin(email, pass);
      p.then(function () {
        btn.disabled = false;
        $('#pa-pass').value = '';   /* jangan simpan kata sandi di DOM setelah berhasil masuk */
      }).catch(function (ex) {
        btn.disabled = false;
        err.textContent = ex.message || String(ex);
      });
    });
    $('#pa-forgot').addEventListener('click', openForgotPassword);
    $('#ca-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var code = $('#ca-code').value.trim().toUpperCase();
      var err = $('#ca-err');
      err.textContent = '';
      if (code.length !== 8) { err.textContent = 'Kode anak harus 8 karakter.'; return; }
      var btn = $('#ca-submit');
      btn.disabled = true;
      B.childLogin(code).then(function () {
        btn.disabled = false;
      }).catch(function (ex) {
        btn.disabled = false;
        err.textContent = ex.message || String(ex);
      });
    });
    $('#ca-code').addEventListener('input', function () {
      this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    });
  }

  function openDeleteAccount() {
    U.modal(
      '<div class="confirm-emoji">⚠️</div>' +
      '<p class="modal-text">Semua data keluarga akan dihapus permanen: <b>profil anak, tugas, laporan, poin, hadiah, token notifikasi</b>, dan akun orang tua ini. Tidak bisa dikembalikan.</p>' +
      '<p class="modal-text muted">Setelah dihapus, kode anak tidak berlaku lagi. Ketik kata sandi akun untuk konfirmasi.</p>' +
      '<label class="field">Kata sandi<input id="da-pass" type="password" autocomplete="current-password" placeholder="Kata sandi akun orang tua"></label>' +
      '<p class="form-err" id="da-err"></p>' +
      '<div class="modal-actions"><button class="btn btn-ghost" data-close="1" type="button">Batal</button><button class="btn btn-primary danger" id="da-go" type="button">Hapus Permanen</button></div>', {
      title: 'Hapus Akun?',
      onOpen: function (card) {
        var mid = U.modalId ? U.modalId() : 0;
        var input = card.querySelector('#da-pass');
        var err = card.querySelector('#da-err');
        var btn = card.querySelector('#da-go');
        btn.addEventListener('click', function () {
          err.textContent = '';
          var pass = (input.value || '');
          if (!pass) { err.textContent = 'Masukkan kata sandi dulu ya.'; input.focus(); return; }
          btn.disabled = true; btn.textContent = 'Menghapus…';
          B.deleteAccount(pass).then(function () {
            if (U.modalId && U.modalId() !== mid) return;
            U.closeModal();
            view.tab = null; bulkSel = {}; childSel = {};
            sfx('reject');
            U.toast('Akun dan semua data sudah dihapus.', 'ok');
          }).catch(function (e) {
            btn.disabled = false; btn.textContent = 'Hapus Permanen';
            err.textContent = (e && e.message) || 'Gagal menghapus akun.';
          });
        });
      }
    });
  }

  function openForgotPassword() {
    var pre = ($('#pa-email') && $('#pa-email').value || '').trim();
    U.modal(
      '<p class="modal-text">Masukkan email orang tua yang terdaftar. Kami kirim tautan untuk membuat kata sandi baru. Data keluarga, anak, poin, dan hadiah tetap aman.</p>' +
      '<label class="field">Email<input id="fp-email" type="email" inputmode="email" autocomplete="email" placeholder="nama@email.com" value="' + esc(pre) + '"></label>' +
      '<p class="form-err" id="fp-err"></p>' +
      '<div class="modal-actions"><button class="btn btn-ghost" data-close="1" type="button">Tutup</button><button class="btn btn-primary" id="fp-send" type="button">Kirim Tautan</button></div>', {
      title: 'Lupa Kata Sandi',
      onOpen: function (card) {
        var mid = U.modalId ? U.modalId() : 0;
        var input = card.querySelector('#fp-email');
        var err = card.querySelector('#fp-err');
        var btn = card.querySelector('#fp-send');
        btn.addEventListener('click', function () {
          var email = (input.value || '').trim();
          err.textContent = '';
          if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'Tulis email yang benar dulu ya.'; input.focus(); return; }
          btn.disabled = true; btn.textContent = 'Mengirim…';
          B.resetPassword(email).then(function () {
            if (!U.modalId || U.modalId() === mid) {
              U.modal('<div class="confirm-emoji">📧</div>' +
                '<p class="modal-text center">Tautan reset kata sandi sudah dikirim ke <b>' + esc(email) + '</b>.</p>' +
                '<p class="modal-text center muted">Buka email dari Firebase (cek juga folder Spam/Promosi), klik tautannya, lalu buat kata sandi baru. Setelah itu masuk lagi di app.</p>' +
                '<div class="modal-actions"><button class="btn btn-primary btn-block" data-close="1">Mengerti</button></div>', { title: 'Cek Email Kamu' });
            }
          }).catch(function (e) {
            btn.disabled = false; btn.textContent = 'Kirim Tautan';
            err.textContent = (e && e.message) || 'Gagal mengirim email reset.';
          });
        });
      }
    });
  }

  function renderParentAuth() {
    $all('#pa-tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === view.paMode); });
    $('#pa-submit').textContent = view.paMode === 'register' ? 'Daftar & Buat Keluarga' : 'Masuk';
    $('#pa-pass').setAttribute('autocomplete', view.paMode === 'register' ? 'new-password' : 'current-password');
    $('.auth-head h2').textContent = view.paMode === 'register' ? 'Daftar Orang Tua' : 'Masuk Orang Tua';
    $('#pa-err').textContent = '';
  }
  function renderChildAuth() {
    $('#ca-err').textContent = '';
    $('#ca-code').value = '';
  }

  /* ---------- auth state ---------- */
  function onAuth(s) {
    session = s;
    if (!s) {
      data = { family: null, children: [], tasks: [], reports: [], ready: false };
      seenPending = {}; seenDecision = {}; firstData = true;
      lastPoints = null; lastPhase = {}; chipPop = false; petJump = false; flashTask = null; bulkSel = {}; bulkChild = 'all'; childSel = {}; bulkBusy = false;
      bulkToken = null;      /* batalkan antrean setujui/tolak yang mungkin masih jalan */
      view.tab = null; view.cat = 'all'; view.histMonth = null; view.histDay = null; view.goalChild = null;
      // jangan tinggalkan kredensial di form yang hanya disembunyikan
      ['pa-email', 'pa-pass', 'ca-code', 'pa-err', 'ca-err'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) { if (el.tagName === 'INPUT') el.value = ''; else el.textContent = ''; }
      });
      stopPetRoam();
      if (window.TD_UI && window.TD_UI.clearModals) window.TD_UI.clearModals();
      if (window.TD_GAMES && document.querySelector('.game-root')) { try { window.TD_GAMES.close(); } catch (e) {} }
      show('scr-role');
      return;
    }
    var okTab = s.role === 'parent' ? ['reports', 'children', 'tasks', 'goals', 'profile'] : ['home', 'tasks', 'history', 'game', 'profile'];
    if (!view.tab || okTab.indexOf(view.tab) < 0) view.tab = s.role === 'parent' ? 'reports' : 'home';
    show('scr-main');
    render();
    if (window.TD_NOTIFY) {
      window.TD_NOTIFY.requestLocalPermission();
      window.TD_NOTIFY.initPush(function (token) {
        if (B.savePushToken) B.savePushToken(token, s.role, s.uid);
      });
    }
  }

  /* ---------- data updates ---------- */
  function onData(snap) {
    data = snap;
    if (session && session.role === 'child') {
      var child = childById(session.childId);
      /* snapshot anak sudah tiba (ready) tetapi profil anak tidak ada → dihapus orang tua */
      if (!child && data.ready) {
        U.toast('Profilmu sudah dihapus orang tua.', 'err');
        B.logout();
        return;
      }
    }
    afterData();
    detect();
    render();
    chipPop = false; petJump = false;
    firstData = false;
  }

  /* pertumbuhan hewan & poin anak: animasi + suara saat XP/poin naik */
  function afterData() {
    if (!session) return;
    if (session.role !== 'child') { lastPoints = null; return; }
    var c = childById(session.childId);
    if (!c) return;
    var pts = c.points || 0;
    var pi = window.TD_PET.phaseIndex(c.animal, c.xp || 0);
    if (lastPhase[session.childId] === undefined) {
      lastPhase[session.childId] = pi;
    } else if (pi > lastPhase[session.childId]) {
      var from = lastPhase[session.childId];
      lastPhase[session.childId] = pi;
      evolve(from, pi);
    }
    if (lastPoints !== null && pts > lastPoints) {
      chipPop = true; petJump = true;
      sfx('coin');
    }
    lastPoints = pts;
  }

  /* overlay saat hewan naik fase */
  function evolve(from, to) {
    var c = childById(session.childId);
    if (!c) return;
    var an = window.TD_PET.animal(c.animal);
    var phs = window.TD_PET.phasesFor(an);
    var nm = ((phs[to] && phs[to].name) || window.TD_PET.phaseOf(c.animal, c.xp || 0).name);
    /* teks dikunci ke jenis fase (bukan indeks) karena arketipe punya susunan fase berbeda:
       mamalia Bayi→Remaja→Dewasa, ovipar Telur→Bayi→Remaja→Dewasa, metamorfosis Telur→Ulat→Dewasa */
    var pid = (phs[to] && phs[to].id) || '';
    var titles = {
      telur: 'Telur menetas! 🐣', ulat: 'Menetas jadi Ulat! 🐛',
      bayi: 'Bayi baru lahir! ✨', remaja: 'Tumbuh jadi Remaja! ✨', dewasa: 'Sekarang Dewasa! 👑'
    };
    var subs = {
      telur: 'Telur ' + an.name + ' pecah. Rawat ia dengan kegiatan baik setiap hari!',
      ulat: an.name + ' kamu sekarang ulat kecil yang lucu.',
      bayi: an.name + ' kecil lahir dan siap tumbuh bersamamu.',
      remaja: an.name + ' kamu makin besar dan pintar.',
      dewasa: an.name + ' sudah dewasa dan gagah. Mahkotanya untukmu!'
    };
    var overlay = document.createElement('div');
    overlay.className = 'evolve';
    overlay.innerHTML =
      '<div class="evolve-rays"></div>' +
      '<div class="evolve-card">' +
        '<div class="evolve-pet">' + window.TD_PET.svg(c.animal, c.xp || 0) + '</div>' +
        '<h2>' + esc(titles[pid] || ('Naik jadi ' + nm + '!')) + '</h2>' +
        '<p>' + esc(subs[pid] || ('Sekarang ia ' + nm + '.')) + '</p>' +
        '<div class="evolve-pill">Fase baru: ' + esc(nm) + '</div>' +
        '<button class="btn btn-primary btn-block" type="button">Lanjut</button>' +
      '</div>';
    document.body.appendChild(overlay);
    sfx('levelup');
    function close() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
    overlay.querySelector('button').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    setTimeout(close, 6500);
  }

  function detect() {
    if (!session) return;
    var recent = function (ts) { return ts >= appStart - 5000 || !ts; };
    if (session.role === 'parent') {
      var fresh = [];
      data.reports.forEach(function (r) {
        if (r.status === 'pending' && !seenPending[r.id]) {
          seenPending[r.id] = 1;
          if (!firstData && recent(tsOf(r.createdAt))) fresh.push(r);
        }
      });
      if (fresh.length) {
        var total = fresh.reduce(function (a, r) { return a + (r.points || 0); }, 0);
        var names = [];
        fresh.forEach(function (r) { var n = r.childName || 'Anak'; if (names.indexOf(n) < 0) names.push(n); });
        var who = names.join(', ');
        if (fresh.length === 1) {
          if (window.TD_NOTIFY) window.TD_NOTIFY.local('Laporan baru dari ' + who, fresh[0].title + ' (+' + fresh[0].points + ' poin)', { reportId: fresh[0].id });
          U.toast('📩 ' + who + ' melapor: ' + fresh[0].title, 'ok');
        } else {
          if (window.TD_NOTIFY) window.TD_NOTIFY.local('📩 ' + fresh.length + ' laporan dari ' + who, 'Total +' + total + ' poin menunggu konfirmasimu', { batchId: fresh[0].batchId || '' });
          U.toast('📩 ' + fresh.length + ' laporan dari ' + who + ' · +' + total + ' poin', 'ok');
        }
        sfx('receive');
      }
      return;
    }
    if (session.role !== 'child') return;
    var ok = [], no = [];
    data.reports.forEach(function (r) {
      if (r.childId !== session.childId || r.status === 'pending') return;
      var key = r.id + ':' + r.status;
      if (seenDecision[key]) return;
      seenDecision[key] = 1;
      if (firstData || !recent(tsOf(r.decidedAt))) return;
      if (r.status === 'approved') ok.push(r); else no.push(r);
    });
    if (ok.length) {
      var pts = ok.reduce(function (a, r) { return a + (r.points || 0); }, 0);
      var ch = childById(session.childId) || {};
      sfx('approve');
      if (ok.length === 1) {
        U.toast('Alhamdulillah! ' + ok[0].title + ' disetujui. +' + ok[0].points + ' poin 🎉', 'ok');
        if (window.TD_NOTIFY) window.TD_NOTIFY.local('Disetujui! 🎉', ok[0].title + ' — +' + ok[0].points + ' poin untuk ' + (ch.name || 'anakmu'), {});
        celebrate(ok[0]);
      } else {
        U.toast('Alhamdulillah! ' + ok.length + ' kegiatan disetujui. +' + pts + ' poin 🎉', 'ok');
        if (window.TD_NOTIFY) window.TD_NOTIFY.local('Disetujui! 🎉', ok.length + ' kegiatan disetujui — +' + pts + ' poin untuk ' + (ch.name || 'anakmu'), {});
        celebrate({ title: ok.length + ' kegiatan', points: pts });
      }
    }
    if (no.length) {
      sfx('reject');
      if (no.length === 1) U.toast('Laporan "' + no[0].title + '" belum disetujui orang tua.', 'warn');
      else U.toast(no.length + ' laporan belum disetujui orang tua.', 'warn');
    }
  }

  /* ---------- render utama ---------- */
  function render() {
    if (!session) return;
    renderTopbar();
    renderNav();
    var v = $('#view');
    if (session.role === 'parent') {
      if (view.tab === 'reports') v.innerHTML = htmlParentReports();
      else if (view.tab === 'children') v.innerHTML = htmlParentChildren();
      else if (view.tab === 'tasks') v.innerHTML = htmlParentTasks();
      else if (view.tab === 'goals') v.innerHTML = htmlParentGoals();
      else v.innerHTML = htmlProfile();
      bindParentActions(v);
    } else {
      if (!childById(session.childId) && !data.ready) {
        v.innerHTML = '<div class="page"><div class="empty"><div class="empty-ico">⏳</div><b>Memuat data…</b><p>Menyambungkan ke profilmu.</p></div></div>';
        return;
      }
      if (view.tab === 'home') { v.innerHTML = htmlChildHome(); startPetRoam(); }
      else if (view.tab === 'tasks') { stopPetRoam(); v.innerHTML = htmlChildTasks(); }
      else if (view.tab === 'history') { stopPetRoam(); v.innerHTML = htmlChildHistory(); }
      else if (view.tab === 'game') { stopPetRoam(); v.innerHTML = htmlChildGames(); }
      else v.innerHTML = htmlProfile();
      bindChildActions(v);
    }
  }

  function renderTopbar() {
    var tb = $('#topbar');
    if (session.role === 'child') {
      var c = childById(session.childId) || { name: 'Anak', points: 0 };
      tb.innerHTML =
        '<div class="tb-left"><span class="tb-logo">' + U.logoSVG(30) + '</span><div class="tb-title"><b>' + esc(c.name || 'Anak') + '</b><small>Halo, selamat beraktivitas!</small></div></div>' +
        '<div class="tb-chip' + (chipPop ? ' coin-pop' : '') + '" title="Poin kebaikan"><span>⭐</span> ' + (c.points || 0) + '</div>';
    } else {
      var pend = data.reports.filter(function (r) { return r.status === 'pending'; }).length;
      tb.innerHTML =
        '<div class="tb-left"><span class="tb-logo">' + U.logoSVG(30) + '</span><div class="tb-title"><b>Orang Tua</b><small>' + (data.family && data.family.parentEmail ? esc(data.family.parentEmail) : 'Mode orang tua') + '</small></div></div>' +
        '<div class="tb-chip' + (pend ? ' tb-chip-hot' : '') + '" title="Laporan menunggu"><span>📩</span> ' + pend + '</div>';
    }
  }

  function renderNav() {
    var nav = $('#nav');
    var tabs = session.role === 'parent'
      ? [['reports', '📩', 'Laporan'], ['children', '🧒', 'Anak'], ['tasks', '📋', 'Tugas'], ['goals', '🎁', 'Hadiah'], ['profile', '⚙️', 'Profil']]
      : [['home', '🏡', 'Beranda'], ['tasks', '✅', 'Kegiatan'], ['history', '🕘', 'Riwayat'], ['game', '🎮', 'Game'], ['profile', '⚙️', 'Profil']];
    nav.innerHTML = tabs.map(function (t) {
      return '<button class="nav-item' + (view.tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '"><span class="nav-ico">' + t[1] + '</span><span>' + t[2] + '</span></button>';
    }).join('');
    $all('.nav-item', nav).forEach(function (b) {
      b.addEventListener('click', function () {
        sfx('tap');
        if (view.tab === b.dataset.tab) { view.histDay = null; }
        view.tab = b.dataset.tab;
        view.cat = 'all';
        view.histDay = null;
        render();
        window.scrollTo(0, 0);
      });
    });
  }

  /* ============================================================
     ORANG TUA — LAPORAN
     ============================================================ */
  function reportCardParent(r, pending) {
    var cat = window.TD_TASKS.cat(r.category);
    var sel = pending && !!bulkSel[r.id];
    return '<article class="card rep-card' + (pending ? ' rep-pending' : '') + (sel ? ' sel' : '') + '" data-rep="' + esc(r.id) + '">' +
      '<div class="rep-top">' +
        (pending ? '<button class="bulk-check' + (sel ? ' on' : '') + '" data-bulk="' + esc(r.id) + '" role="checkbox" aria-checked="' + (sel ? 'true' : 'false') + '" aria-label="Pilih laporan">✓</button>' : '') +
        '<span class="avatar" style="background:' + cat.color + '">' + esc(U.initials(r.childName)) + '</span>' +
        '<div class="rep-info"><b>' + esc(r.childName || 'Anak') + '</b><span>' + esc(r.title) + '</span>' +
          '<small>' + esc(cat.icon + ' ' + cat.name) + ' · ' + U.fmtDate(r.createdAt) + ' · ' + U.timeAgo(r.createdAt) + '</small></div>' +
        '<div class="rep-points">+' + (r.points || 0) + '<small>poin</small></div>' +
      '</div>' +
      (pending
        ? '<div class="rep-status"><span class="muted small-note">' + (sel ? '✓ Dipilih untuk disetujui' : 'Centang lalu setujui sekaligus di atas') + '</span></div>'
        : '<div class="rep-status">' + statusPill(r.status) + '</div>') +
      '</article>';
  }
  function statusPill(st) {
    if (st === 'approved') return '<span class="pill pill-ok">✓ Disetujui</span>';
    if (st === 'rejected') return '<span class="pill pill-no">Ditolak</span>';
    return '<span class="pill pill-wait">⏳ Menunggu</span>';
  }

  function htmlParentReports() {
    /* laporan pending milik anak yang sudah dihapus tidak ditampilkan (tidak bisa disetujui) */
    var hasChild = function (r) { return data.children.some(function (c) { return c.id === r.childId; }); };
    var allPend = data.reports.filter(function (r) { return r.status === 'pending' && hasChild(r); });
    var hist = data.reports.filter(function (r) { return r.status !== 'pending'; });
    // buang pilihan yang laporannya sudah tidak pending
    Object.keys(bulkSel).forEach(function (id) { var ok = false; allPend.forEach(function (r) { if (r.id === id) ok = true; }); if (!ok) delete bulkSel[id]; });
    if (bulkChild !== 'all' && !allPend.some(function (r) { return r.childId === bulkChild; })) bulkChild = 'all';
    var pend = allPend.filter(function (r) { return bulkChild === 'all' || r.childId === bulkChild; });
    var selIds = pend.filter(function (r) { return bulkSel[r.id]; }).map(function (r) { return r.id; });
    var selPts = pend.reduce(function (a, r) { return a + (bulkSel[r.id] ? (r.points || 0) : 0); }, 0);
    var h = '<div class="page">';
    h += '<section class="hero hero-parent"><div class="hero-row"><div><h2>Laporan Masuk</h2><p>' +
      (allPend.length ? allPend.length + ' laporan menunggu konfirmasimu.' : 'Belum ada laporan menunggu. Hebat!') + '</p></div>' +
      '<div class="hero-emoji">📩</div></div></section>';
    if (!data.children.length) {
      h += '<div class="empty"><div class="empty-ico">🧒</div><b>Belum ada anak terdaftar</b><p>Tambahkan profil anak dulu agar mereka bisa masuk dengan kode.</p>' +
        '<button class="btn btn-primary" data-act="go-children">Tambah Anak</button></div>';
    } else if (!allPend.length) {
      h += '<div class="empty"><div class="empty-ico">🌟</div><b>Semua laporan sudah dikonfirmasi</b><p>Biarkan anak beraktivitas; laporannya akan muncul di sini.</p></div>';
    } else {
      // filter per anak (hanya anak yang punya laporan pending)
      var kids = [];
      allPend.forEach(function (r) {
        var k = null; kids.forEach(function (x) { if (x.id === r.childId) k = x; });
        if (!k) { k = { id: r.childId, name: r.childName || 'Anak', n: 0, pts: 0 }; kids.push(k); }
        k.n++; k.pts += (r.points || 0);
      });
      if (kids.length > 1) {
        h += '<div class="chips bulk-kids">' +
          '<button class="chip' + (bulkChild === 'all' ? ' active' : '') + '" data-bulk-child="all">Semua (' + allPend.length + ')</button>' +
          kids.map(function (k) {
            return '<button class="chip' + (bulkChild === k.id ? ' active' : '') + '" data-bulk-child="' + esc(k.id) + '">' + esc(k.name) + ' (' + k.n + ')</button>';
          }).join('') + '</div>';
      }
      var allSelected = pend.length > 0 && selIds.length === pend.length;
      h += '<div class="bulk-bar">' +
        '<button class="bulk-all' + (allSelected ? ' on' : '') + '" data-bulk-all="1" role="checkbox" aria-checked="' + (allSelected ? 'true' : 'false') + '">' +
          '<span class="bulk-check' + (allSelected ? ' on' : '') + '">✓</span> Pilih semua' + (bulkChild === 'all' ? '' : ' (' + esc(pend.length ? pend[0].childName : '') + ')') +
        '</button>' +
        '<div class="bulk-actions">' +
          '<button class="btn btn-ghost btn-sm" data-bulk-reject="1"' + ((selIds.length && !bulkBusy) ? '' : ' disabled') + '>✕ Tolak' + (selIds.length ? ' ' + selIds.length : '') + '</button>' +
          '<button class="btn btn-primary btn-sm" data-bulk-approve="1"' + ((selIds.length && !bulkBusy) ? '' : ' disabled') + '>' +
            (bulkBusy ? '⏳ Memproses…' : ('✓ Setujui' + (selIds.length ? ' ' + selIds.length + ' (+' + selPts + ' poin)' : ' terpilih'))) +
          '</button>' +
        '</div>' +
      '</div>';
      h += '<div class="list">' + pend.map(function (r) { return reportCardParent(r, true); }).join('') + '</div>';
    }
    h += '<h3 class="sec-title">Riwayat</h3>';
    if (!hist.length) h += '<p class="muted center">Belum ada riwayat.</p>';
    else h += '<div class="list">' + hist.slice(0, 60).map(function (r) { return reportCardParent(r, false); }).join('') + '</div>';
    h += '</div>';
    return h;
  }

  /* ============================================================
     ORANG TUA — ANAK
     ============================================================ */
  function htmlParentChildren() {
    var h = '<div class="page">';
    h += '<section class="hero hero-parent"><div class="hero-row"><div><h2>Anak & Hewan Peliharaan</h2><p>' + data.children.length + ' anak terdaftar</p></div><div class="hero-emoji">🧒</div></div></section>';
    h += '<div class="list">';
    data.children.forEach(function (c) {
      var info = window.TD_PET.phaseInfo(c.animal, c.xp || 0);
      var an = window.TD_PET.animal(c.animal);
      var pend = data.reports.filter(function (r) { return r.childId === c.id && r.status === 'pending'; }).length;
      h += '<article class="card child-card" data-child="' + esc(c.id) + '">' +
        '<div class="child-pet">' + window.TD_PET.svg(c.animal, c.xp || 0) + '</div>' +
        '<div class="child-info">' +
          '<div class="child-name"><b>' + esc(c.name) + '</b>' + (pend ? '<span class="dot-badge">' + pend + ' baru</span>' : '') + '</div>' +
          '<small>' + esc(an.name) + ' · ' + esc(info.phase.name) + ' · ' + (c.points || 0) + ' poin · 💰 ' + (Number(c.coins) || 0) + '</small>' +
          '<div class="xpbar"><i style="width:' + Math.round(info.progress * 100) + '%"></i></div>' +
          '<div class="code-row"><span class="code-chip" title="Kode anak">🔑 ' + esc(c.code) + '</span>' +
            '<button class="link-btn" data-copy="' + esc(c.code) + '">Salin</button>' +
            '<button class="link-btn" data-rename="' + esc(c.id) + '">Ubah nama</button>' +
            '<button class="link-btn danger" data-rmchild="' + esc(c.id) + '">Hapus</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    });
    h += '</div>';
    h += '<button class="btn btn-primary btn-block btn-add" data-act="add-child">+ Tambah Anak</button>';
    h += '<p class="muted small-note">Kode anak dipakai anak untuk masuk di HP-nya. Jangan bagikan ke siapa pun selain anakmu.</p>';
    h += '</div>';
    return h;
  }

  /* ============================================================
     ORANG TUA — TUGAS
     ============================================================ */
  function htmlParentTasks() {
    var h = '<div class="page">';
    h += '<section class="hero hero-parent"><div class="hero-row"><div><h2>Daftar Tugas</h2><p>' + data.tasks.length + ' kegiatan tersedia untuk anak</p></div><div class="hero-emoji">📋</div></div></section>';
    h += '<button class="btn btn-primary btn-block btn-add" data-act="add-task">+ Tambah Tugas</button>';
    window.TD_TASKS.CATS.forEach(function (cat) {
      var list = sortTasks(data.tasks.filter(function (t) { return t.category === cat.id; }));
      if (!list.length) return;
      h += '<h3 class="sec-title">' + cat.icon + ' ' + cat.name + ' <span class="muted">(' + list.length + ')</span></h3>';
      h += '<div class="list">' + list.map(function (t) {
        return '<div class="card task-row"><div class="task-main"><b>' + esc(t.title) + '</b>' +
          (t.custom ? '<span class="pill pill-custom">' + (t.by === 'child' ? ('buatan ' + esc((childById(t.byChild) || { name: 'anak' }).name)) : 'buatan orang tua') + '</span>' : '') + '</div>' +
          '<div class="task-right"><span class="pts">+' + t.points + '</span>' +
          '<button class="iconbtn danger" data-rmtask="' + esc(t.id) + '" aria-label="Hapus tugas">🗑</button></div></div>';
      }).join('') + '</div>';
    });
    h += '</div>';
    return h;
  }

  /* ============================================================
     ORANG TUA — HADIAH / GOALS
     ============================================================ */
  var GOAL_TEMPLATES = [
    { e: '🧸', n: 'Boneka Lucu' }, { e: '🤖', n: 'Robot Mainan' }, { e: '🚲', n: 'Sepeda Baru' },
    { e: '👟', n: 'Sepatu Baru' }, { e: '📚', n: 'Buku Cerita' }, { e: '🧱', n: 'Lego / Balok' },
    { e: '⚽', n: 'Bola Baru' }, { e: '🎸', n: 'Gitar Kecil' }, { e: '📱', n: 'Tablet Baru' },
    { e: '🎮', n: 'Konsol Game' }, { e: '🎨', n: 'Alat Gambar' }, { e: '🎒', n: 'Tas Sekolah' },
    { e: '⌚', n: 'Jam Tangan' }, { e: '🐹', n: 'Hamster Lucu' }, { e: '🚁', n: 'Drone Mainan' },
    { e: '🛴', n: 'Skuter' }, { e: '🏊', n: 'Kursus Renang' }, { e: '🎡', n: 'Main ke Taman' },
    { e: '🍦', n: 'Es Krim Spesial' }, { e: '🍕', n: 'Makan Pizza' }, { e: '🎂', n: 'Kue Ulang Tahun' },
    { e: '👕', n: 'Baju Baru' }, { e: '🧩', n: 'Puzzle Besar' }, { e: '🚗', n: 'Mobil Mainan' },
    { e: '🛏️', n: 'Kamar Baru' }, { e: '🎁', n: 'Hadiah Kejutan' }
  ];
  var GOAL_PTS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];

  function fmtNum(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  function htmlParentGoals() {
    var h = '<div class="page">';
    var total = 0, active = 0;
    data.children.forEach(function (c) {
      (Array.isArray(c.goals) ? c.goals : []).forEach(function (g) { total++; if (!g.claimed) active++; });
    });
    h += '<section class="hero hero-parent"><div class="hero-row"><div><h2>Hadiah & Target</h2><p>' +
      (total ? active + ' target aktif dari ' + total + ' hadiah' : 'Buat target seru, hadiahnya muncul di aplikasi anak!') +
      '</p></div><div class="hero-emoji">🎁</div></div></section>';
    if (!data.children.length) {
      h += '<div class="empty"><div class="empty-ico">🧒</div><b>Belum ada anak terdaftar</b><p>Tambahkan profil anak dulu untuk membuat hadiah.</p>' +
        '<button class="btn btn-primary" data-act="go-children">Tambah Anak</button></div></div>';
      return h;
    }
    h += '<button class="btn btn-primary btn-block" data-act="add-goal">🎁 Buat Hadiah Baru</button>';
    h += '<p class="muted center small-note">Hadiah tampil di Beranda anak lengkap dengan progress poinnya. Saat poin anak mencapai target, kamu yang menyerahkan hadiahnya.</p>';
    var any = false;
    data.children.forEach(function (c) {
      var gs = (Array.isArray(c.goals) ? c.goals.slice() : []).sort(function (a, b) {
        return (a.claimed ? 1 : 0) - (b.claimed ? 1 : 0) || (a.target || 0) - (b.target || 0);
      });
      if (!gs.length) return;
      any = true;
      var pts = Number(c.points) || 0;
      h += '<h3 class="sec-title">🧒 ' + esc(c.name) + ' <small>· ' + fmtNum(pts) + ' poin</small></h3><div class="list">';
      gs.forEach(function (g) {
        var tgt = Math.max(1, Number(g.target) || 1);
        var pct = Math.max(0, Math.min(1, pts / tgt));
        var reached = pts >= tgt;
        var note = g.claimed
          ? '✅ Sudah diberikan' + (g.claimedAt ? ' · ' + U.fmtDate(g.claimedAt) : '')
          : (reached ? '🏆 Target tercapai — saatnya serahkan hadiahnya!' : '💪 ' + fmtNum(tgt - pts) + ' poin lagi (dari ' + fmtNum(tgt) + ' poin)');
        h += '<div class="card goal-card' + (g.claimed ? ' goal-done' : '') + (reached && !g.claimed ? ' goal-ready' : '') + '">' +
          '<div class="goal-emoji">' + esc(g.icon || '🎁') + '</div>' +
          '<div class="goal-main"><b>' + esc(g.title) + '</b>' +
          '<small>' + fmtNum(pts) + ' / ' + fmtNum(tgt) + ' poin</small>' +
          '<div class="xpbar"><i style="width:' + Math.round(pct * 100) + '%"></i></div>' +
          '<small class="goal-note">' + note + '</small>' +
          '<div class="goal-btns">' +
            (g.claimed ? '' : '<button class="btn btn-ghost btn-sm" data-goal-claim="' + esc(c.id + '|' + g.id) + '">✓ Sudah diberikan</button>') +
            '<button class="btn btn-ghost btn-sm danger" data-goal-del="' + esc(c.id + '|' + g.id) + '">Hapus</button></div>' +
          '</div></div>';
      });
      h += '</div>';
    });
    if (!any) {
      h += '<div class="empty"><div class="empty-ico">🎁</div><b>Belum ada hadiah</b><p>Contoh: 100.000 poin untuk Sepeda Baru, atau 500 poin untuk Boneka Lucu.</p></div>';
    }
    h += '</div>';
    return h;
  }

  function openAddGoal() {
    if (!data.children.length) { U.toast('Tambah anak dulu ya.', 'warn'); return; }
    var kids = data.children;
    var picked = view.goalChild && childById(view.goalChild) ? view.goalChild : kids[0].id;
    var h = '';
    if (kids.length > 1) {
      h += '<p class="field-label">Untuk anak</p><div class="chips" id="ag-kids">' +
        kids.map(function (c) {
          return '<button type="button" class="chip' + (c.id === picked ? ' active' : '') + '" data-gk="' + esc(c.id) + '">' + esc(c.name) + ' · ' + fmtNum(c.points || 0) + '</button>';
        }).join('') + '</div>';
    } else {
      h += '<p class="muted small-note">Untuk: <b>' + esc(kids[0].name) + '</b> (' + fmtNum(kids[0].points || 0) + ' poin)</p>';
    }
    h += '<p class="field-label">Pilih hadiah (ketuk salah satu)</p>' +
      '<div class="tpl-grid" id="ag-tpl">' + GOAL_TEMPLATES.map(function (t, i) {
        return '<button type="button" class="tpl-item" data-tpl="' + i + '"><span>' + t.e + '</span><small>' + esc(t.n) + '</small></button>';
      }).join('') + '</div>' +
      '<label class="field">Nama hadiah<input id="ag-title" maxlength="40" placeholder="mis. Sepeda baru" autocomplete="off"></label>' +
      '<p class="field-label">Target poin</p><div class="chips" id="ag-pts">' + GOAL_PTS.map(function (p) {
        return '<button type="button" class="chip" data-gp="' + p + '">' + fmtNum(p) + '</button>';
      }).join('') + '</div>' +
      '<label class="field">Atau tulis sendiri<input id="ag-target" type="number" inputmode="numeric" min="10" max="1000000" placeholder="mis. 100000"></label>' +
      '<p class="goal-err" id="ag-err"></p>' +
      '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-close="1">Batal</button>' +
      '<button class="btn btn-primary" type="button" id="ag-save">🎁 Buat Hadiah</button></div>';
    var st = { childId: picked, icon: '🎁', tplName: '' };
    U.modal(h, {
      title: 'Buat Hadiah / Goals',
      onOpen: function (card) {
        var mid = U.modalId ? U.modalId() : 0;
        var titleEl = card.querySelector('#ag-title');
        var tgtEl = card.querySelector('#ag-target');
        var errEl = card.querySelector('#ag-err');
        card.querySelectorAll('[data-gk]').forEach(function (b) {
          b.addEventListener('click', function () {
            st.childId = b.dataset.gk; view.goalChild = st.childId;
            card.querySelectorAll('[data-gk]').forEach(function (x) { x.classList.toggle('active', x === b); });
            sfx('tap');
          });
        });
        card.querySelectorAll('[data-tpl]').forEach(function (b) {
          b.addEventListener('click', function () {
            var t = GOAL_TEMPLATES[Number(b.dataset.tpl)] || GOAL_TEMPLATES[0];
            card.querySelectorAll('[data-tpl]').forEach(function (x) { x.classList.toggle('active', x === b); });
            st.icon = t.e;
            /* isi nama hadiah otomatis bila masih kosong / masih nama template sebelumnya */
            var cur = titleEl.value.trim();
            if (!cur || cur === st.tplName) { titleEl.value = t.n; }
            st.tplName = t.n;
            sfx('pop');
          });
        });
        card.querySelectorAll('[data-gp]').forEach(function (b) {
          b.addEventListener('click', function () {
            tgtEl.value = b.dataset.gp;
            card.querySelectorAll('[data-gp]').forEach(function (x) { x.classList.toggle('active', x === b); });
            errEl.textContent = '';
            sfx('tap');
          });
        });
        tgtEl.addEventListener('input', function () {
          card.querySelectorAll('[data-gp]').forEach(function (x) { x.classList.toggle('active', x.dataset.gp === tgtEl.value); });
        });
        card.querySelector('#ag-save').addEventListener('click', function () {
          var title = titleEl.value.trim();
          var target = Math.round(Number(tgtEl.value) || 0);
          if (!title) { errEl.textContent = 'Nama hadiah wajib diisi.'; titleEl.focus(); return; }
          if (!(target >= 10)) { errEl.textContent = 'Target poin minimal 10.'; tgtEl.focus(); return; }
          if (target > 1000000) { errEl.textContent = 'Target poin maksimal 1.000.000.'; tgtEl.focus(); return; }
          var btn = card.querySelector('#ag-save');
          btn.disabled = true;
          B.addGoal(st.childId, { title: title, icon: st.icon, target: target }).then(function () {
            sfx('levelup');
            if (!U.modalId || U.modalId() === mid) U.closeModal();
            U.toast('🎁 Hadiah "' + title + '" dibuat! Muncul di aplikasi anak.', 'ok');
            render();
          }).catch(function (e) {
            btn.disabled = false;
            errEl.textContent = (e && e.message) || 'Gagal menyimpan hadiah.';
          });
        });
      }
    });
  }

  /* ============================================================
     ANAK — BERANDA (PET)
     ============================================================ */
  function htmlChildHome() {
    var c = childById(session.childId) || { name: 'Anak', animal: 'kucing', xp: 0, points: 0 };
    var info = window.TD_PET.phaseInfo(c.animal, c.xp || 0);
    var an = window.TD_PET.animal(c.animal);
    var tr = todayReports(c.id);
    var approvedToday = tr.filter(function (r) { return r.status === 'approved'; });
    var sumToday = approvedToday.reduce(function (a, r) { return a + (r.points || 0); }, 0);
    var h = '<div class="page page-child">';
    h += '<section class="pet-stage pet-' + esc(info.phase.id) + '">' +
      '<div class="pet-bubble" id="pet-bubble">' + esc(window.TD_PET.hint(info.phase.id)) + '</div>' +
      '<div class="pet-arena" id="pet-arena">' +
        '<div class="pet-shadow" id="pet-shadow"></div>' +
        '<div class="pet-mover" id="pet-mover">' +
          '<button id="pet-btn" class="pet-frame pet-btn' + (petJump ? ' jump' : '') + '" data-pet="' + esc(c.animal) + '" data-act="pet-pet" aria-label="Ketuk untuk bermain dengan ' + esc(an.name) + '">' + window.TD_PET.svg(c.animal, c.xp || 0) + '</button>' +
        '</div>' +
        '<div class="pet-zzz" id="pet-zzz">💤</div>' +
      '</div>' +
      '<div class="pet-tap-hint">👆 Ketuk hewan untuk bermain · dia suka jalan-jalan sendiri</div>' +
      '<div class="pet-meta">' +
        '<div class="pet-name">' + esc(info.phase.name) + ' <small>' + esc(an.name) + '</small></div>' +
        (info.next
          ? '<div class="xp-goal"><span>' + (c.xp || 0) + ' XP</span><span>' + info.remaining + ' XP lagi menjadi ' + esc(info.next.name) + '</span></div>' +
            '<div class="xpbar xpbar-big"><i style="width:' + Math.round(info.progress * 100) + '%"></i></div>'
          : '<div class="xp-goal"><span>' + (c.xp || 0) + ' XP</span><span>Tumbuh sempurna ✨</span></div>' +
            '<div class="xpbar xpbar-big"><i style="width:100%"></i></div>') +
      '</div></section>';

    h += '<div class="stat-row">' +
      '<div class="card stat"><span class="stat-ico">⭐</span><b>' + (c.points || 0) + '</b><small>Poin kebaikan</small></div>' +
      '<div class="card stat"><span class="stat-ico">✅</span><b>' + approvedToday.length + '</b><small>Disetujui hari ini</small></div>' +
      '<div class="card stat"><span class="stat-ico">💰</span><b>+' + sumToday + '</b><small>Poin hari ini</small></div>' +
    '</div>';

    /* --- Hadiah Impian (goals dari orang tua) --- */
    var goals = (Array.isArray(c.goals) ? c.goals.slice() : []).sort(function (a, b) {
      return (a.claimed ? 1 : 0) - (b.claimed ? 1 : 0) || (a.target || 0) - (b.target || 0);
    });
    if (goals.length) {
      var myPts = Number(c.points) || 0;
      h += '<h3 class="sec-title">🎯 Hadiah Impian</h3><div class="list goal-list">';
      goals.forEach(function (g) {
        var tgt = Math.max(1, Number(g.target) || 1);
        var pct = Math.max(0, Math.min(1, myPts / tgt));
        var reached = myPts >= tgt;
        var note = g.claimed
          ? '🎉 Sudah diberikan orang tua. Kamu hebat!'
          : (reached ? '✨ Siap diambil! Tunjukkan ke orang tua 🎉' : '💪 ' + Math.max(0, tgt - myPts) + ' poin lagi!');
        h += '<div class="card goal-card' + (g.claimed ? ' goal-done' : '') + (reached && !g.claimed ? ' goal-ready' : '') + '">' +
          '<div class="goal-emoji">' + esc(g.icon || '🎁') + '</div>' +
          '<div class="goal-main"><b>' + esc(g.title) + '</b>' +
          '<small>' + myPts + ' / ' + tgt + ' poin</small>' +
          '<div class="xpbar"><i style="width:' + Math.round(pct * 100) + '%"></i></div>' +
          '<small class="goal-note">' + note + '</small></div>' +
          (reached && !g.claimed ? '<div class="goal-badge">🏆</div>' : '') +
          '</div>';
      });
      h += '</div>';
    }

    h += '<button class="btn btn-primary btn-block btn-big" data-act="go-tasks">📝 Lapor Kegiatan Baik</button>';
    var pend = todayReports(c.id).filter(function (r) { return r.status === 'pending'; });
    if (pend.length) {
      h += '<div class="card pending-note"><b>⏳ ' + pend.length + ' laporan menunggu konfirmasi</b>' +
        '<small>' + pend.slice(0, 3).map(function (r) { return esc(r.title); }).join(' · ') + (pend.length > 3 ? ' · …' : '') + '</small></div>';
    }
    h += '</div>';
    return h;
  }

  /* ============================================================
     ANAK — KEGIATAN
     ============================================================ */
  function htmlChildTasks() {
    var c = childById(session.childId) || { id: session.childId, name: 'Anak' };
    var h = '<div class="page page-child">';
    h += '<section class="hero hero-child"><div class="hero-row"><div><h2>Kegiatan Baik</h2><p>Centang kegiatan yang sudah kamu lakukan hari ini, lalu laporkan sekaligus.</p></div><div class="hero-emoji">✅</div></div></section>';
    h += '<div class="chips">' +
      '<button class="chip' + (view.cat === 'all' ? ' active' : '') + '" data-cat="all">Semua</button>' +
      window.TD_TASKS.CATS.map(function (cat) {
        return '<button class="chip' + (view.cat === cat.id ? ' active' : '') + '" data-cat="' + cat.id + '">' + cat.icon + ' ' + cat.name + '</button>';
      }).join('') + '</div>';
    h += '<button class="btn btn-ghost btn-block btn-own-task" data-act="add-child-task" type="button">✏️ Buat Kegiatan Sendiri <small>otomatis +10 poin</small></button>';
    var ownTasks = data.tasks.filter(function (t) { return ownTaskOfChild(t, c.id); });
    var allCat = sortTasks(ownTasks.filter(function (t) { return view.cat === 'all' || t.category === view.cat; }));
    // kegiatan yang sudah disetujui hari ini pindah ke tab Riwayat
    var list = allCat.filter(function (t) { var st = statusOfTask(c.id, t.id); return !(st && st.status === 'approved'); });
    // hitungan "disetujui hari ini" diambil dari SEMUA kegiatan (bukan hanya kategori yang sedang dibuka)
    var doneToday = ownTasks.filter(function (t) { var st = statusOfTask(c.id, t.id); return !!(st && st.status === 'approved'); }).length;
    // buang pilihan yang tidak layak lagi
    var selectable = list.filter(function (t) { var st = statusOfTask(c.id, t.id); return !(st && st.status === 'pending'); });
    Object.keys(childSel).forEach(function (id) {
      var ok = selectable.some(function (t) { return t.id === id; });
      if (!ok) delete childSel[id];
    });
    var selIds = selectable.filter(function (t) { return childSel[t.id]; }).map(function (t) { return t.id; });
    var selPts = selectable.reduce(function (a, t) { return a + (childSel[t.id] ? (t.points || 0) : 0); }, 0);
    if (doneToday > 0) {
      h += '<div class="card done-note"><b>✅ ' + doneToday + ' kegiatan sudah disetujui hari ini</b>' +
        '<small>Lihat di tab <button class="link-btn" data-tab-go="history">Riwayat</button>.</small></div>';
    }
    if (selectable.length) {
      var allSel = selIds.length === selectable.length && selectable.length > 0;
      h += '<div class="task-bar">' +
        '<button class="bulk-all' + (allSel ? ' on' : '') + '" data-call="1" type="button" role="checkbox" aria-checked="' + (allSel ? 'true' : 'false') + '">' +
          '<span class="bulk-check' + (allSel ? ' on' : '') + '">✓</span> Pilih semua' +
        '</button>' +
        '<button class="btn btn-primary btn-sm" data-report-batch="1" type="button"' + (selIds.length ? '' : ' disabled') + '>' +
          '📨 Laporkan' + (selIds.length ? ' ' + selIds.length + ' (+' + selPts + ' poin)' : '') +
        '</button>' +
      '</div><div class="task-bar-spacer"></div>';
    }
    h += '<div class="list">';
    list.forEach(function (t) {
      var st = statusOfTask(c.id, t.id);
      var cat = window.TD_TASKS.cat(t.category);
      var pending = !!(st && st.status === 'pending');
      var sel = !pending && !!childSel[t.id];
      var right;
      if (pending) right = '<span class="pill pill-wait">⏳ Menunggu</span>';
      else right = '<span class="task-pts">+' + t.points + '<small>poin</small></span>';
      h += '<div class="card task-card' + (sel ? ' sel' : '') + (pending ? ' task-pending' : '') + (flashTask && flashTask.id === t.id && (Date.now() - flashTask.at < 1500) ? ' flash' : '') + '">' +
        (pending ? '<span class="task-check-space"></span>' : '<button class="bulk-check task-check' + (sel ? ' on' : '') + '" data-csel="' + esc(t.id) + '" type="button" role="checkbox" aria-checked="' + (sel ? 'true' : 'false') + '" aria-label="Pilih ' + esc(t.title) + '">✓</button>') +
        '<span class="task-cat" style="background:' + cat.color + '">' + cat.icon + '</span>' +
        '<div class="task-main"><b>' + esc(t.title) + '</b><small>' + cat.name + (t.custom && t.by === 'child' && t.byChild === c.id ? ' · <span class="own-tag">kegiatanmu</span>' : '') + (st && st.status === 'rejected' ? ' · <span class="rej-note">ditolak, lapor ulang</span>' : '') + '</small></div>' +
        '<div class="task-act">' + right + '</div></div>';
    });
    if (!list.length) h += '<div class="empty"><div class="empty-ico">🎉</div><b>' + (doneToday > 0 ? 'Semua kegiatan di sini sudah kamu selesaikan!' : 'Belum ada tugas di kategori ini.') + '</b><p>' + (doneToday > 0 ? 'Laporan yang disetujui orang tua ada di tab Riwayat.' : 'Minta orang tua menambah tugas di aplikasinya.') + '</p></div>';
    h += '</div></div>';
    return h;
  }

  /* ============================================================
     ANAK — GAME
     ============================================================ */
  function htmlChildGames() {
    var c = childById(session.childId) || { id: session.childId, animal: 'kucing', xp: 0, coins: 0 };
    var an = window.TD_PET.animal(c.animal);
    var G = window.TD_GAMES;
    if (G && G.useChild) G.useChild(c.id || session.childId || '', c.games || null);
    var total = G ? G.totalStars() : 0;
    var maxS = G ? G.maxStars() : 0;
    var coins = Number(c.coins) || 0;
    var h = '<div class="page page-child">';
    h += '<section class="hero hero-child"><div class="hero-row"><div><h2>Arena Game</h2><p>' + (G ? G.GAMES.length : 10) + ' game seru bareng ' + esc(an.name) + ' · 100 stage tiap game</p></div><div class="hero-emoji">🎮</div></div></section>';
    h += '<div class="card game-hero-card"><div class="game-hero-pet">' + window.TD_PET.svg(c.animal, c.xp || 0) + '</div>' +
      '<div><b>' + esc(an.name) + '</b><small>💰 ' + coins + ' koin · ⭐ ' + total + ' / ' + maxS + ' bintang</small>' +
      '<small class="muted">Kumpulkan koin 💰 dari game untuk dipakai di Toko (segera hadir).</small></div></div>';
    h += '<div class="game-list">' + (G ? G.GAMES : []).map(function (g) {
      var done = 0, st = 0;
      if (!g.free) {
        for (var i = 1; i <= G.STAGES; i++) { var n = G.starsOf(g.id, i); if (n) { done++; st += n; } }
      }
      return '<button class="game-card" type="button" data-game-open="' + g.id + '" style="--gc:' + g.color + '">' +
        '<span class="game-card-ico">' + g.emoji + '</span>' +
        '<span class="game-card-txt"><b>' + esc(g.name) + '</b><small>' + esc(g.desc) + '</small>' +
        '<em>' + (g.free ? 'Kebun bebas · tanpa stage · tumbuh menurut waktu' : done + '/' + G.STAGES + ' stage · ⭐ ' + st) + '</em></span>' +
        '<span class="game-card-go">▶</span></button>';
    }).join('') + '</div>';
    h += '<button class="btn btn-primary btn-block" data-game-open="menu" type="button">🎮 Buka Arena Game (Layar Penuh)</button>';
    h += '<p class="muted center small-note">Game berjalan layar penuh, tanpa iklan, memakai hewan kesayanganmu. Koin 💰 terkumpul otomatis.</p>';
    h += '</div>';
    return h;
  }

  /* ============================================================
     ANAK — RIWAYAT (kalender bulanan → pilih tanggal → kegiatan hari itu)
     ============================================================ */
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI_PENDEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  var HARI_PANJANG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function curMonthKey() { return U.dayKey().slice(0, 7); }
  function shiftMonthKey(key, delta) {
    var y = Number(key.slice(0, 4)), m = Number(key.slice(5, 7)) + delta;
    var d = new Date(y, m - 1, 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function reportDay(r) {
    if (r.day) return r.day;
    var ts = tsOf(r.createdAt);
    return ts ? U.dayKey(new Date(ts)) : '';
  }
  function dayLabel(key) {
    var y = Number(key.slice(0, 4)), m = Number(key.slice(5, 7)), dd = Number(key.slice(8, 10));
    var d = new Date(y, m - 1, dd);
    return HARI_PANJANG[d.getDay()] + ', ' + dd + ' ' + BULAN[m - 1] + ' ' + y;
  }

  function historyDayList(mine, dayKeyStr) {
    var list = mine.filter(function (r) { return reportDay(r) === dayKeyStr; });
    var approved = list.filter(function (r) { return r.status === 'approved'; });
    var pts = approved.reduce(function (a, r) { return a + (r.points || 0); }, 0);
    var h = '<div class="cal-day-head"><button class="link-btn" type="button" data-hist-back="1">‹ Kalender</button>' +
      '<b>' + esc(dayLabel(dayKeyStr)) + '</b></div>';
    h += '<div class="cal-day-sum"><span class="pill pill-ok">✓ ' + approved.length + ' disetujui</span>' +
      '<span class="pill pill-wait">+' + pts + ' poin</span>' +
      (list.length > approved.length ? '<span class="pill pill-muted">' + (list.length - approved.length) + ' lainnya</span>' : '') + '</div>';
    if (!list.length) {
      h += '<div class="card cal-empty"><b>Tidak ada kegiatan tercatat</b><small>Di hari ini belum ada laporan kegiatan.</small></div>';
      return h;
    }
    function order(r) { return r.status === 'pending' ? 0 : (r.status === 'approved' ? 1 : 2); }
    list = list.slice().sort(function (a, b) { return order(a) - order(b) || tsOf(b.createdAt) - tsOf(a.createdAt); });
    h += '<div class="list">' + list.map(function (r) {
      var cat = window.TD_TASKS.cat(r.category);
      return '<div class="card task-card"><span class="task-cat" style="background:' + cat.color + '">' + cat.icon + '</span>' +
        '<div class="task-main"><b>' + esc(r.title) + '</b><small>' + esc(cat.name) + ' · +' + (r.points || 0) + ' poin</small></div>' +
        '<div class="task-act">' + statusPill(r.status) + '</div></div>';
    }).join('') + '</div>';
    return h;
  }

  function htmlChildHistory() {
    var c = childById(session.childId) || { id: session.childId };
    var mine = data.reports.filter(function (r) { return r.childId === c.id; });
    var thisMonth = curMonthKey();
    var month = view.histMonth || thisMonth;
    var y = Number(month.slice(0, 4)), m = Number(month.slice(5, 7));
    var h = '<div class="page page-child">';
    h += '<section class="hero hero-child"><div class="hero-row"><div><h2>Riwayat Laporan</h2><p>' + mine.length + ' laporan tercatat · pilih tanggal di kalender</p></div><div class="hero-emoji">🕘</div></div></section>';

    if (view.histDay) {
      h += historyDayList(mine, view.histDay);
      h += '</div>';
      return h;
    }

    /* statistik per tanggal pada bulan terpilih */
    var byDay = {};
    mine.forEach(function (r) {
      var dk = reportDay(r);
      if (!dk || dk.slice(0, 7) !== month) return;
      var b = byDay[dk] || (byDay[dk] = { n: 0, ok: 0, no: 0, wait: 0, pts: 0 });
      b.n++;
      if (r.status === 'approved') { b.ok++; b.pts += (r.points || 0); }
      else if (r.status === 'rejected') b.no++;
      else b.wait++;
    });
    var monthTotal = 0, monthPts = 0, monthOk = 0;
    Object.keys(byDay).forEach(function (k) { monthTotal += byDay[k].n; monthOk += byDay[k].ok; monthPts += byDay[k].pts; });

    var nav = '<div class="cal-nav">' +
      '<button class="cal-arrow" type="button" data-hist-prev="1" aria-label="Bulan sebelumnya">‹</button>' +
      '<b>' + BULAN[m - 1] + ' ' + y + '</b>' +
      '<button class="cal-arrow" type="button" data-hist-next="1" aria-label="Bulan berikutnya"' + (month >= thisMonth ? ' disabled' : '') + '>›</button>' +
      '</div>';

    var firstDow = new Date(y, m - 1, 1).getDay();          /* 0 = Minggu */
    var lead = (firstDow + 6) % 7;                           /* Senin = 0 */
    var daysInMonth = new Date(y, m, 0).getDate();
    var cells = '';
    for (var i = 0; i < lead; i++) cells += '<span class="cal-blank"></span>';
    for (var d = 1; d <= daysInMonth; d++) {
      var key = month + '-' + String(d).padStart(2, '0');
      var st = byDay[key];
      var isToday = key === U.dayKey();
      var isFuture = key > U.dayKey();
      var dots = '';
      if (st) {
        if (st.ok) dots += '<i class="dot ok"></i>';
        if (st.wait) dots += '<i class="dot wait"></i>';
        if (st.no) dots += '<i class="dot no"></i>';
      }
      cells += '<button class="cal-day' + (st ? ' has' : '') + (isToday ? ' today' : '') + (isFuture ? ' future' : '') + '" type="button" data-hist-day="' + key + '"' + (isFuture ? ' disabled' : '') + '>' +
        '<span class="cal-num">' + d + '</span>' +
        (st ? '<span class="cal-count">' + st.n + '</span>' : '') +
        '<span class="cal-dots">' + dots + '</span></button>';
    }
    h += '<div class="card cal-card">' + nav +
      '<div class="cal-grid cal-head">' + HARI_PENDEK.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
      '<div class="cal-grid cal-days">' + cells + '</div>' +
      '<div class="cal-legend"><span><i class="dot ok"></i> Disetujui</span><span><i class="dot wait"></i> Menunggu</span><span><i class="dot no"></i> Ditolak</span></div>' +
      '</div>';
    h += '<div class="cal-month-sum"><span>📅 ' + monthTotal + ' laporan bulan ini</span><span>✅ ' + monthOk + ' disetujui</span><span>⭐ +' + monthPts + ' poin</span></div>';
    if (!monthTotal) {
      h += '<div class="empty small-empty"><div class="empty-ico">🕘</div><b>Belum ada laporan di ' + BULAN[m - 1] + ' ' + y + '</b><p>Geser bulan untuk melihat bulan lain, atau lapor kegiatan di tab Kegiatan.</p></div>';
    } else {
      h += '<p class="muted center small-note">Ketuk tanggal untuk melihat kegiatan di hari itu.</p>';
    }
    h += '</div>';
    return h;
  }

  /* ============================================================
     PROFIL (dua peran)
     ============================================================ */
  function htmlProfile() {
    var c = session.role === 'child' ? childById(session.childId) : null;
    var h = '<div class="page">';
    h += '<section class="hero hero-profile"><div class="hero-row"><div><h2>Profil</h2><p>' + (session.role === 'parent' ? 'Akun orang tua' : 'Akun anak') + '</p></div><div class="hero-emoji">⚙️</div></div></section>';
    h += '<div class="card prof-card">';
    if (c) {
      var an = window.TD_PET.animal(c.animal);
      var info = window.TD_PET.phaseInfo(c.animal, c.xp || 0);
      h += '<div class="prof-pet">' + window.TD_PET.svg(c.animal, c.xp || 0) + '</div>';
      h += '<div><b>' + esc(c.name) + '</b><small>' + esc(an.name) + ' · ' + esc(info.phase.name) + ' · ' + (c.xp || 0) + ' XP · ' + (c.points || 0) + ' poin · 💰 ' + (Number(c.coins) || 0) + '</small></div>';
    } else {
      h += '<div class="prof-avatar">' + U.logoSVG(54) + '</div><div><b>Orang Tua</b><small>' + esc((data.family && data.family.parentEmail) || 'Mode orang tua') + '</small></div>';
    }
    h += '</div>';
    if (session.role === 'parent') {
      h += '<div class="card info-card"><b>Mode data</b><small>' + (B.mode === 'firebase' ? 'Firebase (sinkron antar perangkat)' : 'Demo lokal (hanya perangkat ini)') + '</small></div>';
      h += '<div class="card danger-zone"><b>Hapus akun &amp; semua data</b><small>Menghapus akun orang tua ini beserta profil anak, tugas, laporan, poin, hadiah, dan token notifikasi. Tindakan ini tidak bisa dibatalkan.</small>' +
        '<button class="btn btn-ghost danger btn-block" data-act="delete-account" type="button">Hapus Akun &amp; Semua Data</button></div>';
    }
    h += '<button class="btn btn-ghost btn-block" data-act="logout">Keluar</button>';
    h += '<a class="btn btn-ghost btn-block" href="privacy.html" target="_blank">Kebijakan Privasi</a>';
    h += '<p class="muted center small-note">Tamadien v' + esc(window.TD_CONFIG.VERSION) + ' · dibuat untuk keluarga Indonesia</p>';
    h += '</div>';
    return h;
  }

  /* ============================================================
     AKSI
     ============================================================ */
  /* laporan pending yang dipilih — HARUS memakai filter anak yang sama dengan tampilan,
     supaya aksi tidak pernah memutuskan laporan yang tidak terlihat/dihitung di layar */
  function selectedPending() {
    return data.reports.filter(function (r) {
      return r.status === 'pending' && bulkSel[r.id] && (bulkChild === 'all' || r.childId === bulkChild)
        && data.children.some(function (c) { return c.id === r.childId; });
    });
  }

  /* jalankan keputusan (approved/rejected) satu per satu dengan pengaman:
     - tiap panggilan dibungkus Promise + timeout 15 dtk (tidak bisa menggantung selamanya)
     - token sesi: logout mengganti bulkToken → antrean lama berhenti tanpa menyentuh sesi baru
     - bulkBusy selalu dibersihkan di finally & tombol ditampilkan nonaktif selama proses */
  function runBulkDecision(pend, status) {
    var my = {};
    bulkToken = my;
    bulkBusy = true;
    render();
    var remaining = pend.slice(), done = 0, granted = 0, fail = 0;
    function finish() {
      if (bulkToken !== my) return;
      bulkBusy = false;
      if (done) {
        if (status === 'approved') { sfx('approve'); U.toast(done + ' laporan disetujui' + (fail ? ' · ' + fail + ' gagal' : '') + ' · +' + granted + ' poin', 'ok'); }
        else { sfx('reject'); U.toast(done + ' laporan ditolak' + (fail ? ' · ' + fail + ' gagal' : ''), 'warn'); }
      } else { sfx('reject'); U.toast(status === 'approved' ? 'Gagal menyetujui laporan.' : 'Gagal menolak laporan.', 'err'); }
      render();
    }
    function step() {
      if (bulkToken !== my) return;         /* sesi berubah → hentikan antrean lama */
      if (!remaining.length) { finish(); return; }
      var r = remaining.shift();
      var p = new Promise(function (resolve) {
        var settled = false;
        function res(v) { if (settled) return; settled = true; clearTimeout(timer); resolve(v); }
        var timer = setTimeout(function () { res('timeout'); }, 15000);
        try {
          Promise.resolve().then(function () { return B.decideReport(r.id, status); })
            .then(function () { res('ok'); }, function (e) { console.warn('bulk decide gagal', r.id, e && e.message); res('err'); });
        } catch (e) { console.warn('bulk decide throw', r.id, e && e.message); res('err'); }
      });
      p.then(function (out) {
        if (bulkToken !== my) return;
        if (out === 'ok') { done++; if (status === 'approved') granted += (r.points || 0); delete bulkSel[r.id]; } else fail++;
        step();
      });
    }
    step();
  }

  function approveSelected() {
    if (bulkBusy) return;
    var pend = selectedPending();
    if (!pend.length) return;
    var total = pend.reduce(function (a, r) { return a + (r.points || 0); }, 0);
    var names = [];
    pend.forEach(function (r) { var n = r.childName || 'Anak'; if (names.indexOf(n) < 0) names.push(n); });
    U.confirmDialog('Setujui ' + pend.length + ' laporan?',
      'Poin total +' + total + ' akan diberikan ke ' + names.join(', ') + '.',
      'Setujui Semua', 'Batal').then(function (ok) {
      if (!ok || bulkBusy) return;
      runBulkDecision(pend, 'approved');
    });
  }

  function rejectSelected() {
    if (bulkBusy) return;
    var pend = selectedPending();
    if (!pend.length) return;
    var names = [];
    pend.forEach(function (r) { var n = r.childName || 'Anak'; if (names.indexOf(n) < 0) names.push(n); });
    U.confirmDialog('Tolak ' + pend.length + ' laporan?',
      'Laporan berikut belum disetujui untuk ' + names.join(', ') + '. Anak bisa melapor ulang nanti.',
      'Tolak Semua', 'Batal').then(function (ok) {
      if (!ok || bulkBusy) return;
      runBulkDecision(pend, 'rejected');
    });
  }

  function bindParentActions(v) {
    $all('[data-bulk]', v).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = b.dataset.bulk;
        if (bulkSel[id]) delete bulkSel[id]; else bulkSel[id] = 1;
        sfx('tap');
        render();
      });
    });
    $all('[data-bulk-all]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var pend = data.reports.filter(function (r) { return r.status === 'pending' && (bulkChild === 'all' || r.childId === bulkChild); });
        var allSel = pend.length > 0 && pend.every(function (r) { return bulkSel[r.id]; });
        pend.forEach(function (r) { if (allSel) delete bulkSel[r.id]; else bulkSel[r.id] = 1; });
        sfx('tap');
        render();
      });
    });
    $all('[data-bulk-child]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        bulkChild = b.dataset.bulkChild;
        sfx('tap');
        render();
      });
    });
    $all('[data-bulk-approve]', v).forEach(function (b) {
      b.addEventListener('click', function () { approveSelected(); });
    });
    $all('[data-bulk-reject]', v).forEach(function (b) {
      b.addEventListener('click', function () { rejectSelected(); });
    });
    $all('[data-act="go-children"]', v).forEach(function (b) { b.addEventListener('click', function () { sfx('tap'); view.tab = 'children'; render(); window.scrollTo(0, 0); }); });
    $all('[data-act="logout"]', v).forEach(function (b) { b.addEventListener('click', function () { B.logout(); view.tab = null; }); });
    $all('[data-act="delete-account"]', v).forEach(function (b) { b.addEventListener('click', function () { sfx('tap'); openDeleteAccount(); }); });
    $all('[data-copy]', v).forEach(function (b) {
      b.addEventListener('click', function () { copyText(b.dataset.copy); });
    });
    $all('[data-rmchild]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.rmchild;
        var c = childById(id) || {};
        U.confirmDialog('Hapus anak?', 'Profil ' + (c.name || 'anak') + ' akan dihapus dari keluarga. Anak tidak bisa masuk lagi dengan kodenya.', 'Hapus', 'Batal')
          .then(function (ok) { if (ok) B.removeChild(id).then(function () { U.toast('Profil anak dihapus.'); }).catch(function (e) { U.toast(e.message, 'err'); }); });
      });
    });
    $all('[data-rename]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.rename;
        var c = childById(id) || {};
        U.modal('<label class="field">Nama anak<input id="rn-name" maxlength="24" value="' + esc(c.name || '') + '"></label>' +
          '<div class="modal-actions"><button class="btn btn-ghost" data-close="1">Batal</button><button class="btn btn-primary" id="rn-save">Simpan</button></div>', {
          title: 'Ubah nama anak',
          onOpen: function (card) {
            card.querySelector('#rn-save').addEventListener('click', function () {
              var name = card.querySelector('#rn-name').value.trim();
              if (!name) return;
              B.renameChild(id, name).then(function () { U.closeModal(); U.toast('Nama diperbarui.'); }).catch(function (e) { U.toast(e.message, 'err'); });
            });
          }
        });
      });
    });
    $all('[data-act="add-child"]', v).forEach(function (b) {
      b.addEventListener('click', function () { openAddChild(); });
    });
    $all('[data-act="add-task"]', v).forEach(function (b) {
      b.addEventListener('click', function () { openAddTask(); });
    });
    $all('[data-rmtask]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.rmtask;
        U.confirmDialog('Hapus tugas?', 'Tugas ini akan hilang dari daftar anak.', 'Hapus', 'Batal')
          .then(function (ok) { if (ok) B.removeTask(id).then(function () { U.toast('Tugas dihapus.'); }).catch(function (e) { U.toast(e.message, 'err'); }); });
      });
    });
    /* ---------- hadiah / goals ---------- */
    $all('[data-act="add-goal"]', v).forEach(function (b) {
      b.addEventListener('click', function () { sfx('pop'); openAddGoal(); });
    });
    $all('[data-goal-claim]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var parts = String(b.dataset.goalClaim).split('|');
        var cid = parts[0], gid = parts[1];
        var c = childById(cid) || {};
        var g = (c.goals || []).filter(function (x) { return x.id === gid; })[0] || {};
        U.confirmDialog('Tandai hadiah sudah diberikan?',
          'Hadiah "' + (g.title || 'hadiah') + '" akan ditandai sudah diberikan ke ' + (c.name || 'anak') + '. Poin anak tidak dikurangi.',
          'Ya, sudah diberikan', 'Batal').then(function (ok) {
          if (!ok) return;
          B.claimGoal(cid, gid).then(function () {
            sfx('levelup');
            U.toast('🎉 Hadiah ditandai sudah diberikan ke ' + (c.name || 'anak') + '.', 'ok');
          }).catch(function (e) { U.toast((e && e.message) || 'Gagal', 'err'); });
        });
      });
    });
    $all('[data-goal-del]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var parts = String(b.dataset.goalDel).split('|');
        var cid = parts[0], gid = parts[1];
        var c = childById(cid) || {};
        var g = (c.goals || []).filter(function (x) { return x.id === gid; })[0] || {};
        U.confirmDialog('Hapus hadiah?', 'Target "' + (g.title || 'hadiah') + '" akan dihapus dari aplikasi ' + (c.name || 'anak') + '.', 'Hapus', 'Batal')
          .then(function (ok) {
            if (!ok) return;
            B.removeGoal(cid, gid).then(function () { U.toast('Hadiah dihapus.'); }).catch(function (e) { U.toast((e && e.message) || 'Gagal', 'err'); });
          });
      });
    });
  }

  function bindChildActions(v) {
    $all('[data-act="go-tasks"]', v).forEach(function (b) { b.addEventListener('click', function () { sfx('tap'); view.tab = 'tasks'; render(); window.scrollTo(0, 0); }); });
    $all('[data-act="add-child-task"]', v).forEach(function (b) {
      b.addEventListener('click', function () { sfx('pop'); openAddChildTask(); });
    });
    $all('[data-act="pet-pet"]', v).forEach(function (b) {
      b.addEventListener('click', function () { petInteract(b); });
    });
    $all('[data-tab-go]', v).forEach(function (b) {
      b.addEventListener('click', function () { sfx('tap'); view.tab = b.dataset.tabGo; render(); window.scrollTo(0, 0); });
    });
    $all('[data-game-open]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var c = childById(session.childId) || {};
        var cid = c.id || session.childId || '';
        sfx('pop');
        var gid = b.dataset.gameOpen;
        var def = null;
        window.TD_GAMES.GAMES.forEach(function (g) { if (g.id === gid) def = g; });
        window.TD_GAMES.open({
          animalId: c.animal || 'kucing', xp: c.xp || 0, childId: cid,
          coins: Number(c.coins) || 0, farm: c.farm || null, progress: c.games || null,
          coinHook: function (delta) {
            B.addCoins(cid, delta).then(function (next) {
              if (typeof next === 'number') {
                window.TD_GAMES.setCoins(next);
                var cc = childById(cid);
                if (cc) cc.coins = next;
              }
            }).catch(function (e) {
              /* jangan ubah saldo lokal saat gagal: sebelumnya saldo tampak bertambah padahal Firestore menolak */
              console.warn('simpan koin gagal', e && e.message);
              U.toast('Koin gagal disimpan. Periksa koneksi lalu coba lagi.', 'err');
            });
          },
          farmHook: function (farm) {
            var cc2 = childById(cid); if (cc2) cc2.farm = farm;
            B.saveFarm(cid, farm).catch(function (e) { console.warn('simpan kebun gagal', e && e.message); });
          },
          progHook: function (prog) {
            var cc3 = childById(cid); if (cc3) cc3.games = prog;
            if (B.saveProgress) B.saveProgress(cid, prog).catch(function (e) { console.warn('simpan progres gagal', e && e.message); });
          },
          screen: (def && def.free) ? 'farm' : 'menu'
        });
        if (gid && gid !== 'menu' && !(def && def.free)) window.TD_GAMES.openStages(gid);
      });
    });
    $all('[data-act="logout"]', v).forEach(function (b) { b.addEventListener('click', function () { B.logout(); view.tab = null; }); });
    $all('[data-cat]', v).forEach(function (b) {
      b.addEventListener('click', function () { sfx('tap'); view.cat = b.dataset.cat; render(); });
    });
    $all('[data-csel]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.csel;
        if (childSel[id]) delete childSel[id]; else childSel[id] = 1;
        sfx(childSel[id] ? 'check' : 'tap');
        var st = window.scrollY;
        render();
        window.scrollTo(0, st);
      });
    });
    $all('[data-call]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var c = childById(session.childId) || { id: session.childId };
        var list = data.tasks.filter(function (t) {
          if (!ownTaskOfChild(t, c.id)) return false;
          if (view.cat !== 'all' && t.category !== view.cat) return false;
          var st = statusOfTask(c.id, t.id);
          return !(st && (st.status === 'approved' || st.status === 'pending'));
        });
        var allSel = list.length > 0 && list.every(function (t) { return childSel[t.id]; });
        list.forEach(function (t) { if (allSel) delete childSel[t.id]; else childSel[t.id] = 1; });
        sfx('tap');
        var st = window.scrollY;
        render();
        window.scrollTo(0, st);
      });
    });
    $all('[data-report-batch]', v).forEach(function (b) {
      b.addEventListener('click', function () { openBatchReport(); });
    });
    /* ---------- riwayat: kalender bulanan ---------- */
    $all('[data-hist-prev]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        sfx('tap');
        view.histMonth = shiftMonthKey(view.histMonth || curMonthKey(), -1);
        view.histDay = null;
        render();
      });
    });
    $all('[data-hist-next]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.disabled) return;
        sfx('tap');
        view.histMonth = shiftMonthKey(view.histMonth || curMonthKey(), 1);
        view.histDay = null;
        render();
      });
    });
    $all('[data-hist-day]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.disabled) return;
        sfx('tap');
        var key = b.dataset.histDay;
        view.histMonth = key.slice(0, 7);
        view.histDay = key;
        render();
        window.scrollTo(0, 0);
      });
    });
    $all('[data-hist-back]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        sfx('tap');
        view.histDay = null;
        render();
        window.scrollTo(0, 0);
      });
    });
  }

  /* ---------- anak: buat kegiatan sendiri (poin selalu +10) ---------- */
  function openAddChildTask() {
    var c = childById(session.childId) || { id: session.childId };
    var mine = data.tasks.filter(function (t) { return t.custom && t.by === 'child' && t.byChild === (c.id || session.childId); });
    var picked = 'rumah';
    var html = '<p class="modal-text center">Tulis kegiatan baik yang kamu lakukan sendiri. Poinnya <b>otomatis +10</b>, tetap menunggu persetujuan orang tua.</p>' +
      '<label class="field">Nama kegiatan<input id="ct-title" maxlength="60" placeholder="mis. Membantu tetangga pindahan" autocomplete="off"></label>' +
      '<p class="field-label">Kategori</p><div class="chips" id="ct-cats">' +
      window.TD_TASKS.CATS.map(function (cat) {
        return '<button type="button" class="chip' + (cat.id === picked ? ' active' : '') + '" data-ctcat="' + cat.id + '">' + cat.icon + ' ' + cat.name + '</button>';
      }).join('') + '</div>' +
      '<p class="own-points">⭐ Poin kegiatan ini: <b>+10</b> <small>(tidak bisa diubah)</small></p>' +
      '<p class="goal-err" id="ct-err"></p>' +
      '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-close="1">Batal</button>' +
      '<button class="btn btn-primary" type="button" id="ct-save">✏️ Tambah Kegiatan</button></div>';
    if (mine.length) html += '<p class="muted center small-note">Kamu sudah punya ' + mine.length + ' kegiatan buatan sendiri.</p>';
    U.modal(html, {
      title: 'Buat Kegiatan Sendiri',
      onOpen: function (card) {
        var mid = U.modalId ? U.modalId() : 0;
        var titleEl = card.querySelector('#ct-title');
        var errEl = card.querySelector('#ct-err');
        card.querySelectorAll('[data-ctcat]').forEach(function (b) {
          b.addEventListener('click', function () {
            picked = b.dataset.ctcat;
            card.querySelectorAll('[data-ctcat]').forEach(function (x) { x.classList.toggle('active', x === b); });
            sfx('tap');
          });
        });
        card.querySelector('#ct-save').addEventListener('click', function () {
          var title = titleEl.value.trim();
          if (title.length < 3) { errEl.textContent = 'Nama kegiatan minimal 3 huruf.'; titleEl.focus(); return; }
          if (title.length > 60) { errEl.textContent = 'Nama kegiatan maksimal 60 huruf.'; titleEl.focus(); return; }
          if (mine.length >= 50) { errEl.textContent = 'Sudah ada 50 kegiatan buatanmu. Minta orang tua menghapus yang tidak dipakai.'; return; }
          var btn = card.querySelector('#ct-save');
          btn.disabled = true;
          B.addChildTask(c.id || session.childId, { title: title, category: picked }).then(function () {
            sfx('check');
            if (!U.modalId || U.modalId() === mid) U.closeModal();
            U.toast('✏️ Kegiatan "' + title + '" ditambahkan! Poin +10 setelah disetujui orang tua.', 'ok');
            render();
          }).catch(function (e) {
            btn.disabled = false;
            errEl.textContent = (e && e.message) || 'Gagal menambah kegiatan.';
          });
        });
      }
    });
  }

  /* ---------- lapor banyak kegiatan sekaligus ---------- */
  function openBatchReport() {
    var c = childById(session.childId) || { id: session.childId, name: 'Anak' };
    var tasks = data.tasks.filter(function (t) { return childSel[t.id] && ownTaskOfChild(t, c.id); });
    if (!tasks.length) return;
    var total = tasks.reduce(function (a, t) { return a + (t.points || 0); }, 0);
    sfx('pop');
    var rows = tasks.map(function (t) {
      var cat = window.TD_TASKS.cat(t.category);
      return '<li><span class="lp-ico" style="background:' + cat.color + '">' + cat.icon + '</span>' + esc(t.title) + '<b>+' + t.points + '</b></li>';
    }).join('');
    U.modal('<p class="modal-text center">Kamu sudah melakukan <b>' + tasks.length + ' kegiatan</b> ini?</p>' +
      '<ul class="batch-list">' + rows + '</ul>' +
      '<p class="modal-text center muted">Orang tua akan menerima <b>1 notifikasi</b> untuk ' + tasks.length + ' laporan ini. Jika disetujui, kamu dapat <b>+' + total + ' poin</b>.</p>' +
      '<div class="modal-actions"><button class="btn btn-ghost" data-close="1">Belum</button><button class="btn btn-primary" id="rp-ok">Ya, laporkan! 📨</button></div>', {
      title: 'Laporkan ' + tasks.length + ' kegiatan',
      onOpen: function (card) {
        var mid = U.modalId ? U.modalId() : 0;
        card.querySelector('#rp-ok').addEventListener('click', function () {
          var btn = card.querySelector('#rp-ok');
          btn.disabled = true;
          B.reportTasks(c.id, tasks).then(function () {
            if (!U.modalId || U.modalId() === mid) U.closeModal();
            flashTask = { id: tasks[0].id, at: Date.now() };
            childSel = {};
            sfx('send');
            U.toast(tasks.length + ' laporan terkirim! Tunggu konfirmasi orang tua 💌', 'ok');
            render();
          }).catch(function (e) {
            /* sebagian chunk mungkin sudah tersimpan: tutup modal & render ulang supaya kegiatan
               yang sudah pending tidak ikut terpilih lagi (retry hanya mengirim sisanya) */
            btn.disabled = false;
            if (!U.modalId || U.modalId() === mid) U.closeModal();
            render();
            U.toast(((e && e.message) || 'Gagal mengirim') + ' — periksa daftar, kegiatan yang sudah terkirim ditandai ⏳', 'err');
          });
        });
      }
    });
  }

  /* ---------- modal: tambah anak ---------- */
  function openAddChild() {
    sfx('pop');
    var PET = window.TD_PET;
    var animals = PET.ANIMALS;
    var chosen = animals[0].id;
    var group = 'all';
    var q = '';
    function filtered() {
      return animals.filter(function (a) {
        if (group !== 'all' && a.group !== group) return false;
        if (q && a.name.toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
    }
    function gridHtml() {
      var list = filtered();
      if (!list.length) return '<p class="muted center small-note">Hewan tidak ditemukan.</p>';
      return list.map(function (a) {
        return '<button class="animal-pick' + (a.id === chosen ? ' active' : '') + '" data-animal="' + a.id + '" type="button">' +
          '<span class="animal-prev">' + PET.svg(a.id, PET.THRESH.dewasa) + '</span><span class="animal-name">' + esc(a.name) + '</span></button>';
      }).join('');
    }
    function pickedHtml() {
      var a = PET.animal(chosen);
      var ph = PET.phasesFor(a);
      return '<span class="picked-prev">' + PET.svg(chosen, PET.THRESH.dewasa) + '</span>' +
        '<div class="picked-txt"><b>' + esc(a.name) + '</b><small>Fase: ' + ph.map(function (x) { return esc(x.name); }).join(' → ') + '</small></div>';
    }
    var html = '<label class="field">Nama anak<input id="ac-name" maxlength="24" placeholder="mis. Ahmad" autocomplete="off"></label>' +
      '<p class="field-label">Pilih hewan peliharaan <span class="muted">(' + animals.length + ' pilihan)</span></p>' +
      '<input id="ac-search" class="ac-search" type="search" placeholder="Cari nama hewan…" autocomplete="off">' +
      '<div class="chips" id="ac-groups">' +
        '<button class="chip active" data-g="all" type="button">Semua</button>' +
        PET.GROUPS.map(function (g) { return '<button class="chip" data-g="' + g.id + '" type="button">' + g.icon + ' ' + esc(g.name) + '</button>'; }).join('') +
      '</div>' +
      '<div class="animal-grid" id="ac-grid">' + gridHtml() + '</div>' +
      '<div class="modal-foot">' +
        '<div class="picked-card" id="ac-picked">' + pickedHtml() + '</div>' +
        '<p class="form-err" id="ac-err"></p>' +
        '<div class="modal-actions"><button class="btn btn-ghost" data-close="1" type="button">Batal</button><button class="btn btn-primary" id="ac-save" type="button">Buat &amp; dapatkan kode</button></div>' +
      '</div>';
    U.modal(html, {
      title: 'Tambah anak',
      full: true,
      onOpen: function (card) {
        card.classList.add('modal-add');
        var modalToken = U.modalId ? U.modalId() : 0;
        var grid = card.querySelector('#ac-grid');
        var picked = card.querySelector('#ac-picked');
        var search = card.querySelector('#ac-search');
        var save = card.querySelector('#ac-save');
        var nameInput = card.querySelector('#ac-name');
        var err = card.querySelector('#ac-err');
        function sync() {
          save.disabled = false;
          save.textContent = 'Buat ' + PET.animal(chosen).name + ' & dapatkan kode';
        }
        /* tombol selalu terlihat; aktif begitu nama diisi & hewan dipilih */
        card.querySelectorAll('#ac-groups .chip').forEach(function (b) {
          b.addEventListener('click', function () {
            card.querySelectorAll('#ac-groups .chip').forEach(function (x) { x.classList.remove('active'); });
            b.classList.add('active');
            group = b.dataset.g;
            grid.innerHTML = gridHtml();
            sfx('tap');
          });
        });
        search.addEventListener('input', function () {
          q = search.value.trim().toLowerCase();
          grid.innerHTML = gridHtml();
        });
        nameInput.addEventListener('input', function () { err.textContent = ''; sync(); });
        grid.addEventListener('click', function (e) {
          var b = e.target.closest('.animal-pick');
          if (!b || !b.dataset.animal) return;
          chosen = b.dataset.animal;
          card.querySelectorAll('.animal-pick').forEach(function (x) { x.classList.toggle('active', x.dataset.animal === chosen); });
          picked.innerHTML = pickedHtml();
          sfx('pop');
          sync();
        });
        save.addEventListener('click', function () {
          var name = nameInput.value.trim();
          if (!name) { err.textContent = 'Nama anak wajib diisi dulu ya.'; nameInput.focus(); return; }
          save.disabled = true;
          B.createChild({ name: name, animal: chosen }).then(function (res) {
          sfx('approve');
          /* hanya tutup/ganti modal bila sheet ini masih yang terbuka (tidak menutup dialog lain) */
          if (!U.modalId || U.modalId() === modalToken) {
            U.closeModal();
            showChildCode(name, res.code, chosen);
          } else {
            U.toast('Anak "' + name + '" dibuat. Kodenya ada di kartu anak.', 'ok');
            render();
          }
          }).catch(function (e) {
          sync();
          err.textContent = e.message || 'Gagal membuat anak.';
          });
        });
        sync();
      }
    });
  }

  function showChildCode(name, code, animal) {
    U.modal('<div class="code-hero"><div class="code-pet">' + window.TD_PET.svg(animal || 'kucing', window.TD_PET.THRESH.dewasa) + '</div>' +
      '<p class="center"><b>' + esc(name) + '</b> siap! Bagikan kode ini untuk masuk di HP anak:</p>' +
      '<div class="code-big" id="cc-code">' + esc(code) + '</div>' +
      '<button class="btn btn-primary btn-block" id="cc-copy">Salin Kode</button>' +
      '<p class="muted center small-note">Di HP anak: pilih <b>Anak</b>, lalu masukkan 8 karakter kode ini. Simpan baik-baik.</p>' +
      '</div><div class="modal-actions"><button class="btn btn-ghost btn-block" data-close="1">Selesai</button></div>', {
      title: 'Kode anak berhasil dibuat',
      onOpen: function (card) {
        card.querySelector('#cc-copy').addEventListener('click', function () { copyText(code); });
      }
    });
  }

  /* ---------- modal: tambah tugas ---------- */
  function openAddTask() {
    var cats = window.TD_TASKS.CATS;
    var pts = [5, 10, 15, 20, 25, 30];
    var html = '<label class="field">Nama tugas<input id="at-title" maxlength="60" placeholder="mis. Membantu adik belajar" autocomplete="off"></label>' +
      '<p class="field-label">Kategori</p><div class="chips" id="at-cats">' + cats.map(function (c, i) {
        return '<button class="chip' + (i === 0 ? ' active' : '') + '" data-c="' + c.id + '" type="button">' + c.icon + ' ' + c.name + '</button>';
      }).join('') + '</div>' +
      '<p class="field-label">Poin</p><div class="chips" id="at-pts">' + pts.map(function (p, i) {
        return '<button class="chip' + (i === 1 ? ' active' : '') + '" data-p="' + p + '" type="button">+' + p + '</button>';
      }).join('') + '</div>' +
      '<p class="form-err" id="at-err"></p>' +
      '<div class="modal-actions"><button class="btn btn-ghost" data-close="1">Batal</button><button class="btn btn-primary" id="at-save">Tambah</button></div>';
    U.modal(html, {
      title: 'Tambah tugas',
      onOpen: function (card) {
        var cat = cats[0].id, point = 10;
        card.querySelectorAll('#at-cats .chip').forEach(function (b) {
          b.addEventListener('click', function () { card.querySelectorAll('#at-cats .chip').forEach(function (x) { x.classList.remove('active'); }); b.classList.add('active'); cat = b.dataset.c; });
        });
        card.querySelectorAll('#at-pts .chip').forEach(function (b) {
          b.addEventListener('click', function () { card.querySelectorAll('#at-pts .chip').forEach(function (x) { x.classList.remove('active'); }); b.classList.add('active'); point = +b.dataset.p; });
        });
        card.querySelector('#at-save').addEventListener('click', function () {
          var title = card.querySelector('#at-title').value.trim();
          var err = card.querySelector('#at-err');
          if (!title) { err.textContent = 'Nama tugas wajib diisi.'; return; }
          var btn = card.querySelector('#at-save');
          btn.disabled = true;
          B.addTask({ title: title, category: cat, points: point }).then(function () {
            U.closeModal(); sfx('check'); U.toast('Tugas ditambahkan.', 'ok');
          }).catch(function (e) {
            btn.disabled = false; err.textContent = e.message || 'Gagal menambah tugas.';
          });
        });
      }
    });
  }

  /* ---------- interaksi hewan peliharaan ---------- */
  var PET_LINES = [
    'Hihi, aku senang! ❤', 'Terima kasih sudah berbuat baik!', 'Ayo lapor kegiatan lagi!',
    'Aku bangga padamu! 🌟', 'Ketuk lagi dong!', 'Kamu hebat hari ini!', 'Aku ikut senang! 🎈',
    'Jangan lupa sholat ya!', 'Main lagi yuk!'
  ];
  var petLineIdx = 0;
  function petInteract(btn) {
    var c = childById(session.childId);
    if (!c) return;
    sfx('pet');
    var zz = document.getElementById('pet-zzz');
    if (zz) zz.classList.remove('on');
    var mv = document.getElementById('pet-mover');
    if (mv) { mv.classList.remove('happy'); void mv.offsetWidth; mv.classList.add('happy'); }
    btn.classList.remove('jump');
    void btn.offsetWidth;
    btn.classList.add('jump');
    var stage = btn.closest('.pet-stage') || btn.parentNode;
    var icons = ['❤️', '💛', '✨', '💚', '⭐', '🎈'];
    for (var i = 0; i < 6; i++) {
      var hrt = document.createElement('span');
      hrt.className = 'pet-heart';
      hrt.textContent = icons[Math.floor(Math.random() * icons.length)];
      hrt.style.left = (30 + Math.random() * 40) + '%';
      hrt.style.animationDelay = (i * 0.08) + 's';
      stage.appendChild(hrt);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1500); })(hrt);
    }
    var b = document.getElementById('pet-bubble');
    if (b) {
      petLineIdx = (petLineIdx + 1 + Math.floor(Math.random() * 2)) % PET_LINES.length;
      b.textContent = PET_LINES[petLineIdx];
      b.classList.remove('bounce');
      void b.offsetWidth;
      b.classList.add('bounce');
    }
  }


  /* ---------- hewan berjalan & akrobat di beranda ---------- */
  var petRoamRaf = 0;
  var petSleepLines = ['Zzz… aku tidur sebentar', 'Aku istirahat dulu ya…', 'Mimpi indah… 💤'];
  function stopPetRoam() {
    if (petRoamRaf) cancelAnimationFrame(petRoamRaf);
    petRoamRaf = 0;
    var z = document.getElementById('pet-zzz');
    if (z) z.classList.remove('on');
  }
  function startPetRoam() {
    stopPetRoam();
    var arena = document.getElementById('pet-arena');
    var mover = document.getElementById('pet-mover');
    var btn = document.getElementById('pet-btn');
    var shadow = document.getElementById('pet-shadow');
    var zzz = document.getElementById('pet-zzz');
    if (!arena || !mover || !btn) return;
    var c = childById(session.childId) || {};
    var phase = window.TD_PET.phaseInfo(c.animal, c.xp || 0).phase.id;
    var isTelur = phase === 'telur', isUlat = phase === 'ulat';
    var half = function () { return Math.max(0, arena.clientWidth / 2 - mover.offsetWidth / 2 - 6); };
    var x = 0, y = 0, rot = 0, facing = 1, sx = 1, sy = 1;
    var st = { act: null, t0: 0, dur: 1, x0: 0, x1: 0 };
    var t0 = performance.now();
    var nextAt = t0 + 700;

    var POSES = {
      walk:     { dur: 1.5, move: true,  pose: function (p, t) { return { y: -Math.abs(Math.sin(t * 9)) * 4, rot: Math.sin(t * 9) * 6 }; } },
      run:      { dur: 1.0, move: true,  pose: function (p, t) { return { y: -Math.abs(Math.sin(t * 17)) * 11, rot: Math.sin(t * 17) * 5, sx: 1.04, sy: 0.96 }; } },
      hop:      { dur: 1.2, move: true,  pose: function (p, t) { var s = Math.abs(Math.sin(p * Math.PI * 2)); return { y: -s * 62, rot: 0, sx: 1 + (1 - s) * 0.06, sy: 1 - (1 - s) * 0.06 }; } },
      hop3:     { dur: 1.4, move: true,  pose: function (p, t) { var s = Math.abs(Math.sin(p * Math.PI * 3)); return { y: -s * 42, rot: 0, sx: 1 + (1 - s) * 0.05, sy: 1 - (1 - s) * 0.05 }; } },
      roll:     { dur: 1.1, move: true,  pose: function (p, t) { return { y: -Math.sin(p * Math.PI) * 14, rot: 360 * p }; } },
      flip:     { dur: 1.0, move: true,  pose: function (p, t) { return { y: -Math.sin(p * Math.PI) * 78, rot: -360 * p }; } },
      kip:      { dur: 0.9, move: false, pose: function (p, t) { return { y: -Math.sin(p * Math.PI) * 70, rot: 360 * p }; } },
      spin:     { dur: 1.2, move: false, pose: function (p, t) { var a = p * Math.PI; return { y: -Math.sin(a) * 26, rot: 360 * p, sx: 0.94 + Math.sin(a) * 0.1, sy: 0.94 + Math.sin(a) * 0.1 }; } },
      dance:    { dur: 1.6, move: false, pose: function (p, t) { return { y: -Math.abs(Math.sin(t * 11)) * 15, rot: Math.sin(t * 11) * 16 }; } },
      wiggle:   { dur: 1.0, move: false, pose: function (p, t) { return { y: 0, rot: Math.sin(t * 11) * 14, sx: 1 + Math.sin(t * 11) * 0.04, sy: 1 - Math.sin(t * 11) * 0.04 }; } },
      crawl:    { dur: 1.8, move: true,  pose: function (p, t) { return { y: -Math.abs(Math.sin(t * 5)) * 5, rot: Math.sin(t * 5) * 4, sx: 1.05, sy: 0.9 }; } },
      inch:     { dur: 1.3, move: true,  pose: function (p, t) { var s = Math.abs(Math.sin(p * Math.PI * 2)); return { y: -s * 12, rot: 0, sx: 1 + s * 0.14, sy: 1 - s * 0.1 }; } },
      bounce:   { dur: 1.2, move: false, pose: function (p, t) { var s = Math.abs(Math.sin(p * Math.PI * 3)); return { y: -s * 34, rot: 0, sx: 1 + (1 - s) * 0.1, sy: 1 - (1 - s) * 0.12 }; } },
      sleep:    { dur: 3.4, move: false, zzz: true, pose: function (p, t) { return { y: 3, rot: Math.sin(t * 1.7) * 3, scale: 0.98 }; } },
      idle:     { dur: 1.0, move: false, pose: function (p, t) { return { y: -Math.abs(Math.sin(t * 2.2)) * 2, rot: 0 }; } }
    };

    function pick() {
      var pool;
      if (isTelur) pool = ['wiggle', 'bounce', 'wiggle', 'roll', 'idle', 'hop3'];
      else if (isUlat) pool = ['crawl', 'inch', 'crawl', 'roll', 'bounce', 'hop3', 'wiggle', 'sleep', 'idle'];
      else pool = ['walk', 'walk', 'walk', 'run', 'run', 'hop', 'hop', 'hop3', 'roll', 'roll', 'flip', 'flip', 'kip', 'spin', 'dance', 'dance', 'sleep', 'idle'];
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function startAction(name, now) {
      var P = POSES[name];
      var w = half();
      var dx = 0;
      if (P.move) {
        /* pilih arah: cenderung ke tengah bila sudah dekat tepi */
        var dir = Math.random() < 0.5 ? -1 : 1;
        if (x > w * 0.55) dir = -1;
        else if (x < -w * 0.55) dir = 1;
        var dist = (name === 'run' ? 110 + Math.random() * 70 : name === 'crawl' ? 80 + Math.random() * 60 : 55 + Math.random() * 70);
        var tx = Math.max(-w, Math.min(w, x + dir * dist));
        if (Math.abs(tx - x) < 14) { tx = Math.max(-w, Math.min(w, x - dir * dist)); }
        dx = tx - x;
        if (Math.abs(dx) > 2) facing = dx > 0 ? 1 : -1;
      }
      st = { act: name, t0: now, dur: P.dur * (0.9 + Math.random() * 0.3), x0: x, dx: dx };
      if (P.zzz && zzz) {
        zzz.classList.add('on');
        var b = document.getElementById('pet-bubble');
        if (b) b.textContent = petSleepLines[Math.floor(Math.random() * petSleepLines.length)];
      } else if (zzz) zzz.classList.remove('on');
    }

    function frame(now) {
      if (!document.body.contains(mover)) { petRoamRaf = 0; return; }
      petRoamRaf = requestAnimationFrame(frame);
      if (document.hidden) { t0 = now; nextAt = now + 600; return; }
      var elapsed = (now - t0) / 1000;
      if (!st.act) {
        if (now < nextAt) return;
        startAction(pick(), now);
      }
      var P = POSES[st.act];
      var p = Math.min(1, (now - st.t0) / (st.dur * 1000));
      var t = elapsed;
      var targetX = st.x0 + st.dx * p;
      /* easing halus saat mulai & berhenti */
      if (P.move) targetX = st.x0 + st.dx * (0.35 * p + 0.65 * (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2));
      x = targetX;
      var ps = P.pose(p, t) || {};
      y = ps.y || 0;
      rot = ps.rot || 0;
      sx = ps.sx || 1;
      sy = ps.sy || 1;
      var sc = ps.scale || 1;
      mover.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg) scale(' + (facing * sx * sc).toFixed(3) + ',' + (sy * sc).toFixed(3) + ')';
      if (zzz && zzz.classList.contains('on')) zzz.style.marginLeft = (x + 34).toFixed(1) + 'px';
      if (shadow) {
        var lift = Math.min(1, -y / 90);
        shadow.style.transform = 'translate(' + x.toFixed(1) + 'px,0) scale(' + (1 - lift * 0.45).toFixed(3) + ')';
        shadow.style.opacity = (0.55 - lift * 0.3).toFixed(2);
      }
      if (p >= 1) {
        st.act = null;
        nextAt = now + (P.move ? 220 + Math.random() * 500 : 420 + Math.random() * 700);
        if (zzz) zzz.classList.remove('on');
        if (P.zzz) { var bb = document.getElementById('pet-bubble'); if (bb && window.TD_PET) bb.textContent = window.TD_PET.hint(phase); }
      }
    }
    petRoamRaf = requestAnimationFrame(frame);
  }

  /* ---------- perayaan ---------- */
  function celebrate(report) {
    var c = childById(session.childId);
    var overlay = document.createElement('div');
    overlay.className = 'celebrate';
    overlay.innerHTML = '<div class="celebrate-card"><div class="celebrate-pet jump">' + (c ? window.TD_PET.svg(c.animal, c.xp || 0) : '') + '</div>' +
      '<h2>Alhamdulillah! 🎉</h2><p>' + esc(report.title) + ' disetujui</p><p class="celebrate-pts">+' + report.points + ' poin</p>' +
      '<button class="btn btn-primary btn-block">Lanjut</button></div>';
    for (var i = 0; i < 26; i++) {
      var p = document.createElement('i');
      p.className = 'confetti';
      p.style.left = Math.random() * 100 + '%';
      p.style.background = ['#F6C445', '#2E9E6B', '#E4574C', '#3B82C4', '#F6A6C1'][i % 5];
      p.style.animationDelay = (Math.random() * 0.8) + 's';
      p.style.animationDuration = (1.4 + Math.random() * 1.2) + 's';
      overlay.appendChild(p);
    }
    document.body.appendChild(overlay);
    function close() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
    overlay.querySelector('button').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    setTimeout(close, 6000);
  }

  /* ---------- tombol back Android ---------- */
  function setupBackButton() {
    var App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!App || !App.addListener) return;
    try {
      App.addListener('backButton', function () {
        /* 0) overlay perayaan / evolusi hewan (DOM di body) */
        var ovl = document.querySelector('.evolve, .celebrate');
        if (ovl) {
          var ovb = ovl.querySelector('button');
          if (ovb) { ovb.click(); return; }
        }
        /* 1) sheet benih di Kebun (DOM di dalam game-root) */
        var sheet = document.querySelector('.seed-back');
        if (sheet) {
          var x = sheet.querySelector('[data-x]');
          if (x) x.click();
          return;
        }
        /* 2) layar game layar penuh: panel hasil dulu → HUD back → pilih stage */
        if (window.TD_GAMES && document.querySelector('.game-root')) {
          var gr = document.querySelector('.game-root #gh-result.show');
          if (gr) {
            var mb = gr.querySelector('[data-r="menu"]');
            if (mb) { mb.click(); return; }
          }
          var hud = document.querySelector('.game-hud-back');
          if (hud) { hud.click(); return; }
          var gb = document.querySelector('.game-back');
          if (gb) { gb.click(); return; }
          window.TD_GAMES.close();
          return;
        }
        if ($('#modal-root').innerHTML) { U.closeModal(); return; }
        if (session) {
          var firstTab = session.role === 'parent' ? 'reports' : 'home';
          if (view.tab !== firstTab) { view.tab = firstTab; render(); return; }
          if (App.exitApp) App.exitApp();
          return;
        }
        var active = $('.screen.active');
        if (active && active.id !== 'scr-role') { show('scr-role'); return; }
        if (App.exitApp) App.exitApp();
      });
    } catch (e) {}
  }

  window.addEventListener('td-push-open', function () {
    if (session && session.role === 'parent') { view.tab = 'reports'; render(); }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.TD_APP = { boot: boot, celebrate: celebrate, evolve: evolve };
})();
