/* Tamadien — Arena Game (inti): framework layar penuh, menu 15 game, 100 stage/game,
   koin (mata uang Toko), kebun Tanam (tanpa stage, tumbuh menurut waktu tanam).
   Game inti di file ini: Terbang (flappy) & Lempar (katapel).
   File lain mendaftar lewat window.TD_GAMES_REGISTER(def, impl):
     - games-arcade.js : Lari, Tembak
     - games-more.js   : Puzzle, Ingat, Susun, Kuis, Pancing
     - games-extra.js  : Tangkap, Tikus, Warna, Pantul, Labirin */
(function () {
  'use strict';

  var STAGES = 100;
  var GAMES = [
    { id: 'terbang', name: 'Terbang', emoji: '🕊️', desc: 'Kepakkan sayap, lewati rintangan langit', color: '#3B82C4' },
    { id: 'lempar', name: 'Lempar', emoji: '🎯', desc: 'Tarik katapel, hancurkan monster', color: '#E4574C' },
    { id: 'lari', name: 'Lari', emoji: '🏃', desc: 'Lompati batu dan burung sampai finish', color: '#2E9E6B', late: true },
    { id: 'tanam', name: 'Kebun', emoji: '🌱', desc: 'Tanam benih, tunggu waktu, panen koin', color: '#B07C1F', free: true },
    { id: 'tembak', name: 'Tembak', emoji: '🔫', desc: 'Tembak monster yang mendekat', color: '#6B4EA8', late: true },
    { id: 'puzzle', name: 'Puzzle', emoji: '🧩', desc: 'Geser keping sampai gambar tersusun', color: '#D06A2E', late: true },
    { id: 'ingat', name: 'Ingat', emoji: '🃏', desc: 'Cari pasangan kartu yang sama', color: '#2C8FA8', late: true },
    { id: 'susun', name: 'Susun', emoji: '🧱', desc: 'Susun balok, hapus baris penuh', color: '#9B5DE5', late: true },
    { id: 'kuis', name: 'Kuis', emoji: '❓', desc: 'Jawab pertanyaan seru sebelum waktu habis', color: '#C8413A', late: true },
    { id: 'pancing', name: 'Pancing', emoji: '🎣', desc: 'Tangkap ikan yang berenang lewat', color: '#2F7FA8', late: true }
  ];

  var sfx = function (n) { try { if (window.TD_SFX && window.TD_SFX.play) window.TD_SFX.play(n); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };

  /* ================= progres (localStorage per anak + cadangan Firestore) ================= */
  var progKey = 'tdg_v1_default';
  var progCache = null;
  function readProg() {
    if (progCache) return progCache;
    try { progCache = JSON.parse(localStorage.getItem(progKey) || '{}') || {}; } catch (e) { progCache = {}; }
    return progCache;
  }
  function loadProg() { return readProg(); }
  function saveProg(p) {
    progCache = p;
    try { localStorage.setItem(progKey, JSON.stringify(p)); } catch (e) {}
    if (ctxState.progHook) { try { ctxState.progHook(p); } catch (e) {} }
  }
  /* gabungkan progres dari server (anak main di HP lain / install ulang): ambil bintang tertinggi */
  function hydrateProg(server) {
    if (!server || typeof server !== 'object') return;
    var p = readProg(), changed = false;
    GAMES.forEach(function (g) {
      var o = server[g.id]; if (!o || typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) {
        var st = Number(k), n = Math.min(3, Number(o[k]) || 0);
        if (!(st >= 1 && st <= STAGES) || !n) return;
        p[g.id] = p[g.id] || {};
        if ((p[g.id][st] || 0) < n) { p[g.id][st] = n; changed = true; }
      });
    });
    if (changed) { try { localStorage.setItem(progKey, JSON.stringify(p)); } catch (e) {} }
  }
  function starsOf(gameId, stage) { var p = readProg(); return (p[gameId] && p[gameId][stage]) || 0; }
  function totalStars() {
    var p = readProg(), n = 0;
    GAMES.forEach(function (g) { var o = p[g.id] || {}; Object.keys(o).forEach(function (k) { n += o[k] || 0; }); });
    return n;
  }
  function maxStars() {
    var n = 0;
    GAMES.forEach(function (g) { if (!g.free) n += STAGES * 3; });
    return n;
  }
  function unlocked(gameId, stage) { return stage === 1 || starsOf(gameId, stage - 1) > 0; }
  function recordStars(gameId, stage, stars) {
    var p = readProg();
    p[gameId] = p[gameId] || {};
    if ((p[gameId][stage] || 0) < stars) p[gameId][stage] = stars;
    saveProg(p);
  }

  /* ================= state runtime ================= */
  var ctxState = { animalId: 'kucing', xp: 0, childId: '', root: null, rt: null, coins: 0, farm: null,
    coinHook: null, farmHook: null, progHook: null, onClose: null };

  function petSvgUrl(animalId, xp) {
    try {
      /* karakter beraset HD punya file WebP sendiri; karakter lama/fallback pakai SVG inline */
      var f = window.TD_PET.artFile && window.TD_PET.artFile(animalId, xp || 0);
      if (f) return f;
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(window.TD_PET.svg(animalId, xp || 0));
    } catch (e) { return ''; }
  }
  function loadPetImage(cb) {
    var img = new Image();
    img.onload = function () { cb(img); };
    img.onerror = function () { cb(null); };
    img.src = petSvgUrl(ctxState.animalId, ctxState.xp);
  }
  function drawPet(rt, x, y, size, rot, flip) {
    var g = rt.g;
    g.save(); g.translate(x, y);
    if (rot) g.rotate(rot);
    if (flip) g.scale(-1, 1);
    if (rt.petImg) g.drawImage(rt.petImg, -size / 2, -size / 2, size, size);
    else {
      g.fillStyle = '#F2B05E'; g.beginPath(); g.arc(0, 0, size * 0.38, 0, 7); g.fill();
      g.fillStyle = '#2B2B2B'; g.beginPath(); g.arc(-size * 0.1, -size * 0.06, size * 0.05, 0, 7); g.fill();
      g.beginPath(); g.arc(size * 0.12, -size * 0.06, size * 0.05, 0, 7); g.fill();
    }
    g.restore();
  }
  function rr(g, x, y, w, h, r) {
    if (!(h > 0) || !(w > 0)) return;
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function clear(rt, c1, c2) {
    var g = rt.g, h = rt.H, w = rt.W;
    var grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, c1); grd.addColorStop(1, c2);
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }
  function text(g, s, x, y, size, color, align) {
    g.font = '800 ' + size + 'px system-ui, sans-serif';
    g.textAlign = align || 'left'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillText(s, x + 1.5, y + 2);
    g.fillStyle = color || '#fff'; g.fillText(s, x, y);
  }
  function coinIcon(g, x, y, r) {
    g.fillStyle = '#F6C445'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = '#D99A17'; g.lineWidth = Math.max(1.5, r * 0.16); g.stroke();
    g.fillStyle = '#B77F0E'; g.font = '800 ' + Math.round(r * 1.15) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('★', x, y + 1);
  }
  function parts(rt, x, y, color, n) {
    var a = rt.st.parts = rt.st.parts || [];
    for (var i = 0; i < (n || 8); i++) {
      a.push({ x: x, y: y, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 220, life: 0.6, max: 0.6, c: color, r: 2 + Math.random() * 3 });
    }
  }
  function updParts(rt, dt) {
    var a = rt.st.parts || [];
    for (var i = a.length - 1; i >= 0; i--) {
      var p = a[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt;
      if (p.life <= 0) a.splice(i, 1);
    }
  }
  function drawParts(rt) {
    var g = rt.g, a = rt.st.parts || [];
    for (var i = 0; i < a.length; i++) {
      g.globalAlpha = Math.max(0, a[i].life / a[i].max);
      g.fillStyle = a[i].c; g.beginPath(); g.arc(a[i].x, a[i].y, a[i].r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  function heart(g, x, y, s, on) {
    g.save(); g.translate(x, y); g.scale(s / 24, s / 24);
    g.beginPath();
    g.moveTo(0, 7); g.bezierCurveTo(-14, -6, -10, -18, 0, -9); g.bezierCurveTo(10, -18, 14, -6, 0, 7);
    g.closePath();
    g.fillStyle = on ? '#E4574C' : 'rgba(0,0,0,.18)'; g.fill();
    g.restore();
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    if (sec >= 60) return Math.floor(sec / 60) + 'm ' + (sec % 60) + 's';
    return sec + 's';
  }

  /* ================= koin ================= */
  function award(rt, n) {
    n = Math.round(Number(n) || 0);
    if (!n) return ctxState.coins;
    ctxState.coins = Math.max(0, (ctxState.coins || 0) + n);
    if (ctxState.coinHook) { try { ctxState.coinHook(n); } catch (e) {} }
    if (rt) rt.hud.rightRefresh();
    return ctxState.coins;
  }
  function stageCoins(stage, stars) {
    return 5 + stars * 5 + Math.floor(stage / 5);
  }

  /* ================= kerangka layar ================= */
  function killRt() {
    if (ctxState.rt) {
      try { cancelAnimationFrame(ctxState.rt.raf); } catch (e) {}
      if (ctxState.rt.onResize) window.removeEventListener('resize', ctxState.rt.onResize);
      ctxState.rt.ended = true;
      ctxState.rt = null;
    }
  }
  function closeGame() {
    killRt();
    if (ctxState.root && ctxState.root.parentNode) ctxState.root.parentNode.removeChild(ctxState.root);
    ctxState.root = null;
    document.body.classList.remove('game-on');
  }
  function mountRoot(inner) {
    closeGame();
    var root = document.createElement('div');
    root.className = 'game-root';
    root.innerHTML = inner;
    document.body.appendChild(root);
    document.body.classList.add('game-on');
    ctxState.root = root;
    return root;
  }
  function shell(title, sub, backFn) {
    var root = mountRoot('<div class="game-top">' +
      '<button class="game-back" type="button" aria-label="Kembali">←</button>' +
      '<div class="game-title"><b>' + esc(title) + '</b><small>' + esc(sub || '') + '</small></div>' +
      '<span class="game-coin" id="g-coin"></span>' +
      '<span class="game-pet" id="g-pet"></span>' +
      '</div><div class="game-body" id="g-body"></div>');
    try {
      root.querySelector('#g-pet').innerHTML = window.TD_PET.svg(ctxState.animalId, ctxState.xp || 0);
      root.querySelector('#g-coin').innerHTML = '💰 ' + (ctxState.coins || 0);
    } catch (e) {}
    var body = root.querySelector('#g-body');
    root.querySelector('.game-back').addEventListener('click', function () {
      sfx('tap');
      if (backFn) backFn();
      else closeGame();
    });
    return body;
  }
  function starRow(n) {
    var s = '';
    for (var i = 1; i <= 3; i++) s += '<span class="' + (i <= n ? 'on' : 'off') + '">★</span>';
    return s;
  }

  /* ================= menu & pilih stage ================= */
  function openMenu() {
    var body = shell('Arena Game', 'Main bareng ' + window.TD_PET.animal(ctxState.animalId).name);
    body.innerHTML = '<div class="game-menu">' +
      '<div class="game-stars-total">💰 ' + (ctxState.coins || 0) + ' koin · ⭐ ' + totalStars() + ' / ' + maxStars() + ' bintang</div>' +
      GAMES.map(function (g) {
        var p = loadProg()[g.id] || {};
        var done = Object.keys(p).filter(function (k) { return p[k] > 0; }).length;
        return '<button class="game-card" type="button" data-game="' + g.id + '" style="--gc:' + g.color + '">' +
          '<span class="game-card-ico">' + g.emoji + '</span>' +
          '<span class="game-card-txt"><b>' + esc(g.name) + '</b><small>' + esc(g.desc) + '</small>' +
          '<em>' + (g.free ? 'Kebun bebas · tanpa stage' : done + '/' + STAGES + ' stage selesai') + '</em></span>' +
          '<span class="game-card-go">▶</span></button>';
      }).join('') + '</div>';
    body.querySelectorAll('[data-game]').forEach(function (b) {
      b.addEventListener('click', function () {
        sfx('pop');
        var gid = b.dataset.game;
        var def = null;
        GAMES.forEach(function (x) { if (x.id === gid) def = x; });
        if (def && def.free) startFarm();
        else openStages(gid);
      });
    });
  }

  function openStages(gameId) {
    var game = null;
    GAMES.forEach(function (g) { if (g.id === gameId) game = g; });
    if (!game) return;
    if (game.free) { startFarm(); return; }
    var body = shell(game.emoji + ' ' + game.name, game.desc, openMenu);

    /* cari stage tertinggi yang sudah terbuka untuk menentukan halaman */
    var furthest = 1;
    for (var i = 1; i <= STAGES; i++) if (unlocked(gameId, i)) furthest = i;
    var page = Math.floor((furthest - 1) / 10);

    function render() {
      var cells = '';
      for (var s = page * 10 + 1; s <= page * 10 + 10 && s <= STAGES; s++) {
        var st = starsOf(gameId, s), lock = !unlocked(gameId, s);
        cells += '<button class="stage-cell' + (lock ? ' locked' : '') + (st ? ' done' : '') + '" type="button" data-stage="' + s + '"' + (lock ? ' disabled' : '') + '>' +
          (lock ? '<span class="stage-ico">🔒</span>' : '<span class="stage-num">' + s + '</span>') +
          '<span class="stage-stars">' + (lock ? '' : starRow(st)) + '</span></button>';
      }
      var pages = '';
      for (var p = 0; p < STAGES / 10; p++) {
        var total = 0;
        for (var k = p * 10 + 1; k <= p * 10 + 10; k++) total += starsOf(gameId, k);
        pages += '<button class="chip' + (p === page ? ' active' : '') + '" type="button" data-page="' + p + '">' + (p * 10 + 1) + '–' + (p * 10 + 10) + (total ? ' ⭐' + total : '') + '</button>';
      }
      body.innerHTML = '<div class="stage-wrap"><div class="stage-head">Pilih Stage · ' + STAGES + ' stage</div>' +
        '<div class="chips stage-pages">' + pages + '</div>' +
        '<div class="stage-grid">' + cells + '</div>' +
        '<p class="stage-note">Selesaikan stage untuk membuka stage berikutnya. Tiap stage makin panjang & makin sulit, dan memberi koin 💰 untuk Toko.</p></div>';
      body.querySelectorAll('[data-stage]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.disabled) return;
          sfx('tap');
          startStage(gameId, Number(b.dataset.stage));
        });
      });
      body.querySelectorAll('[data-page]').forEach(function (b) {
        b.addEventListener('click', function () { page = Number(b.dataset.page); sfx('tap'); render(); });
      });
    }
    render();
  }

  /* ================= runtime bermain ================= */
  function createPlayRoot() {
    var root = mountRoot(
      '<canvas class="game-canvas"></canvas>' +
      '<div class="game-hud">' +
        '<button class="game-hud-back" type="button" aria-label="Keluar">←</button>' +
        '<div class="game-hud-mid"><b id="gh-title"></b><small id="gh-sub"></small></div>' +
        '<div class="game-hud-right" id="gh-right"></div>' +
      '</div>' +
      '<div class="game-tip" id="gh-tip"></div>' +
      '<div class="game-result" id="gh-result"></div>');
    var canvas = root.querySelector('.game-canvas');
    var rt = {
      canvas: canvas, g: canvas.getContext('2d'),
      W: 360, H: 640, dpr: 1, t: 0, last: 0, raf: 0, ended: false, paused: false,
      petImg: null, st: {}, passive: false,
      inp: { x: 0, y: 0, down: false, pressed: false, released: false, px: 0, py: 0, dx: 0, dy: 0, moved: false },
      hud: {
        title: function (t) { root.querySelector('#gh-title').textContent = t; },
        sub: function (t) { root.querySelector('#gh-sub').textContent = t; },
        right: function (html) { root.querySelector('#gh-right').innerHTML = html; },
        rightRefresh: function () {},
        tip: function (t) {
          var el = root.querySelector('#gh-tip');
          el.textContent = t || ''; el.style.opacity = t ? 1 : 0;
          if (rt._tipT) clearTimeout(rt._tipT);
          if (t) rt._tipT = setTimeout(function () { el.style.opacity = 0; }, 4500);
        }
      },
      root: root
    };
    function fit() {
      if (rt.locked) return;   /* ukuran kanvas dikunci selama satu stage berjalan (layout game dihitung di init) */
      var r = canvas.getBoundingClientRect();
      if (!r.width) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      rt.W = 360;
      rt.H = Math.round(360 * r.height / r.width);
      rt.dpr = dpr;
      canvas.width = Math.round(rt.W * dpr);
      canvas.height = Math.round(rt.H * dpr);
      rt.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit();
    function ptr(e) {
      var r = canvas.getBoundingClientRect();
      rt.inp.x = (e.clientX - r.left) * rt.W / r.width;
      rt.inp.y = (e.clientY - r.top) * rt.H / r.height;
    }
    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault(); ptr(e);
      rt.inp.down = true; rt.inp.pressed = true; rt.inp.px = rt.inp.x; rt.inp.py = rt.inp.y; rt.inp.moved = false;
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!rt.inp.down) return;
      ptr(e);
      rt.inp.dx = rt.inp.x - rt.inp.px; rt.inp.dy = rt.inp.y - rt.inp.py; rt.inp.moved = true;
    });
    function up(e) {
      if (!rt.inp.down) return;
      ptr(e);
      rt.inp.down = false; rt.inp.released = true;
    }
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    window.addEventListener('resize', fit);
    rt.onResize = fit;
    root.querySelector('.game-hud-back').addEventListener('click', function () {
      sfx('tap');
      var gid = rt.gameId, def = null;
      GAMES.forEach(function (g) { if (g.id === gid) def = g; });
      killRt();
      if (!gid || (def && def.free)) openMenu();
      else openStages(gid);
    });
    return rt;
  }

  function startStage(gameId, stage) {
    var game = null;
    GAMES.forEach(function (g) { if (g.id === gameId) game = g; });
    if (!game || !game.init) return;
    var rt = createPlayRoot();
    ctxState.rt = rt;
    rt.game = game; rt.gameId = gameId; rt.stage = stage;
    loadPetImage(function (img) {
      rt.petImg = img;
      /* gambar versi dewasa (lebih kaya) untuk puzzle */
      var pic = new Image();
      pic.onload = function () { rt.picImg = pic; };
      pic.src = petSvgUrl(ctxState.animalId, (window.TD_PET.THRESH || {}).dewasa || 99999);
      rt.hud.title(game.emoji + ' ' + game.name + ' · Stage ' + stage);
      rt.last = 0;
      try { game.init(rt); } catch (e) { console.error('game init error', gameId, e); }
      rt.locked = true;
      rt.raf = requestAnimationFrame(loop);
    });
    function loop(ts) {
      if (rt.ended) return;
      rt.raf = requestAnimationFrame(loop);
      if (!rt.last) rt.last = ts;
      var dt = Math.min(0.045, (ts - rt.last) / 1000) || 0.016;
      rt.last = ts;
      if (!rt.paused) {
        rt.t += dt;
        try { game.update(rt, dt); } catch (e) { console.error('game error', gameId, e); }
      }
      rt.inp.pressed = false; rt.inp.released = false;
    }
    rt.finish = function (win, stars, msg, extraCoins) {
      if (rt.ended) return;
      rt.ended = true; rt.paused = true;
      cancelAnimationFrame(rt.raf);
      sfx(win ? 'levelup' : 'reject');
      stars = Math.max(1, Math.min(3, stars || 1));
      var gain = 0;
      if (win) {
        var prevBest = starsOf(gameId, stage);
        recordStars(gameId, stage, stars);
        /* koin penuh hanya saat rekor bintang stage ini naik; ulang stage yang sudah tamat = 1 koin
           (mencegah stage 1 diulang terus sebagai sumber koin tanpa batas) */
        gain = stars > prevBest
          ? stageCoins(stage, stars) + Math.max(0, Math.round(Number(extraCoins) || 0))
          : 1;
        award(rt, gain);
      }
      var nextOk = win && stage < STAGES;
      var res = rt.root.querySelector('#gh-result');
      res.innerHTML = '<div class="gr-card">' +
        '<div class="gr-emoji">' + (win ? '🎉' : '😅') + '</div>' +
        '<h3>' + (win ? 'Stage ' + stage + ' Selesai!' : 'Belum Berhasil') + '</h3>' +
        '<p>' + esc(msg || (win ? 'Hebat, teruskan ke stage berikutnya!' : 'Coba lagi, kamu pasti bisa!')) + '</p>' +
        (win ? '<div class="gr-stars">' + starRow(stars) + '</div>' +
               '<div class="gr-coins">+💰 ' + gain + ' koin · total ' + (ctxState.coins || 0) + '</div>' : '') +
        '<div class="gr-actions">' +
          (nextOk ? '<button class="btn btn-primary" data-r="next">Stage ' + (stage + 1) + ' ▶</button>' : '') +
          '<button class="btn ' + (nextOk ? 'btn-ghost' : 'btn-primary') + '" data-r="retry">🔄 Ulang</button>' +
          '<button class="btn btn-ghost" data-r="menu">Pilih Game</button>' +
        '</div></div>';
      res.classList.add('show');
      res.querySelectorAll('[data-r]').forEach(function (b) {
        b.addEventListener('click', function () {
          sfx('tap');
          var act = b.dataset.r;
          if (act === 'retry') startStage(gameId, stage);
          else if (act === 'next') startStage(gameId, stage + 1);
          else openMenu();
        });
      });
    };
  }

  /* ============================================================
     GAME: TERBANG (flappy) — 100 stage
     ============================================================ */
  var terbang = {
    init: function (rt) {
      var s = rt.stage;
      rt.st = {
        y: rt.H * 0.42, vy: 0, rot: 0, pipes: [], passed: 0, coins: 0, started: false,
        need: 8 + Math.floor(s / 3),
        speed: 104 + s * 0.9,
        /* celah minimal 132 + langkah gap antar pipa dibatasi (lihat update): tiap lompatan sayap naik ~64px,
           jadi celah lebih sempit dari ~130 membuat stage tinggi nyaris mustahil */
        gap: Math.max(132, 178 - s * 0.45),
        parts: []
      };
      rt.hud.sub('Lewati ' + rt.st.need + ' rintangan');
      rt.hud.tip('Ketuk layar untuk terbang');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      if (inp.pressed) { st.vy = -258; st.started = true; sfx('tap'); }
      if (!st.started) {
        st.y = H * 0.42 + Math.sin(rt.t * 3) * 8;
        st.rot = 0;
      } else {
        st.vy += 520 * dt; st.y += st.vy * dt;
        st.rot = Math.max(-0.5, Math.min(1.1, st.vy / 520));
        if (st.y < 18) { st.y = 18; st.vy = 0; }
      }
      var groundY = H - 62, petX = 96, R = 15;

      var last = st.pipes.length ? st.pipes[st.pipes.length - 1] : null;
      if (st.started && (!last || last.x < W - 186)) {
        var gyMin = 56, gyMax = Math.max(gyMin + 10, groundY - st.gap - 26);
        var gy;
        if (last && typeof st.lastGy === 'number') {
          /* celah berikutnya tidak boleh melompat terlalu jauh — kalau tidak, stage tinggi jadi mustahil dilewati */
          var step = Math.max(26, Math.min(52, st.speed * 0.2));
          gy = Math.max(gyMin, Math.min(gyMax, st.lastGy + (Math.random() * 2 - 1) * step));
        } else {
          /* pipa pertama selalu di dekat posisi awal burung (bisa dijangkau), baru sisanya acak terbatas */
          var startMid = H * 0.42 - st.gap / 2;
          gy = Math.max(gyMin, Math.min(gyMax, startMid + (Math.random() * 2 - 1) * 40));
        }
        st.lastGy = gy;
        st.pipes.push({ x: last ? last.x + 186 : W + 70, gy: gy, gap: st.gap, done: false, coin: Math.random() < 0.65, got: false });
      }
      for (var i = st.pipes.length - 1; i >= 0; i--) {
        var p = st.pipes[i];
        if (st.started) p.x -= st.speed * dt;
        if (p.x < -70) { st.pipes.splice(i, 1); continue; }
        if (p.x + 54 < petX - R && !p.done) { p.done = true; st.passed++; sfx('check'); }
        if (p.coin && !p.got && p.x < petX + 16 && p.x > petX - 70) {
          if (Math.abs(st.y - (p.gy + p.gap / 2)) < 46) { p.got = true; st.coins++; sfx('coin'); }
        }
        if (st.started) {
          var hitX = petX + R > p.x && petX - R < p.x + 54;
          if (hitX && (st.y - R < p.gy || st.y + R > p.gy + p.gap)) {
            sfx('reject'); parts(rt, petX, st.y, '#F2B05E', 12);
            rt.finish(false, 0, 'Aduh, menabrak! Lolos ' + st.passed + ' rintangan.');
            return;
          }
        }
      }
      if (st.started && st.y + R > groundY) {
        sfx('reject'); rt.finish(false, 0, 'Mendarat terlalu keras. Lolos ' + st.passed + ' rintangan.');
        return;
      }
      if (st.passed >= st.need) {
        var bonus = Math.ceil(st.need / 3);
        var stars = st.coins >= bonus ? 3 : (st.coins >= 1 ? 2 : 1);
        rt.finish(true, stars, 'Kamu lolos ' + st.need + ' rintangan dan mengumpulkan ' + st.coins + ' koin 💰', st.coins);
        return;
      }

      clear(rt, '#8FD3F5', '#EAF8FF');
      for (var c = 0; c < 4; c++) {
        var cx = ((rt.t * (12 + c * 5) + c * 110) % (W + 120)) - 60;
        var cy = 50 + c * 58;
        g.fillStyle = 'rgba(255,255,255,.85)';
        g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.arc(cx + 22, cy + 4, 15, 0, 7); g.arc(cx - 20, cy + 6, 13, 0, 7); g.fill();
      }
      st.pipes.forEach(function (p) {
        var w2 = 54;
        var grd = g.createLinearGradient(p.x, 0, p.x + w2, 0);
        grd.addColorStop(0, '#5DBB6A'); grd.addColorStop(.45, '#8FE39A'); grd.addColorStop(1, '#3E8F4B');
        g.fillStyle = grd;
        rr(g, p.x, -10, w2, p.gy + 10, 8); g.fill();
        rr(g, p.x, p.gy + p.gap, w2, groundY - (p.gy + p.gap) + 10, 8); g.fill();
        g.fillStyle = '#2F7A3B';
        rr(g, p.x - 5, p.gy - 20, w2 + 10, 22, 8); g.fill();
        rr(g, p.x - 5, p.gy + p.gap - 2, w2 + 10, 22, 8); g.fill();
        if (p.coin && !p.got) {
          coinIcon(g, p.x + 27, p.gy + p.gap / 2, 11);
        }
      });
      g.fillStyle = '#7CC576'; g.fillRect(0, groundY, W, H - groundY);
      g.fillStyle = '#63AE5E'; g.fillRect(0, groundY, W, 8);
      for (var k = 0; k < 8; k++) {
        var gx = ((k * 60 - (rt.t * st.speed * 0.6) % 60) + W) % (W + 60);
        g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(gx, groundY + 26 + (k % 3) * 10, 5, 0, 7); g.fill();
      }
      drawPet(rt, petX, st.y, 56, st.rot);
      updParts(rt, dt); drawParts(rt);
      rt.hud.right('<span class="gh-badge">🎯 ' + st.passed + '/' + st.need + '</span><span class="gh-badge">💰 ' + st.coins + '</span>');
    }
  };

  /* ============================================================
     GAME: LEMPAR (katapel) — 100 stage
     ============================================================ */
  var lempar = {
    init: function (rt) {
      var W = rt.W, H = rt.H, s = rt.stage;
      var groundY = H - 84;
      var monsters = [], blocks = [];
      var n = Math.min(12, 2 + Math.floor(s / 7));
      var shots = 5 + Math.floor(s / 12);
      for (var i = 0; i < n; i++) {
        var col = i % 3;
        var tier = Math.floor(i / 3);
        var baseX = 196 + col * 54;
        var baseY = groundY - 40 - tier * 84;
        blocks.push({ x: baseX - 16, y: baseY, w: 36, h: 20, hp: 2, alive: true, c: '#C98A4B' });
        blocks.push({ x: baseX + 20, y: baseY, w: 36, h: 20, hp: 2, alive: true, c: '#C98A4B' });
        blocks.push({ x: baseX + 2, y: baseY - 26, w: 36, h: 26, hp: 1, alive: true, c: '#D9A25E' });
        monsters.push({ x: baseX + 20, y: baseY - 17, r: 16, vx: 0, vy: 0, alive: true, hp: 1, wob: Math.random() * 6 });
      }
      rt.st = {
        groundY: groundY, monsters: monsters, blocks: blocks, shots: shots, shots0: shots,
        proj: null, aim: null, anchorX: 58, anchorY: groundY - 108, parts: [], settledAt: 0
      };
      rt.hud.sub('Hancurkan ' + monsters.length + ' monster · ' + shots + ' tembakan');
      rt.hud.tip('Tarik dari mana saja lalu lepas untuk menembak');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      var GY = st.groundY;

      if (inp.pressed && !st.proj && st.shots > 0) st.aim = { x: inp.x, y: inp.y };
      if (st.aim && inp.down && inp.moved) { st.aim.x = inp.x; st.aim.y = inp.y; }
      if (st.aim && inp.released) {
        var dx = st.anchorX - st.aim.x, dy = st.anchorY - st.aim.y;
        var len = Math.hypot(dx, dy);
        if (len > 12) {
          var k = Math.min(1, 96 / len);
          st.proj = { x: st.anchorX, y: st.anchorY, vx: dx * k * 7.2, vy: dy * k * 7.2, r: 12, rot: 0, spin: 8, alive: true };
          st.shots--; sfx('send');
        }
        st.aim = null;
      }

      if (st.proj && st.proj.alive) {
        var p = st.proj;
        p.vy += 760 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
        for (var i = 0; i < st.blocks.length; i++) {
          var b = st.blocks[i];
          if (!b.alive) continue;
          var cx = Math.max(b.x, Math.min(p.x, b.x + b.w));
          var cy = Math.max(b.y, Math.min(p.y, b.y + b.h));
          if (Math.hypot(p.x - cx, p.y - cy) < p.r) {
            b.hp -= 1.4;
            parts(rt, cx, cy, b.c, 8);
            if (b.hp <= 0) { b.alive = false; sfx('check'); }
            p.alive = false; sfx('pop');
            st.blocks.forEach(function (bb) {
              if (bb.alive && Math.hypot(bb.x + bb.w / 2 - p.x, bb.y + bb.h / 2 - p.y) < 46) {
                bb.hp -= 1; if (bb.hp <= 0) bb.alive = false;
              }
            });
            st.monsters.forEach(function (m) {
              if (!m.alive) return;
              var d = Math.hypot(m.x - p.x, m.y - p.y);
              if (d < 84) { if (d > 0.001) { m.vx += (m.x - p.x) / d * 260; } m.vy -= 180; }
            });
          }
        }
        if (p.alive) {
          for (var j = 0; j < st.monsters.length; j++) {
            var m = st.monsters[j];
            if (!m.alive) continue;
            if (Math.hypot(m.x - p.x, m.y - p.y) < m.r + p.r) {
              m.alive = false; parts(rt, m.x, m.y, '#7BC96F', 14); sfx('approve');
              p.alive = false; break;
            }
          }
        }
        if (p.x > W + 60 || p.x < -80 || p.y > H + 80) p.alive = false;
        if (p.alive && p.y > GY - p.r + 4) {
          p.y = GY - p.r + 4; p.vy *= -0.35; p.vx *= 0.7;
          if (Math.abs(p.vy) < 60) p.alive = false;
        }
      } else if (st.proj && !st.proj.alive) {
        st.proj = null; st.settledAt = rt.t;
      }

      st.monsters.forEach(function (m) {
        if (!m.alive) return;
        m.wob += dt * 4;
        var onBlock = null;
        st.blocks.forEach(function (b) {
          if (!b.alive) return;
          if (m.x + m.r * 0.7 > b.x && m.x - m.r * 0.7 < b.x + b.w && Math.abs((m.y + m.r) - b.y) < 8) onBlock = b;
        });
        var floorY = onBlock ? onBlock.y - m.r : GY - m.r;
        m.vy += 760 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 0.98;
        if (m.y >= floorY) {
          if (m.vy > 460) { m.alive = false; parts(rt, m.x, m.y, '#7BC96F', 12); sfx('approve'); return; }
          m.y = floorY; m.vy = 0;
        }
        if (m.y > H + 60 || m.x < -40 || m.x > W + 40) { m.alive = false; parts(rt, m.x, Math.min(m.y, H - 20), '#7BC96F', 8); sfx('approve'); }
      });
      updParts(rt, dt);

      var aliveMon = st.monsters.filter(function (m) { return m.alive; }).length;
      if (aliveMon === 0) {
        var stars = st.shots >= Math.ceil(st.shots0 * 0.4) ? 3 : (st.shots >= 1 ? 2 : 1);
        rt.finish(true, stars, 'Semua monster kalah dengan sisa ' + st.shots + ' tembakan!');
        return;
      }
      if (st.shots <= 0 && !st.proj && rt.t - st.settledAt > 1.4) {
        rt.finish(false, 0, 'Tembakan habis. Masih ada ' + aliveMon + ' monster.');
        return;
      }

      clear(rt, '#FDE8C8', '#FFF9EC');
      g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.arc(70, 70, 34, 0, 7); g.arc(104, 62, 26, 0, 7); g.fill();
      g.fillStyle = '#CFE8B8'; g.beginPath(); g.moveTo(0, GY); g.quadraticCurveTo(120, GY - 110, 280, GY); g.closePath(); g.fill();
      g.fillStyle = '#8CC97A'; g.fillRect(0, GY, W, H - GY);
      g.fillStyle = '#6FB05F'; g.fillRect(0, GY, W, 10);
      st.blocks.forEach(function (b) {
        if (!b.alive) return;
        g.fillStyle = b.c; rr(g, b.x, b.y, b.w, b.h, 5); g.fill();
        g.strokeStyle = 'rgba(90,55,20,.45)'; g.lineWidth = 2; g.stroke();
        g.fillStyle = 'rgba(255,255,255,.25)'; rr(g, b.x + 4, b.y + 3, b.w - 8, 5, 3); g.fill();
      });
      st.monsters.forEach(function (m) {
        if (!m.alive) return;
        var bob = Math.sin(m.wob) * 2;
        g.save(); g.translate(m.x, m.y + bob);
        g.fillStyle = '#7BC96F'; g.beginPath(); g.arc(0, 0, m.r, 0, 7); g.fill();
        g.strokeStyle = '#4E8F45'; g.lineWidth = 2.4; g.stroke();
        g.fillStyle = '#4E8F45';
        g.beginPath(); g.moveTo(-m.r * 0.55, -m.r * 0.7); g.lineTo(-m.r * 0.75, -m.r * 1.35); g.lineTo(-m.r * 0.2, -m.r * 0.95); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(m.r * 0.55, -m.r * 0.7); g.lineTo(m.r * 0.75, -m.r * 1.35); g.lineTo(m.r * 0.2, -m.r * 0.95); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(-6, -3, 5, 0, 7); g.arc(6, -3, 5, 0, 7); g.fill();
        g.fillStyle = '#2B2B2B'; g.beginPath(); g.arc(-5, -3, 2.4, 0, 7); g.arc(7, -3, 2.4, 0, 7); g.fill();
        g.strokeStyle = '#2F5E28'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, 7); g.quadraticCurveTo(0, 12, 6, 7); g.stroke();
        g.restore();
      });
      g.strokeStyle = '#7A4E24'; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(st.anchorX, GY); g.lineTo(st.anchorX, st.anchorY + 12); g.stroke();
      g.lineWidth = 7;
      g.beginPath(); g.moveTo(st.anchorX, st.anchorY + 14); g.lineTo(st.anchorX - 16, st.anchorY - 10); g.stroke();
      g.beginPath(); g.moveTo(st.anchorX, st.anchorY + 14); g.lineTo(st.anchorX + 16, st.anchorY - 10); g.stroke();
      if (st.proj && st.proj.alive) {
        drawPet(rt, st.proj.x, st.proj.y, 44, st.proj.rot);
      } else if (st.aim) {
        var adx = st.aim.x - st.anchorX, ady = st.aim.y - st.anchorY;
        var alen = Math.hypot(adx, ady), maxL = 96;
        var ak = alen > maxL ? maxL / alen : 1;
        var px = st.anchorX + adx * ak, py = st.anchorY + ady * ak;
        g.strokeStyle = '#5B3B1E'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(st.anchorX - 16, st.anchorY - 10); g.lineTo(px, py); g.lineTo(st.anchorX + 16, st.anchorY - 10); g.stroke();
        drawPet(rt, px, py, 44, 0);
        var vx = (st.anchorX - px) * 7.2, vy = (st.anchorY - py) * 7.2;
        g.fillStyle = 'rgba(255,255,255,.75)';
        for (var d2 = 1; d2 <= 8; d2++) {
          var t2 = d2 * 0.09;
          g.beginPath(); g.arc(st.anchorX + vx * t2, st.anchorY + vy * t2 + 380 * t2 * t2, 3, 0, 7); g.fill();
        }
      } else if (st.shots > 0 && st.proj == null) {
        drawPet(rt, st.anchorX, st.anchorY, 44, 0);
      }
      drawParts(rt);
      rt.hud.right('<span class="gh-badge">👾 ' + aliveMon + '</span><span class="gh-badge">🎯 ' + st.shots + '</span>');
    }
  };

  /* ============================================================
     KEBUN (tanam) — tanpa stage: pilih benih, tumbuh menurut waktu tanam
     ============================================================ */
  var SEEDS = [
    { id: 'bayam', name: 'Bayam', emoji: '🥬', sec: 30, cost: 0, reward: 4 },
    { id: 'kacang', name: 'Kacang', emoji: '🫘', sec: 45, cost: 5, reward: 9 },
    { id: 'wortel', name: 'Wortel', emoji: '🥕', sec: 60, cost: 10, reward: 20 },
    { id: 'tomat', name: 'Tomat', emoji: '🍅', sec: 90, cost: 15, reward: 32 },
    { id: 'jagung', name: 'Jagung', emoji: '🌽', sec: 120, cost: 20, reward: 45 },
    { id: 'terong', name: 'Terong', emoji: '🍆', sec: 150, cost: 25, reward: 58 },
    { id: 'cabe', name: 'Cabai', emoji: '🌶️', sec: 180, cost: 30, reward: 72 },
    { id: 'labu', name: 'Labu', emoji: '🎃', sec: 240, cost: 40, reward: 100 },
    { id: 'melon', name: 'Melon', emoji: '🍈', sec: 300, cost: 55, reward: 140 },
    { id: 'semangka', name: 'Semangka', emoji: '🍉', sec: 360, cost: 70, reward: 185 },
    { id: 'nanas', name: 'Nanas', emoji: '🍍', sec: 420, cost: 90, reward: 240 },
    { id: 'pohon', name: 'Pohon Buah', emoji: '🌳', sec: 600, cost: 120, reward: 340 }
  ];
  function seedById(id) { for (var i = 0; i < SEEDS.length; i++) if (SEEDS[i].id === id) return SEEDS[i]; return SEEDS[0]; }
  var PLOTS = 6;

  function startFarm() {
    var rt = createPlayRoot();
    ctxState.rt = rt;
    rt.gameId = 'tanam';
    rt.farmLoop = true;
    /* pakai objek farm yang SAMA dengan ctxState.farm — kalau tidak, membuka ulang Kebun
       membaca farm lama (null) dan penanaman berikutnya menimpa petak yang sudah tersimpan */
    if (!ctxState.farm || typeof ctxState.farm !== 'object') ctxState.farm = {};
    var farm = ctxState.farm;
    if (!Array.isArray(farm.plots)) farm.plots = [];
    farm.plots.length = Math.min(farm.plots.length, PLOTS);
    while (farm.plots.length < PLOTS) farm.plots.push(null);
    rt.farm = farm;
    rt.hud.title('🌱 Kebun · Tanam & Panen');
    rt.hud.sub('Tumbuh sesuai waktu tanam · panen dapat koin');
    rt.hud.tip('Ketuk petak kosong untuk memilih benih');
    rt.hud.right('<span class="gh-badge" id="farm-coin">💰 ' + (ctxState.coins || 0) + '</span>');
    rt.hud.rightRefresh = function () {
      var el = rt.root.querySelector('#farm-coin');
      if (el) el.textContent = '💰 ' + (ctxState.coins || 0);
      rt.hud.sub('Tumbuh sesuai waktu tanam · panen dapat koin');
    };
    rt.hud.rightRefresh();
    loadPetImage(function (img) { rt.petImg = img; });
    rt.plantModal = null;
    rt.last = 0;
    rt.raf = requestAnimationFrame(loop);

    function saveFarm() { ctxState.farm = farm; if (ctxState.farmHook) { try { ctxState.farmHook(farm); } catch (e) {} } }

    function plotRects() {
      var W = rt.W, H = rt.H;
      var top = 150, bottom = H - 110;
      var cols = 2, rows = 3;
      var cw = (W - 44) / cols, ch = (bottom - top) / rows;
      var out = [];
      for (var i = 0; i < PLOTS; i++) {
        var c = i % cols, r = Math.floor(i / cols);
        out.push({ x: 22 + c * cw + 7, y: top + r * ch + 7, w: cw - 14, h: ch - 14 });
      }
      return out;
    }
    function openSeeds(idx) {
      sfx('pop');
      var el = document.createElement('div');
      el.className = 'seed-back';
      el.innerHTML = '<div class="seed-sheet"><div class="seed-head"><b>Pilih benih</b><button type="button" class="iconbtn" data-x="1">✕</button></div>' +
        '<div class="seed-coins">💰 ' + (ctxState.coins || 0) + ' koin</div>' +
        '<div class="seed-list">' + SEEDS.map(function (s) {
          var can = (ctxState.coins || 0) >= s.cost;
          return '<button type="button" class="seed-item' + (can ? '' : ' poor') + '" data-seed="' + s.id + '">' +
            '<span class="seed-emoji">' + s.emoji + '</span>' +
            '<span class="seed-txt"><b>' + esc(s.name) + '</b><small>tumbuh ' + fmtTime(s.sec) + ' · panen +💰' + s.reward + '</small></span>' +
            '<span class="seed-cost">' + (s.cost ? '💰' + s.cost : 'gratis') + '</span></button>';
        }).join('') + '</div></div>';
      rt.root.appendChild(el);
      rt.plantModal = el;
      function close() { if (el.parentNode) el.parentNode.removeChild(el); rt.plantModal = null; }
      el.addEventListener('click', function (e) { if (e.target === el) close(); });
      el.querySelector('[data-x]').addEventListener('click', close);
      el.querySelectorAll('[data-seed]').forEach(function (b) {
        b.addEventListener('click', function () {
          var s = seedById(b.dataset.seed);
          if ((ctxState.coins || 0) < s.cost) { sfx('reject'); return; }
          if (s.cost) award(rt, -s.cost);
          farm.plots[idx] = { seed: s.id, at: Date.now() };
          saveFarm();
          sfx('check');
          close();
        });
      });
    }
    rt.farmTap = function (px, py) {
      if (rt.plantModal) return;
      var rects = plotRects();
      for (var i = 0; i < PLOTS; i++) {
        var rc = rects[i];
        if (px >= rc.x && px <= rc.x + rc.w && py >= rc.y && py <= rc.y + rc.h) {
          var pl = farm.plots[i];
          if (!pl) openSeeds(i);
          else {
            var sd2 = seedById(pl.seed);
            var prog = (Date.now() - pl.at) / (sd2.sec * 1000);
            if (prog >= 1) {
              farm.plots[i] = null;
              award(rt, sd2.reward);
              saveFarm();
              sfx('coin');
              parts(rt, rc.x + rc.w / 2, rc.y + rc.h / 2, '#F6C445', 14);
            } else { sfx('tap'); parts(rt, rc.x + rc.w / 2, rc.y + rc.h / 2, '#5BB8E8', 3); }
          }
          break;
        }
      }
    };
    function loop(ts) {
      if (rt.ended) return;
      rt.raf = requestAnimationFrame(loop);
      if (!rt.last) rt.last = ts;
      var dt = Math.min(0.045, (ts - rt.last) / 1000) || 0.016;
      rt.last = ts;
      rt.t += dt;
      var g = rt.g, W = rt.W, H = rt.H, inp = rt.inp;
      var rects = plotRects();
      var now = Date.now();
      if (inp.pressed) rt.farmTap(inp.x, inp.y);
      updParts(rt, dt);

      /* gambar */
      clear(rt, '#9ED9F5', '#F4FBE7');
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(64, 62, 26, 0, 7); g.arc(92, 56, 20, 0, 7); g.fill();
      g.fillStyle = '#D9B77C';
      for (var f = 0; f < 14; f++) { rr(g, 6 + f * 27, 106, 14, 34, 4); g.fill(); }
      g.fillStyle = '#C79E5E'; g.fillRect(0, 114, W, 7); g.fillRect(0, 130, W, 7);
      g.fillStyle = '#8ACB78'; g.fillRect(0, 140, W, H - 140);
      var ready = 0;
      for (var k = 0; k < PLOTS; k++) {
        var r2 = rects[k], pl2 = farm.plots[k];
        g.fillStyle = pl2 ? '#8B5E3C' : '#A9764B';
        rr(g, r2.x, r2.y, r2.w, r2.h, 16); g.fill();
        g.fillStyle = 'rgba(0,0,0,.15)'; rr(g, r2.x + 8, r2.y + 8, r2.w - 16, r2.h - 16, 12); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2;
        g.beginPath(); g.ellipse(r2.x + r2.w / 2, r2.y + r2.h - 14, r2.w * 0.3, 7, 0, 0, 7); g.stroke();
        var cx = r2.x + r2.w / 2, cy = r2.y + r2.h / 2 - 4;
        if (!pl2) {
          g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '600 13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('+ tanam', cx, cy);
        } else {
          var sd = seedById(pl2.seed);
          var pr = Math.max(0, Math.min(1, (now - pl2.at) / (sd.sec * 1000)));
          if (pr >= 1) {
            ready++;
            var bob = Math.sin(rt.t * 4 + k) * 3;
            g.font = '44px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText(sd.emoji, cx, cy + bob);
            g.fillStyle = '#F6C445'; g.beginPath(); g.arc(r2.x + r2.w - 18, r2.y + 18, 9, 0, 7); g.fill();
            g.fillStyle = '#8A5A00'; g.font = '800 11px system-ui'; g.fillText('★', r2.x + r2.w - 18, r2.y + 19);
            g.fillStyle = '#2E7D4F'; g.font = '800 12px system-ui'; g.fillText('PANEN', cx, r2.y + r2.h - 16);
          } else {
            var growEmoji = pr < 0.34 ? '🌱' : (pr < 0.7 ? '🌿' : sd.emoji);
            g.globalAlpha = pr < 0.7 ? 1 : 0.85;
            g.font = Math.round(20 + pr * 20) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText(growEmoji, cx, cy - 4);
            g.globalAlpha = 1;
            g.fillStyle = 'rgba(0,0,0,.25)'; rr(g, r2.x + 14, r2.y + r2.h - 26, r2.w - 28, 8, 4); g.fill();
            g.fillStyle = '#7BE39B'; rr(g, r2.x + 14, r2.y + r2.h - 26, (r2.w - 28) * pr, 8, 4); g.fill();
            g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '700 11px system-ui';
            g.fillText(fmtTime((sd.sec * 1000 - (now - pl2.at)) / 1000), cx, r2.y + 18);
          }
        }
      }
      drawPet(rt, W - 42, 82, 44, 0);
      drawParts(rt);
      /* input sekali pakai — wajib di-reset tiap frame, kalau tidak ketukan terakhir
         memicu farmTap 60×/detik (sheet benih tak bisa ditutup, panen otomatis) */
      inp.pressed = false; inp.released = false;
      /* panel bawah */
      g.fillStyle = 'rgba(255,255,255,.92)'; rr(g, 14, H - 92, W - 28, 70, 18); g.fill();
      text(g, ready ? '🧺 ' + ready + ' siap panen!' : '🌱 Ketuk petak untuk tanam', 28, H - 66, 13, ready ? '#B07C1F' : '#2E5A3E', 'left');
      text(g, '💰 ' + (ctxState.coins || 0), W - 28, H - 66, 14, '#B07C1F', 'right');
      text(g, 'Tumbuh mengikuti waktu nyata · boleh ditinggal dulu', W / 2, H - 44, 9.5, '#6C837C', 'center');
    }
  }

  /* ================= registrasi game (dari file lain) ================= */
  window.TD_GAMES_REGISTER = function (def, impl) {
    var found = null;
    GAMES.forEach(function (g) { if (g.id === def.id) found = g; });
    if (found) {
      if (!found.emoji) found.emoji = def.emoji;
      if (!found.desc) found.desc = def.desc;
    } else GAMES.push(def);
    var target = found || def;
    Object.keys(impl).forEach(function (k) { target[k] = impl[k]; });
  };

  /* daftarkan game inti yang ada di file ini */
  window.TD_GAMES_REGISTER({ id: 'terbang' }, terbang);
  window.TD_GAMES_REGISTER({ id: 'lempar' }, lempar);

  /* ================= API publik ================= */
  window.TD_GAMES = {
    GAMES: GAMES,
    STAGES: STAGES,
    SEEDS: SEEDS,
    open: function (opts) {
      opts = opts || {};
      ctxState.animalId = opts.animalId || 'kucing';
      ctxState.xp = opts.xp || 0;
      ctxState.childId = opts.childId || '';
      ctxState.coins = Number(opts.coins) || 0;
      ctxState.farm = opts.farm || null;
      ctxState.coinHook = opts.coinHook || null;
      ctxState.farmHook = opts.farmHook || null;
      ctxState.progHook = opts.progHook || null;
      progKey = 'tdg_v1_' + (ctxState.childId || 'default');
      progCache = null;
      if (opts.progress) hydrateProg(opts.progress);
      if (opts.screen === 'farm') startFarm(); else openMenu();
    },
    setCoins: function (n) { ctxState.coins = Number(n) || 0; },
    close: closeGame,
    isOpen: function () { return !!ctxState.root; },
    /* childId + (opsional) progres dari dokumen anak di Firestore → gabung bintang tertinggi */
    useChild: function (childId, serverProg) {
      progKey = 'tdg_v1_' + (childId || 'default');
      progCache = null;
      if (serverProg) hydrateProg(serverProg);
    },
    starsOf: starsOf,
    totalStars: totalStars,
    maxStars: maxStars,
    openStages: openStages,
    startStage: startStage,
    startFarm: startFarm,
    _state: function () { return ctxState; },
    _util: { drawPet: drawPet, rr: rr, text: text, clear: clear, coinIcon: coinIcon, heart: heart, parts: parts, updParts: updParts, drawParts: drawParts, fmtTime: fmtTime, sfx: sfx, esc: esc, coinIcon2: coinIcon }
  };
})();
