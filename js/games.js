/* Tamadien — Menu Game: 5 mini-game lengkap (stage banyak) memakai hewan peliharaan anak.
   Semua game digambar dengan Canvas 2D, input sentuh, HUD, bintang & progres per anak (localStorage).
   Game: terbang (flappy), lempar (slingshot), lari (endless runner), tanam (farming), tembak (fps). */
(function () {
  'use strict';

  var STAGES = 10;
  var GAMES = [
    { id: 'terbang', name: 'Terbang', emoji: '🕊️', desc: 'Kepakkan sayap, lewati rintangan langit', color: '#3B82C4', bg: ['#8FD3F5', '#E8F8FF'] },
    { id: 'lempar', name: 'Lempar', emoji: '🎯', desc: 'Tarik katapel, hancurkan monster', color: '#E4574C', bg: ['#FDE8C8', '#FFF7E8'] },
    { id: 'lari', name: 'Lari', emoji: '🏃', desc: 'Lompati batu dan burung sampai garis akhir', color: '#2E9E6B', bg: ['#CDEFD9', '#F2FBF5'] },
    { id: 'tanam', name: 'Tanam', emoji: '🌱', desc: 'Tanam, siram, panen tanamanmu', color: '#B07C1F', bg: ['#F6E7B8', '#FFF9E8'] },
    { id: 'tembak', name: 'Tembak', emoji: '🔫', desc: 'Tembak monster yang mendekat', color: '#6B4EA8', bg: ['#3A2B57', '#1B1630'] }
  ];

  var sfx = function (n) { try { if (window.TD_SFX && window.TD_SFX.play) window.TD_SFX.play(n); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };

  /* ================= progres (localStorage per anak) ================= */
  var progKey = 'tdg_v1_default';
  function loadProg() {
    try { return JSON.parse(localStorage.getItem(progKey) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveProg(p) { try { localStorage.setItem(progKey, JSON.stringify(p)); } catch (e) {} }
  function starsOf(gameId, stage) { var p = loadProg(); return (p[gameId] && p[gameId][stage]) || 0; }
  function totalStars() {
    var p = loadProg(), n = 0;
    GAMES.forEach(function (g) { var o = p[g.id] || {}; Object.keys(o).forEach(function (k) { n += o[k] || 0; }); });
    return n;
  }
  function unlocked(gameId, stage) { return stage === 1 || starsOf(gameId, stage - 1) > 0; }
  function recordStars(gameId, stage, stars) {
    var p = loadProg();
    p[gameId] = p[gameId] || {};
    if ((p[gameId][stage] || 0) < stars) p[gameId][stage] = stars;
    saveProg(p);
  }

  /* ================= state runtime ================= */
  var ctxState = { animalId: 'kucing', xp: 0, childId: '', root: null, rt: null, petUrl: '' };

  function petSvgUrl(animalId, xp) {
    try {
      var s = window.TD_PET.svg(animalId, xp || 0);
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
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
    g.save();
    g.translate(x, y);
    if (rot) g.rotate(rot);
    if (flip) g.scale(-1, 1);
    if (rt.petImg) {
      g.drawImage(rt.petImg, -size / 2, -size / 2, size, size);
    } else {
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
  function heart(g, x, y, s, on) {
    g.save(); g.translate(x, y); g.scale(s / 24, s / 24);
    g.beginPath();
    g.moveTo(0, 7); g.bezierCurveTo(-14, -6, -10, -18, 0, -9); g.bezierCurveTo(10, -18, 14, -6, 0, 7);
    g.closePath();
    g.fillStyle = on ? '#E4574C' : 'rgba(0,0,0,.18)'; g.fill();
    g.restore();
  }

  /* ================= layar overlay ================= */
  function closeGame() {
    if (ctxState.rt) { cancelAnimationFrame(ctxState.rt.raf); ctxState.rt = null; }
    if (ctxState.root && ctxState.root.parentNode) ctxState.root.parentNode.removeChild(ctxState.root);
    ctxState.root = null;
    document.body.classList.remove('game-on');
  }

  function shell(title, sub) {
    closeGame();
    var root = document.createElement('div');
    root.className = 'game-root';
    root.innerHTML = '<div class="game-top">' +
      '<button class="game-back" type="button" aria-label="Kembali">←</button>' +
      '<div class="game-title"><b>' + esc(title) + '</b><small>' + esc(sub || '') + '</small></div>' +
      '<span class="game-pet" id="g-pet"></span>' +
      '</div><div class="game-body" id="g-body"></div>';
    document.body.appendChild(root);
    document.body.classList.add('game-on');
    ctxState.root = root;
    try {
      var pet = document.getElementById('g-pet');
      pet.innerHTML = window.TD_PET.svg(ctxState.animalId, ctxState.xp || 0);
    } catch (e) {}
    root.querySelector('.game-back').addEventListener('click', function () {
      sfx('tap');
      if (ctxState.rt) { cancelAnimationFrame(ctxState.rt.raf); ctxState.rt = null; } else closeGame();
    });
    return root.querySelector('#g-body');
  }

  function openMenu() {
    var body = shell('Arena Game', 'Main bersama ' + window.TD_PET.animal(ctxState.animalId).name);
    body.innerHTML = '<div class="game-menu">' +
      '<div class="game-stars-total">⭐ ' + totalStars() + ' / ' + (GAMES.length * STAGES * 3) + ' bintang</div>' +
      GAMES.map(function (g) {
        var p = loadProg()[g.id] || {};
        var done = Object.keys(p).filter(function (k) { return p[k] > 0; }).length;
        return '<button class="game-card" type="button" data-game="' + g.id + '" style="--gc:' + g.color + '">' +
          '<span class="game-card-ico">' + g.emoji + '</span>' +
          '<span class="game-card-txt"><b>' + esc(g.name) + '</b><small>' + esc(g.desc) + '</small>' +
          '<em>' + done + '/' + STAGES + ' stage selesai</em></span>' +
          '<span class="game-card-go">▶</span></button>';
      }).join('') + '</div>';
    body.querySelectorAll('[data-game]').forEach(function (b) {
      b.addEventListener('click', function () { sfx('pop'); openStages(b.dataset.game); });
    });
  }

  function openStages(gameId) {
    var game = null;
    GAMES.forEach(function (g) { if (g.id === gameId) game = g; });
    if (!game) return;
    var body = shell(game.emoji + ' ' + game.name, game.desc);
    var cells = '';
    for (var i = 1; i <= STAGES; i++) {
      var st = starsOf(gameId, i), lock = !unlocked(gameId, i);
      cells += '<button class="stage-cell' + (lock ? ' locked' : '') + (st ? ' done' : '') + '" type="button" data-stage="' + i + '"' + (lock ? ' disabled' : '') + '>' +
        (lock ? '<span class="stage-ico">🔒</span>' : '<span class="stage-num">' + i + '</span>') +
        '<span class="stage-stars">' + (lock ? '' : starRow(st)) + '</span></button>';
    }
    body.innerHTML = '<div class="stage-wrap"><div class="stage-head">Pilih Stage</div><div class="stage-grid">' + cells + '</div>' +
      '<p class="stage-note">Selesaikan stage untuk membuka stage berikutnya. Kumpulkan 3 bintang di setiap stage!</p></div>';
    body.querySelectorAll('[data-stage]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.disabled) return;
        sfx('tap');
        startStage(gameId, Number(b.dataset.stage));
      });
    });
  }
  function starRow(n) {
    var s = '';
    for (var i = 1; i <= 3; i++) s += '<span class="' + (i <= n ? 'on' : 'off') + '">★</span>';
    return s;
  }

  /* ================= runtime game ================= */
  function startStage(gameId, stage) {
    var game = null;
    GAMES.forEach(function (g) { if (g.id === gameId) game = g; });
    if (!game) return;
    if (ctxState.root) { cancelAnimationFrame((ctxState.rt || {}).raf); if (ctxState.root.parentNode) ctxState.root.parentNode.removeChild(ctxState.root); ctxState.rt = null; }

    var root = document.createElement('div');
    root.className = 'game-root game-play';
    root.innerHTML =
      '<canvas class="game-canvas"></canvas>' +
      '<div class="game-hud">' +
        '<button class="game-hud-back" type="button" aria-label="Keluar">←</button>' +
        '<div class="game-hud-mid"><b id="gh-title"></b><small id="gh-sub"></small></div>' +
        '<div class="game-hud-right" id="gh-right"></div>' +
      '</div>' +
      '<div class="game-tip" id="gh-tip"></div>' +
      '<div class="game-result" id="gh-result"></div>';
    document.body.appendChild(root);
    document.body.classList.add('game-on');
    ctxState.root = root;

    var canvas = root.querySelector('.game-canvas');
    var rt = {
      game: game, gameId: gameId, stage: stage, canvas: canvas, g: canvas.getContext('2d'),
      W: 360, H: 640, dpr: 1, t: 0, last: 0, raf: 0, ended: false, paused: false,
      petImg: null, st: {},
      inp: { x: 0, y: 0, down: false, pressed: false, released: false, px: 0, py: 0, dx: 0, dy: 0, moved: false },
      hud: {
        title: function (t) { root.querySelector('#gh-title').textContent = t; },
        sub: function (t) { root.querySelector('#gh-sub').textContent = t; },
        right: function (html) { root.querySelector('#gh-right').innerHTML = html; },
        tip: function (t) { var el = root.querySelector('#gh-tip'); el.textContent = t || ''; el.style.opacity = t ? 1 : 0; }
      }
    };
    ctxState.rt = rt;

    function fit() {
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
      e.preventDefault();
      ptr(e);
      rt.inp.down = true; rt.inp.pressed = true; rt.inp.px = rt.inp.x; rt.inp.py = rt.inp.y;
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!rt.inp.down) return;
      ptr(e);
      rt.inp.dx = rt.inp.x - rt.inp.px; rt.inp.dy = rt.inp.y - rt.inp.py;
      rt.inp.moved = true;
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
      cancelAnimationFrame(rt.raf); rt.ended = true;
      window.removeEventListener('resize', fit);
      root.parentNode.removeChild(root);
      ctxState.rt = null;
      openStages(gameId);
    });

    loadPetImage(function (img) {
      rt.petImg = img;
      rt.hud.title(game.emoji + ' ' + game.name + ' · Stage ' + stage);
      rt.paused = false;
      rt.last = 0;
      game.init(rt);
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

    rt.finish = function (win, stars, msg) {
      if (rt.ended) return;
      rt.ended = true;
      rt.paused = true;
      cancelAnimationFrame(rt.raf);
      sfx(win ? 'levelup' : 'reject');
      if (win) recordStars(gameId, stage, Math.max(1, Math.min(3, stars || 1)));
      var nextOk = win && stage < STAGES;
      var res = root.querySelector('#gh-result');
      res.innerHTML = '<div class="gr-card">' +
        '<div class="gr-emoji">' + (win ? '🎉' : '😅') + '</div>' +
        '<h3>' + (win ? 'Stage ' + stage + ' Selesai!' : 'Belum Berhasil') + '</h3>' +
        '<p>' + esc(msg || (win ? 'Hebat, teruskan ke stage berikutnya!' : 'Coba lagi, kamu pasti bisa!')) + '</p>' +
        (win ? '<div class="gr-stars">' + starRow(Math.max(1, Math.min(3, stars || 1))) + '</div>' : '') +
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
          else { closeGame(); openWindowAgain(); }
        });
      });
    };
  }
  function openWindowAgain() {
    // kembali ke menu game (tab Game di aplikasi)
    if (window.TD_GAMES_ONCLOSE) window.TD_GAMES_ONCLOSE();
    else openMenu();
  }

  /* helper umum */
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

  /* ============================================================
     GAME 1 — TERBANG (flappy)
     ============================================================ */
  var terbang = {
    init: function (rt) {
      rt.st = { y: rt.H * 0.42, vy: 0, rot: 0, pipes: [], passed: 0, coins: 0, started: false,
        need: 5 + Math.round(rt.stage * 0.8), speed: 100 + rt.stage * 6, gap: Math.max(126, 172 - rt.stage * 4), parts: [] };
      rt.hud.sub('Lewati ' + rt.st.need + ' rintangan');
      rt.hud.tip('Ketuk layar untuk terbang');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st;
      var inp = rt.inp;
      if (inp.pressed) { st.vy = -258; st.started = true; st.tapAt = rt.t; sfx('tap'); }
      if (!st.started) {
        st.y = H * 0.42 + Math.sin(rt.t * 3) * 8;
        st.rot = 0;
      } else {
        st.vy += 520 * dt; st.y += st.vy * dt;
        st.rot = Math.max(-0.5, Math.min(1.1, st.vy / 520));
        if (st.y < 18) { st.y = 18; st.vy = 0; }
      }
      var groundY = H - 62;
      var petX = 96, R = 15;

      /* spawn pipa */
      var last = st.pipes.length ? st.pipes[st.pipes.length - 1] : null;
      if (st.started && (!last || last.x < W - 188)) {
        var gyMin = 58, gyMax = Math.max(gyMin + 10, groundY - st.gap - 26);
        var gy = gyMin + Math.random() * (gyMax - gyMin);
        st.pipes.push({ x: last ? last.x + 188 : W + 70, gy: gy, gap: st.gap, done: false, coin: Math.random() < 0.65, got: false });
      }
      /* gerak & tabrakan */
      for (var i = st.pipes.length - 1; i >= 0; i--) {
        var p = st.pipes[i];
        if (st.started) p.x -= st.speed * dt;
        if (p.x < -70) { st.pipes.splice(i, 1); continue; }
        if (p.x + 54 < petX - R && !p.done) {
          p.done = true; st.passed++; sfx('check');
        }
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
        var stars = st.coins >= 5 ? 3 : (st.coins >= 2 ? 2 : 1);
        delete st.parts;
        rt.finish(true, stars, 'Kamu lolos ' + st.need + ' rintangan dan mengumpulkan ' + st.coins + ' bintang ⭐');
        return;
      }

      /* gambar */
      clear(rt, '#8FD3F5', '#EAF8FF');
      /* awan */
      for (var c = 0; c < 4; c++) {
        var cx = ((rt.t * (12 + c * 5) + c * 110) % (W + 120)) - 60;
        var cy = 50 + c * 58;
        g.fillStyle = 'rgba(255,255,255,.85)';
        g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.arc(cx + 22, cy + 4, 15, 0, 7); g.arc(cx - 20, cy + 6, 13, 0, 7); g.fill();
      }
      /* pipa */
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
          var ccx = p.x + 27, ccy = p.gy + p.gap / 2;
          g.fillStyle = '#F6C445'; g.beginPath(); g.arc(ccx, ccy, 11, 0, 7); g.fill();
          g.fillStyle = '#D99A17'; g.font = '800 14px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', ccx, ccy + 1);
        }
      });
      /* tanah */
      g.fillStyle = '#7CC576'; g.fillRect(0, groundY, W, H - groundY);
      g.fillStyle = '#63AE5E'; g.fillRect(0, groundY, W, 8);
      for (var k = 0; k < 8; k++) {
        var gx = ((k * 60 - (rt.t * st.speed * 0.6) % 60) + W) % (W + 60);
        g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(gx, groundY + 26 + (k % 3) * 10, 5, 0, 7); g.fill();
      }
      /* hewan */
      drawPet(rt, petX, st.y, 56, st.rot);
      /* partikel */
      updParts(rt, dt); drawParts(rt);
      /* HUD */
      rt.hud.right('<span class="gh-badge">🎯 ' + st.passed + '/' + st.need + '</span><span class="gh-badge">⭐ ' + st.coins + '</span>');
    }
  };

  /* ============================================================
     GAME 2 — LEMPAR (slingshot / angry birds)
     ============================================================ */
  var lempar = {
    init: function (rt) {
      var W = rt.W, H = rt.H, s = rt.stage;
      var groundY = H - 84;
      var monsters = [], blocks = [];
      var n = Math.min(8, 1 + Math.round(s * 0.6));
      var shots = 4 + (s >= 3 ? 1 : 0) + (s >= 6 ? 1 : 0) + (s >= 9 ? 1 : 0);
      for (var i = 0; i < n; i++) {
        var col = i % 3;
        var tier = Math.floor(i / 3);
        var baseX = 205 + col * 52;
        var baseY = groundY - 40 - tier * 92;
        blocks.push({ x: baseX - 16, y: baseY, w: 36, h: 20, hp: 2, alive: true, c: '#C98A4B' });
        blocks.push({ x: baseX + 20, y: baseY, w: 36, h: 20, hp: 2, alive: true, c: '#C98A4B' });
        blocks.push({ x: baseX + 2, y: baseY - 26, w: 36, h: 26, hp: 1, alive: true, c: '#D9A25E' });
        monsters.push({ x: baseX + 20, y: baseY - 17, r: 16, vx: 0, vy: 0, alive: true, hp: 1, wob: Math.random() * 6 });
      }
      rt.st = {
        groundY: groundY, monsters: monsters, blocks: blocks, shots: shots, shots0: shots,
        proj: null, aim: null, anchorX: 58, anchorY: groundY - 108, waitT: 0, parts: [],
        totalMon: monsters.length
      };
      rt.hud.sub('Hancurkan semua monster · ' + monsters.length + ' target');
      rt.hud.tip('Tarik dari katapel lalu lepas untuk menembak');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      var GY = st.groundY;
      st.waitT += dt;

      /* interaksi katapel: tekan di mana saja dekat/mid, tarik, lepas */
      if (inp.pressed && !st.proj && st.shots > 0) {
        st.aim = { x: inp.x, y: inp.y };
      }
      if (st.aim && inp.down && inp.moved) {
        st.aim.x = inp.x; st.aim.y = inp.y;
      }
      if (st.aim && inp.released) {
        var dx = st.anchorX - st.aim.x, dy = st.anchorY - st.aim.y;
        var len = Math.hypot(dx, dy);
        if (len > 12) {
          var maxLen = 96;
          var k = Math.min(1, maxLen / len);
          var vx = dx * k * 7.2, vy = dy * k * 7.2;
          st.proj = { x: st.anchorX, y: st.anchorY, vx: vx, vy: vy, r: 12, rot: 0, spin: 8, alive: true };
          st.shots--;
          sfx('send');
          st.aim = null;
        } else st.aim = null;
      }

      /* fisika proyektil */
      if (st.proj && st.proj.alive) {
        var p = st.proj;
        p.vy += 760 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
        /* blok */
        for (var i = 0; i < st.blocks.length; i++) {
          var b = st.blocks[i];
          if (!b.alive) continue;
          var cx = Math.max(b.x, Math.min(p.x, b.x + b.w));
          var cy = Math.max(b.y, Math.min(p.y, b.y + b.h));
          if (Math.hypot(p.x - cx, p.y - cy) < p.r) {
            b.hp -= 1.4;
            parts(rt, cx, cy, b.c, 8);
            if (b.hp <= 0) { b.alive = false; sfx('check'); }
            p.alive = false;
            sfx('pop');
            /* ledakan kecil: blok sekitar ikut pecah, monster terlempar */
            st.blocks.forEach(function (bb) {
              if (bb.alive && Math.hypot(bb.x + bb.w / 2 - p.x, bb.y + bb.h / 2 - p.y) < 46) {
                bb.hp -= 1; if (bb.hp <= 0) bb.alive = false;
              }
            });
            st.monsters.forEach(function (m) {
              if (!m.alive) return;
              var d = Math.hypot(m.x - p.x, m.y - p.y);
              if (d < 84) {
                m.vx += (m.x - p.x) / d * 260; m.vy -= 180;
              }
            });
          }
        }
        /* monster */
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
        if (p.alive) {
          /* tanah */
          if (p.y > GY - p.r + 4) { p.y = GY - p.r + 4; p.vy *= -0.35; p.vx *= 0.7; if (Math.abs(p.vy) < 60) p.alive = false; }
        }
      } else if (st.proj && !st.proj.alive) {
        st.proj.alive = false; st.proj = null;
      }

      /* monster: gravitasi + duduk di blok/tanah */
      st.monsters.forEach(function (m) {
        if (!m.alive) return;
        m.wob += dt * 4;
        var onBlock = null;
        st.blocks.forEach(function (b) {
          if (!b.alive) return;
          if (m.x + m.r * 0.7 > b.x && m.x - m.r * 0.7 < b.x + b.w && Math.abs((m.y + m.r) - b.y) < 8) onBlock = b;
        });
        var floorY = onBlock ? onBlock.y - m.r : GY - m.r;
        m.vy += 760 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
        m.vx *= 0.98;
        if (m.y >= floorY) {
          if (m.vy > 460) { m.alive = false; parts(rt, m.x, m.y, '#7BC96F', 12); sfx('approve'); return; }
          m.y = floorY; m.vy = 0;
        }
        if (m.y > H + 60 || m.x < -40 || m.x > W + 40) { m.alive = false; parts(rt, m.x, Math.min(m.y, H - 20), '#7BC96F', 8); sfx('approve'); }
      });
      updParts(rt, dt);

      var aliveMon = st.monsters.filter(function (m) { return m.alive; }).length;
      if (aliveMon === 0) {
        var stars = st.shots >= 2 ? 3 : (st.shots === 1 ? 2 : 1);
        rt.finish(true, stars, 'Semua monster kalah dengan sisa ' + st.shots + ' tembakan!');
        return;
      }
      if (st.shots <= 0 && !st.proj && st.proj !== undefined && st.waitT > 1.2 && !st.aim) {
        rt.finish(false, 0, 'Tembakan habis. Masih ada ' + aliveMon + ' monster.');
        return;
      }
      if (st.shots <= 0 && !st.proj && st.aim == null && st.projSettled == null) { st.projSettled = rt.t; }
      if (st.projSettled && rt.t - st.projSettled > 1.4 && aliveMon > 0 && st.shots <= 0) {
        rt.finish(false, 0, 'Tembakan habis. Masih ada ' + aliveMon + ' monster.');
        return;
      }

      /* gambar */
      clear(rt, '#FDE8C8', '#FFF9EC');
      g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.arc(70, 70, 34, 0, 7); g.arc(104, 62, 26, 0, 7); g.fill();
      /* bukit */
      g.fillStyle = '#CFE8B8'; g.beginPath(); g.moveTo(0, GY); g.quadraticCurveTo(120, GY - 110, 280, GY); g.closePath(); g.fill();
      /* tanah */
      g.fillStyle = '#8CC97A'; g.fillRect(0, GY, W, H - GY);
      g.fillStyle = '#6FB05F'; g.fillRect(0, GY, W, 10);
      /* blok */
      st.blocks.forEach(function (b) {
        if (!b.alive) return;
        g.fillStyle = b.c; rr(g, b.x, b.y, b.w, b.h, 5); g.fill();
        g.strokeStyle = 'rgba(90,55,20,.45)'; g.lineWidth = 2; g.stroke();
        g.fillStyle = 'rgba(255,255,255,.25)'; rr(g, b.x + 4, b.y + 3, b.w - 8, 5, 3); g.fill();
      });
      /* monster */
      st.monsters.forEach(function (m) {
        if (!m.alive) return;
        var bob = Math.sin(m.wob) * 2;
        g.save(); g.translate(m.x, m.y + bob);
        g.fillStyle = '#7BC96F'; g.beginPath(); g.arc(0, 0, m.r, 0, 7); g.fill();
        g.strokeStyle = '#4E8F45'; g.lineWidth = 2.4; g.stroke();
        /* tanduk */
        g.fillStyle = '#4E8F45';
        g.beginPath(); g.moveTo(-m.r * 0.55, -m.r * 0.7); g.lineTo(-m.r * 0.75, -m.r * 1.35); g.lineTo(-m.r * 0.2, -m.r * 0.95); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(m.r * 0.55, -m.r * 0.7); g.lineTo(m.r * 0.75, -m.r * 1.35); g.lineTo(m.r * 0.2, -m.r * 0.95); g.closePath(); g.fill();
        /* mata */
        g.fillStyle = '#fff'; g.beginPath(); g.arc(-6, -3, 5, 0, 7); g.arc(6, -3, 5, 0, 7); g.fill();
        g.fillStyle = '#2B2B2B'; g.beginPath(); g.arc(-5, -3, 2.4, 0, 7); g.arc(7, -3, 2.4, 0, 7); g.fill();
        /* mulut */
        g.strokeStyle = '#2F5E28'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, 7); g.quadraticCurveTo(0, 12, 6, 7); g.stroke();
        g.restore();
      });
      /* katapel */
      g.strokeStyle = '#7A4E24'; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(st.anchorX, GY); g.lineTo(st.anchorX, st.anchorY + 12); g.stroke();
      g.lineWidth = 7;
      g.beginPath(); g.moveTo(st.anchorX, st.anchorY + 14); g.lineTo(st.anchorX - 16, st.anchorY - 10); g.stroke();
      g.beginPath(); g.moveTo(st.anchorX, st.anchorY + 14); g.lineTo(st.anchorX + 16, st.anchorY - 10); g.stroke();
      /* proyektil / tarikan */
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
        /* garis bantu arah */
        var vx = (st.anchorX - px) * 7.2, vy = (st.anchorY - py) * 7.2;
        g.fillStyle = 'rgba(255,255,255,.75)';
        for (var d2 = 1; d2 <= 8; d2++) {
          var t2 = d2 * 0.09;
          var qx = st.anchorX + vx * t2, qy = st.anchorY + vy * t2 + 380 * t2 * t2;
          g.beginPath(); g.arc(qx, qy, 3, 0, 7); g.fill();
        }
      } else if (st.shots > 0 && st.proj == null) {
        drawPet(rt, st.anchorX, st.anchorY, 44, 0);
      }
      drawParts(rt);
      rt.hud.right('<span class="gh-badge">👾 ' + aliveMon + '</span><span class="gh-badge">🎯 ' + st.shots + '</span>');
    }
  };

  /* ============================================================
     GAME 3 — LARI (endless runner)
     ============================================================ */
  var lari = {
    init: function (rt) {
      var H = rt.H, s = rt.stage;
      rt.st = { y: 0, vy: 0, dist: 0, goal: 260 + s * 45, speed: 150 + s * 8, obs: [], coins: [], hearts: 3,
        inv: 0, nextDist: 260, nextCoin: 140, jumps: 0, maxJumps: s >= 3 ? 2 : 1, parts: [], groundY: H - 96, run: 0 };
      rt.hud.sub('Lari ' + rt.st.goal + ' m · jangan menabrak');
      rt.hud.tip('Ketuk layar untuk melompat' + (s >= 3 ? ' (bisa 2x)' : ''));
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      var GY = st.groundY;
      st.run += dt;

      if (inp.pressed && st.jumps < st.maxJumps) {
        st.vy = -385; st.jumps++; sfx('tap');
      }
      st.vy += 1020 * dt; st.y += st.vy * dt;
      if (st.y >= 0) { st.y = 0; st.vy = 0; st.jumps = 0; }
      if (st.inv > 0) st.inv -= dt;

      var move = st.speed * dt;
      st.dist += move / 10;

      /* spawn rintangan berdasarkan jarak tempuh */
      st.nextDist -= move;
      if (st.nextDist <= 0) {
        var fly = Math.random() < 0.35 && rt.stage >= 2;
        var wide = Math.random() < 0.25;
        st.obs.push({ x: W + 40, kind: fly ? 'bird' : 'rock', w: fly ? 42 : (wide ? 42 : 30), h: fly ? 26 : (wide ? 30 : 34),
          y: fly ? GY - 112 : GY - (wide ? 30 : 34), t: 0 });
        st.nextDist = 240 + Math.random() * 150 - Math.min(40, rt.stage * 4);
        if (st.nextDist < 175) st.nextDist = 175;
      }
      st.nextCoin -= move;
      if (st.nextCoin <= 0) {
        st.coins.push({ x: W + 30, y: GY - (Math.random() < 0.5 ? 46 : 104), got: false });
        st.nextCoin = 170 + Math.random() * 140;
      }

      var petX = 84, pw = 34, ph = 46;
      var py = GY - ph + st.y;   /* atas kotak hewan */
      var hitB = false;

      for (var i = st.obs.length - 1; i >= 0; i--) {
        var o = st.obs[i];
        o.x -= move; o.t += dt;
        if (o.x < -70) { st.obs.splice(i, 1); continue; }
        /* kotak */
        if (st.inv <= 0 && petX + pw / 2 > o.x && petX - pw / 2 < o.x + o.w && py + ph > o.y && py < o.y + o.h) {
          st.hearts--; st.inv = 1.2; st.vy = -220; sfx('reject');
          parts(rt, petX, py + 10, '#E4574C', 10);
          hitB = true;
          if (st.hearts <= 0) { rt.finish(false, 0, 'Kamu terjatuh. Sudah lari ' + Math.floor(st.dist) + ' m.'); return; }
        }
      }
      for (var j = st.coins.length - 1; j >= 0; j--) {
        var c = st.coins[j];
        c.x -= move;
        if (c.x < -30) { st.coins.splice(j, 1); continue; }
        if (!c.got && Math.abs(c.x - petX) < 26 && Math.abs(c.y - (py + ph / 2)) < 34) { c.got = true; sfx('coin'); parts(rt, c.x, c.y, '#F6C445', 6); }
      }
      updParts(rt, dt);

      if (st.dist >= st.goal) {
        rt.finish(true, st.hearts, 'Finish! Kamu berlari ' + st.goal + ' m dengan ' + st.hearts + ' hati tersisa.');
        return;
      }

      /* gambar */
      clear(rt, '#BFE8FF', '#EFFBF3');
      g.fillStyle = 'rgba(255,255,255,.8)';
      for (var cl = 0; cl < 3; cl++) {
        var cx2 = ((cl * 160 - st.dist * 2.2) % (W + 120) + W + 120) % (W + 120) - 60;
        var cy2 = 60 + cl * 46;
        g.beginPath(); g.arc(cx2, cy2, 20, 0, 7); g.arc(cx2 + 20, cy2 + 4, 14, 0, 7); g.arc(cx2 - 18, cy2 + 5, 12, 0, 7); g.fill();
      }
      /* bukit parallax */
      g.fillStyle = '#A9DDA8';
      for (var hk = 0; hk < 3; hk++) {
        var hx = ((hk * 220 - st.dist * 5) % (W + 260) + W + 260) % (W + 260) - 120;
        g.beginPath(); g.arc(hx, GY, 110, Math.PI, 0); g.fill();
      }
      /* tanah */
      g.fillStyle = '#8ACB78'; g.fillRect(0, GY, W, H - GY);
      g.fillStyle = '#6DB05E'; g.fillRect(0, GY, W, 12);
      g.fillStyle = 'rgba(255,255,255,.28)';
      for (var st2 = 0; st2 < 9; st2++) {
        var sx2 = ((st2 * 52 - (st.dist * 10)) % 52 + 52) % 52 + ((st2 * 2) % 4) * 4;
        g.fillRect(sx2 - 26, GY + 26 + (st2 % 3) * 16, 20, 4);
      }
      /* rintangan */
      st.obs.forEach(function (o) {
        if (o.kind === 'rock') {
          g.fillStyle = '#8C8F96'; g.strokeStyle = '#5F636B'; g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(o.x, o.y + o.h); g.lineTo(o.x + 6, o.y + 6); g.lineTo(o.x + o.w * 0.55, o.y); g.lineTo(o.x + o.w - 4, o.y + 10); g.lineTo(o.x + o.w, o.y + o.h); g.closePath(); g.fill(); g.stroke();
        } else {
          var wy = o.y + Math.sin(o.t * 9) * 5;
          g.fillStyle = '#5B4B8A';
          g.beginPath(); g.ellipse(o.x + 21, wy + 14, 18, 11, 0, 0, 7); g.fill();
          g.beginPath(); g.moveTo(o.x + 6, wy + 8); g.lineTo(o.x - 8, wy + 1); g.lineTo(o.x + 6, wy + 20); g.closePath(); g.fill();
          g.fillStyle = '#FFD35C';
          g.beginPath(); g.moveTo(o.x + 30, wy + 8); g.lineTo(o.x + 42, wy + 14); g.lineTo(o.x + 30, wy + 18); g.closePath(); g.fill();
          g.fillStyle = '#fff'; g.beginPath(); g.arc(o.x + 14, wy + 10, 4, 0, 7); g.fill();
          g.fillStyle = '#222'; g.beginPath(); g.arc(o.x + 13, wy + 10, 2, 0, 7); g.fill();
        }
      });
      /* koin */
      st.coins.forEach(function (c) {
        if (c.got) return;
        var r2 = 10 + Math.sin(rt.t * 6 + c.x * 0.1) * 1.5;
        g.fillStyle = '#F6C445'; g.beginPath(); g.arc(c.x, c.y, r2, 0, 7); g.fill();
        g.fillStyle = '#D99A17'; g.font = '800 13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', c.x, c.y + 1);
      });
      /* hewan */
      if (st.inv <= 0 || Math.floor(rt.t * 12) % 2 === 0) {
        drawPet(rt, petX, py + ph / 2, 58, 0);
      }
      drawParts(rt);
      /* progress bar */
      var prog = Math.min(1, st.dist / st.goal);
      g.fillStyle = 'rgba(255,255,255,.55)'; rr(g, 24, H - 44, W - 48, 12, 6); g.fill();
      g.fillStyle = '#2E9E6B'; rr(g, 24, H - 44, (W - 48) * prog, 12, 6); g.fill();
      text(g, Math.floor(st.dist) + ' m / ' + st.goal + ' m', W / 2, H - 24, 12, '#2E5A3E', 'center');
      rt.hud.right('<span class="gh-badge">' + '❤️'.repeat(st.hearts) + '</span>');
    }
  };

  /* ============================================================
     GAME 4 — TANAM (farming)
     ============================================================ */
  var CROPS = ['🌱', '🌿', '🌾', '🥕', '🍅', '🌽', '🎃', '🍇', '🍎', '🌻'];
  var tanam = {
    init: function (rt) {
      var s = rt.stage;
      rt.st = { plots: [], harvest: 0, need: 3 + s * 2, time: Math.max(45, 95 - s * 3), left: Math.max(45, 95 - s * 3),
        grow: Math.max(2.6, 6.2 - s * 0.35), coins: 0, crop: CROPS[Math.min(CROPS.length - 1, s - 1)], parts: [], tapCd: 0, plotsRect: [] };
      for (var i = 0; i < 9; i++) rt.st.plots.push({ state: 'empty', t: 0 });
      rt.hud.sub('Panen ' + rt.st.need + ' tanaman sebelum waktu habis');
      rt.hud.tip('Ketuk petak: tanam → siram → panen');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      st.left -= dt;
      st.tapCd -= dt;
      if (st.left <= 0) { rt.finish(false, 0, 'Waktu habis! Kamu memanen ' + st.harvest + ' tanaman.'); return; }

      /* layout grid 3x3 */
      var top = 150, bottom = H - 120;
      var size = Math.min((W - 60) / 3, (bottom - top) / 3);
      var gridW = size * 3, gx0 = (W - gridW) / 2, gy0 = top + ((bottom - top) - size * 3) / 2;
      st.plotsRect = [];
      for (var i = 0; i < 9; i++) {
        var r = i % 3, c = Math.floor(i / 3);
        st.plotsRect.push({ x: gx0 + r * size + 6, y: gy0 + c * size + 6, w: size - 12, h: size - 12 });
      }
      /* update pertumbuhan */
      st.plots.forEach(function (p) {
        if (p.state === 'growing') { p.t += dt; if (p.t >= st.grow) p.state = 'ripe'; }
      });
      /* input */
      if (inp.pressed) {
        for (var k = 0; k < 9; k++) {
          var rc = st.plotsRect[k];
          if (inp.x >= rc.x && inp.x <= rc.x + rc.w && inp.y >= rc.y && inp.y <= rc.y + rc.h) {
            var p = st.plots[k];
            if (p.state === 'empty') { p.state = 'growing'; p.t = 0; sfx('check'); parts(rt, rc.x + rc.w / 2, rc.y + rc.h / 2, '#8B5E3C', 5); }
            else if (p.state === 'growing' && st.tapCd <= 0) { p.t += 0.8; st.tapCd = 0.5; sfx('tap'); parts(rt, rc.x + rc.w / 2, rc.y + rc.h / 2, '#5BB8E8', 6); }
            else if (p.state === 'ripe') {
              p.state = 'empty'; p.t = 0; st.harvest++; st.coins++; sfx('coin');
              parts(rt, rc.x + rc.w / 2, rc.y + rc.h / 2, '#F6C445', 12);
            }
            break;
          }
        }
      }
      updParts(rt, dt);

      if (st.harvest >= st.need) {
        var ratio = st.left / st.time;
        var stars = ratio > 0.45 ? 3 : (ratio > 0.2 ? 2 : 1);
        rt.finish(true, stars, 'Panen ' + st.harvest + ' tanaman dengan sisa waktu ' + Math.ceil(st.left) + ' detik!');
        return;
      }

      /* gambar */
      clear(rt, '#BFE8FF', '#F3FBE6');
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(64, 62, 26, 0, 7); g.arc(92, 56, 20, 0, 7); g.fill();
      /* pagar */
      g.fillStyle = '#D9B77C';
      for (var f = 0; f < 14; f++) { rr(g, 6 + f * 27, 108, 14, 34, 4); g.fill(); }
      g.fillStyle = '#C79E5E'; g.fillRect(0, 116, W, 7); g.fillRect(0, 132, W, 7);
      /* rumput */
      g.fillStyle = '#8ACB78'; g.fillRect(0, 142, W, H - 142);
      /* petak */
      for (var k2 = 0; k2 < 9; k2++) {
        var rc2 = st.plotsRect[k2], p2 = st.plots[k2];
        g.fillStyle = p2.state === 'empty' ? '#A9764B' : '#8B5E3C';
        rr(g, rc2.x, rc2.y, rc2.w, rc2.h, 14); g.fill();
        g.fillStyle = 'rgba(0,0,0,.16)'; rr(g, rc2.x + 6, rc2.y + 6, rc2.w - 12, rc2.h - 12, 10); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
        if (p2.state !== 'empty') {
          g.strokeRect(rc2.x + 6, rc2.y + 6, rc2.w - 12, rc2.h - 12);
        }
      }
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(W / 2, gy0 + size * 3 + 12, size * 1.3, 14, 0, 0, 7); g.fill();
      /* tanaman */
      for (var k3 = 0; k3 < 9; k3++) {
        var rc3 = st.plotsRect[k3], p3 = st.plots[k3];
        var cx3 = rc3.x + rc3.w / 2, cy3 = rc3.y + rc3.h / 2;
        if (p3.state === 'empty') {
          g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '600 12px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('+ tanam', cx3, cy3);
        } else if (p3.state === 'growing') {
          var pr = Math.min(1, p3.t / st.grow);
          g.font = Math.round(20 + pr * 22) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(pr < 0.55 ? '🌱' : '🌿', cx3, cy3 + (1 - pr) * 10);
          /* bar tumbuh */
          g.fillStyle = 'rgba(0,0,0,.22)'; rr(g, rc3.x + 10, rc3.y + rc3.h - 14, rc3.w - 20, 7, 4); g.fill();
          g.fillStyle = '#7BE39B'; rr(g, rc3.x + 10, rc3.y + rc3.h - 14, (rc3.w - 20) * pr, 7, 4); g.fill();
          /* tetes air */
          g.fillStyle = 'rgba(91,184,232,.9)'; g.font = '12px serif'; g.textAlign = 'left'; g.fillText('💧', rc3.x + 6, rc3.y + 14);
        } else {
          var bob2 = Math.sin(rt.t * 4 + k3) * 3;
          g.font = '34px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(st.crop, cx3, cy3 + bob2);
          g.fillStyle = '#F6C445'; g.beginPath(); g.arc(rc3.x + rc3.w - 12, rc3.y + 12, 5, 0, 7); g.fill();
        }
      }
      /* HUD bawah */
      g.fillStyle = 'rgba(255,255,255,.75)'; rr(g, 20, H - 92, W - 40, 62, 16); g.fill();
      text(g, '🧺 ' + st.harvest + ' / ' + st.need, 34, H - 70, 15, '#2E5A3E', 'left');
      text(g, '⏱️ ' + Math.ceil(st.left) + 's', W - 34, H - 70, 15, '#2E5A3E', 'right');
      g.fillStyle = 'rgba(0,0,0,.12)'; rr(g, 34, H - 50, W - 68, 9, 5); g.fill();
      g.fillStyle = '#2E9E6B'; rr(g, 34, H - 50, (W - 68) * Math.min(1, st.harvest / st.need), 9, 5); g.fill();
      rt.hud.right('<span class="gh-badge">🌾 ' + st.crop + '</span>');
    }
  };

  /* ============================================================
     GAME 5 — TEMBAK (fps pseudo-3D)
     ============================================================ */
  var tembak = {
    init: function (rt) {
      var s = rt.stage;
      rt.st = { mons: [], kills: 0, need: 5 + s * 1.5 | 0, lives: 3, spawn: 0, spawnRate: Math.max(0.55, 1.5 - s * 0.09),
        speed: 0.055 + s * 0.008, ammo: 6, ammoMax: 6, reload: 0, flash: 0, hitFx: [], parts: [], shake: 0, horizon: rt.H * 0.34,
        cross: { x: 180, y: 300 } };
      rt.st.need = Math.round(rt.st.need);
      rt.hud.sub('Kalahkan ' + rt.st.need + ' monster · jangan sampai menyerangmu');
      rt.hud.tip('Ketuk monster untuk menembak');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      var hz = st.horizon;
      st.flash = Math.max(0, st.flash - dt * 3);
      st.shake = Math.max(0, st.shake - dt * 3);
      if (st.reload > 0) { st.reload -= dt; if (st.reload <= 0) { st.ammo = st.ammoMax; sfx('check'); } }

      /* spawn monster */
      st.spawn -= dt;
      if (st.spawn <= 0 && st.kills < st.need) {
        st.mons.push({ wx: (Math.random() * 1.7 - 0.85), d: 0.02, wob: Math.random() * 6, kind: Math.floor(Math.random() * 3), r: 0.9 + Math.random() * 0.3 });
        st.spawn = st.spawnRate * (0.75 + Math.random() * 0.5);
      }

      function pos(m) {
        var size = 22 + m.d * 118 * m.r;
        var x = W / 2 + m.wx * (26 + m.d * (W / 2 - 42));
        var y = hz + m.d * (H * 0.62 - hz) + m.d * 10;
        return { x: x, y: y, s: size };
      }

      /* gerak monster */
      for (var i = st.mons.length - 1; i >= 0; i--) {
        var m = st.mons[i];
        m.d += st.speed * dt * (0.8 + m.r * 0.3);
        m.wob += dt * 5;
        if (m.d >= 1) {
          st.mons.splice(i, 1);
          st.lives--; st.flash = 1; st.shake = 1; sfx('reject');
          if (st.lives <= 0) { rt.finish(false, 0, 'Monster menyerbu! Kamu mengalahkan ' + st.kills + ' monster.'); return; }
        }
      }

      /* tembak */
      if (inp.pressed) {
        if (st.reload > 0) { /* tunggu reload */ }
        else if (st.ammo <= 0) { st.reload = 0.9; sfx('tap'); }
        else {
          st.ammo--; st.flash = 0.5; sfx('send');
          var best = null, bestD = 9;
          var order = st.mons.slice().sort(function (a, b) { return b.d - a.d; });
          for (var j = 0; j < order.length; j++) {
            var mm = order[j], pp = pos(mm);
            var dd = Math.hypot(inp.x - pp.x, inp.y - pp.y);
            if (dd < pp.s * 0.62 + 6 && mm.d < bestD) { best = mm; bestD = mm.d; break; }
          }
          if (best) {
            var bp = pos(best);
            st.kills++;
            parts(rt, bp.x, bp.y, '#9B5DE5', 16);
            st.hitFx.push({ x: bp.x, y: bp.y, t: 0.35, r: bp.s });
            sfx('approve');
            st.mons.splice(st.mons.indexOf(best), 1);
          } else {
            parts(rt, inp.x, inp.y, 'rgba(255,255,255,.6)', 4);
          }
          if (st.ammo <= 0) st.reload = 0.9;
        }
      }
      st.cross.x += (inp.x - st.cross.x) * Math.min(1, dt * 18);
      st.cross.y += (inp.y - st.cross.y) * Math.min(1, dt * 18);
      for (var h = st.hitFx.length - 1; h >= 0; h--) { st.hitFx[h].t -= dt; if (st.hitFx[h].t <= 0) st.hitFx.splice(h, 1); }
      updParts(rt, dt);

      if (st.kills >= st.need) {
        var stars = st.lives >= 3 ? 3 : (st.lives === 2 ? 2 : 1);
        rt.finish(true, stars, 'Bersih! ' + st.kills + ' monster dikalahkan dengan ' + st.lives + ' nyawa.');
        return;
      }

      /* gambar latar */
      var grd = g.createLinearGradient(0, 0, 0, hz + 40);
      grd.addColorStop(0, '#241A44'); grd.addColorStop(1, '#6B3FA0');
      g.fillStyle = grd; g.fillRect(0, 0, W, hz + 40);
      /* bintang */
      g.fillStyle = 'rgba(255,255,255,.6)';
      for (var s2 = 0; s2 < 24; s2++) {
        var sx3 = (s2 * 73) % W, sy3 = (s2 * 37) % (hz - 10);
        g.fillRect(sx3, sy3, 2, 2);
      }
      /* bulan */
      g.fillStyle = '#FFE9A8'; g.beginPath(); g.arc(W - 62, 66, 24, 0, 7); g.fill();
      g.fillStyle = '#6B3FA0'; g.beginPath(); g.arc(W - 72, 58, 20, 0, 7); g.fill();
      /* tanah */
      var sh = st.shake ? (Math.random() - 0.5) * 8 * st.shake : 0;
      g.save(); g.translate(sh, 0);
      var ggr = g.createLinearGradient(0, hz, 0, H);
      ggr.addColorStop(0, '#37285E'); ggr.addColorStop(1, '#1C1436');
      g.fillStyle = ggr; g.fillRect(-10, hz, W + 20, H - hz);
      /* garis perspektif */
      g.strokeStyle = 'rgba(160,120,255,.25)'; g.lineWidth = 1.5;
      for (var l = 0; l < 9; l++) {
        var ly = hz + Math.pow((l + 1) / 9, 2) * (H - hz);
        g.beginPath(); g.moveTo(0, ly); g.lineTo(W, ly); g.stroke();
      }
      for (var l2 = -6; l2 <= 6; l2++) {
        g.beginPath(); g.moveTo(W / 2 + l2 * 14, hz); g.lineTo(W / 2 + l2 * 90, H); g.stroke();
      }
      /* monster: urut dari jauh ke dekat */
      var list = st.mons.slice().sort(function (a, b) { return a.d - b.d; });
      list.forEach(function (m) {
        var p = pos(m);
        var sz = p.s;
        var bob = Math.sin(m.wob) * sz * 0.05;
        g.save(); g.translate(p.x, p.y + bob);
        /* bayangan */
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, sz * 0.52, sz * 0.44, sz * 0.14, 0, 0, 7); g.fill();
        var col = m.kind === 0 ? '#7BC96F' : (m.kind === 1 ? '#9B5DE5' : '#E4574C');
        var dcol = m.kind === 0 ? '#3E8F45' : (m.kind === 1 ? '#5B2E9E' : '#9E2F27');
        /* badan */
        g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, sz * 0.44, sz * 0.5, 0, 0, 7); g.fill();
        g.strokeStyle = dcol; g.lineWidth = Math.max(2, sz * 0.03); g.stroke();
        /* tanduk */
        g.fillStyle = dcol;
        g.beginPath(); g.moveTo(-sz * 0.3, -sz * 0.34); g.lineTo(-sz * 0.42, -sz * 0.68); g.lineTo(-sz * 0.12, -sz * 0.46); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(sz * 0.3, -sz * 0.34); g.lineTo(sz * 0.42, -sz * 0.68); g.lineTo(sz * 0.12, -sz * 0.46); g.closePath(); g.fill();
        /* mata marah */
        g.fillStyle = '#fff';
        g.beginPath(); g.ellipse(-sz * 0.16, -sz * 0.1, sz * 0.11, sz * 0.12, 0, 0, 7); g.fill();
        g.beginPath(); g.ellipse(sz * 0.16, -sz * 0.1, sz * 0.11, sz * 0.12, 0, 0, 7); g.fill();
        g.fillStyle = '#221'; g.beginPath(); g.arc(-sz * 0.14, -sz * 0.08, sz * 0.055, 0, 7); g.arc(sz * 0.14, -sz * 0.08, sz * 0.055, 0, 7); g.fill();
        g.strokeStyle = dcol; g.lineWidth = Math.max(2, sz * 0.035);
        g.beginPath(); g.moveTo(-sz * 0.28, -sz * 0.24); g.lineTo(-sz * 0.06, -sz * 0.17); g.stroke();
        g.beginPath(); g.moveTo(sz * 0.28, -sz * 0.24); g.lineTo(sz * 0.06, -sz * 0.17); g.stroke();
        /* mulut bergigi */
        g.fillStyle = '#3B1B1B'; g.beginPath(); g.ellipse(0, sz * 0.2, sz * 0.2, sz * 0.1, 0, 0, 7); g.fill();
        g.fillStyle = '#fff';
        for (var t3 = -2; t3 <= 2; t3++) {
          g.beginPath(); g.moveTo(t3 * sz * 0.07 - sz * 0.03, sz * 0.14); g.lineTo(t3 * sz * 0.07, sz * 0.24); g.lineTo(t3 * sz * 0.07 + sz * 0.03, sz * 0.14); g.closePath(); g.fill();
        }
        g.restore();
      });
      /* efek tembakan kena */
      st.hitFx.forEach(function (f) {
        g.strokeStyle = 'rgba(255,255,255,' + (f.t / 0.35) + ')'; g.lineWidth = 3;
        g.beginPath(); g.arc(f.x, f.y, f.r * (1.4 - f.t), 0, 7); g.stroke();
      });
      drawParts(rt);
      /* pistol */
      g.fillStyle = '#2B2F3A';
      rr(g, W / 2 - 22, H - 118, 44, 130, 14); g.fill();
      g.fillStyle = '#1B1E26';
      rr(g, W / 2 - 14, H - 150, 28, 60, 8); g.fill();
      g.fillStyle = '#4A5064';
      rr(g, W / 2 - 30, H - 132, 60, 16, 8); g.fill();
      /* kilat moncong */
      if (st.flash > 0.05) {
        g.fillStyle = 'rgba(255,225,120,' + st.flash + ')';
        g.beginPath(); g.arc(W / 2, H - 156, 30 * st.flash + 10, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,' + (st.flash * 0.8) + ')';
        g.beginPath(); g.arc(W / 2, H - 156, 14 * st.flash + 4, 0, 7); g.fill();
      }
      /* crosshair */
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2;
      var cr = st.cross;
      g.beginPath(); g.arc(cr.x, cr.y, 16, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(cr.x - 26, cr.y); g.lineTo(cr.x - 8, cr.y); g.moveTo(cr.x + 8, cr.y); g.lineTo(cr.x + 26, cr.y);
      g.moveTo(cr.x, cr.y - 26); g.lineTo(cr.x, cr.y - 8); g.moveTo(cr.x, cr.y + 8); g.lineTo(cr.x, cr.y + 26); g.stroke();
      /* kilas merah saat diserang */
      if (st.flash > 0.1 && st.lives > 0 && st.ammo < 6) { /* noop */ }
      g.restore();
      if (st.hitFx.length === 0 && st.flash > 0.5) {
        g.fillStyle = 'rgba(228,87,76,' + (st.flash - 0.5) + ')'; g.fillRect(0, 0, W, H);
      }
      /* HUD */
      rt.hud.right('<span class="gh-badge">☠️ ' + st.kills + '/' + st.need + '</span><span class="gh-badge">' + '❤️'.repeat(Math.max(0, st.lives)) + '</span><span class="gh-badge">' + (st.reload > 0 ? '⏳' : '🔸' + st.ammo) + '</span>');
    }
  };

  var IMPL = { terbang: terbang, lempar: lempar, lari: lari, tanam: tanam, tembak: tembak };
  GAMES.forEach(function (g) { g.init = IMPL[g.id].init; g.update = IMPL[g.id].update; });

  /* ================= API publik ================= */
  window.TD_GAMES = {
    GAMES: GAMES,
    STAGES: STAGES,
    open: function (opts) {
      opts = opts || {};
      ctxState.animalId = opts.animalId || 'kucing';
      ctxState.xp = opts.xp || 0;
      ctxState.childId = opts.childId || '';
      progKey = 'tdg_v1_' + (ctxState.childId || 'default');
      openMenu();
    },
    close: closeGame,
    useChild: function (childId) { progKey = 'tdg_v1_' + (childId || 'default'); },
    starsOf: starsOf,
    totalStars: totalStars,
    openStages: openStages,
    startStage: startStage,
    _state: function () { return ctxState; }
  };
})();
