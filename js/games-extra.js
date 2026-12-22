/* Tamadien — Arena Game (mini game tambahan v2.3): Tangkap, Tikus, Warna, Pantul, Labirin.
   Dimuat setelah games.js & games-more.js. 100 stage per game. */
(function () {
  'use strict';
  var U = window.TD_GAMES._util;
  var sfx = U.sfx, esc = U.esc, clear = U.clear, text = U.text, rr = U.rr, heart = U.heart;
  var parts = U.parts, updParts = U.updParts, drawParts = U.drawParts, drawPet = U.drawPet;

  function rand(a) { return a[Math.floor(Math.random() * a.length)]; }
  function hit(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }

  /* ============================================================
     TANGKAP — keranjang menangkap bintang & buah, hindari bom
     ============================================================ */
  var tangkap = {
    init: function (rt) {
      var s = rt.stage;
      rt.st = {
        bx: rt.W / 2, items: [], caught: 0, lives: 3, spawnT: 0,
        need: 6 + Math.floor(s / 2.4), speed: 96 + s * 1.6, bombP: Math.min(0.24, 0.07 + s * 0.0017), parts: []
      };
      rt.hud.sub('Tangkap ' + rt.st.need + ' bintang · hindari 💣');
      rt.hud.tip('Geser jari untuk menggerakkan keranjang');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      if (rt.t < 0.15 && !inp.down) st.bx = W / 2;
      if (inp.down) st.bx += (inp.x - st.bx) * Math.min(1, dt * 12);
      st.bx = Math.max(42, Math.min(W - 42, st.bx));
      var by = H - 148;

      st.spawnT -= dt;
      if (st.spawnT <= 0) {
        st.spawnT = Math.max(0.34, 0.86 - rt.stage * 0.0042);
        var bomb = Math.random() < st.bombP;
        var r = bomb ? 16 : 15;
        var x = 24 + Math.random() * (W - 48);
        st.items.push({
          x: x, y: 118, r: r, vy: st.speed * (0.85 + Math.random() * 0.35),
          bomb: bomb, rot: Math.random() * 6, emo: bomb ? '💣' : rand(['⭐', '🌟', '🍎', '🍓', '🍊', '🍇', '✨', '💎'])
        });
      }
      var alive = [];
      for (var i = 0; i < st.items.length; i++) {
        var it = st.items[i];
        it.y += it.vy * dt; it.rot += dt * 2;
        /* tangkap di mulut keranjang (by .. by+22) */
        if (it.y + it.r >= by && it.y - it.r <= by + 26) {
          if (Math.abs(it.x - st.bx) <= 38 + it.r * 0.4) {
            if (it.bomb) {
              st.lives--; sfx('reject'); parts(rt, it.x, by, '#E4574C', 14);
              if (st.lives <= 0) { rt.finish(false, 0, 'Bom meledak! Hati habis.'); return; }
            } else {
              st.caught++; sfx('coin'); parts(rt, it.x, by, '#F6C445', 8);
              if (st.caught >= st.need) {
                var stars = st.lives >= 3 ? 3 : (st.lives === 2 ? 2 : 1);
                rt.finish(true, stars, 'Tertangkap ' + st.caught + ' hadiah dengan ' + st.lives + ' hati!');
                return;
              }
            }
            continue;
          }
        }
        if (it.y - it.r > H + 20) continue; /* lewat */
        alive.push(it);
      }
      st.items = alive;
      updParts(rt, dt);

      /* gambar */
      clear(rt, '#BFE6FA', '#EEF9E0');
      g.fillStyle = 'rgba(255,255,255,.7)';
      g.beginPath(); g.arc(60, 96, 24, 0, 7); g.arc(90, 90, 18, 0, 7); g.fill();
      g.fillStyle = '#8CC97A'; g.fillRect(0, H - 116, W, 116);
      g.fillStyle = '#6FB05F'; g.fillRect(0, H - 116, W, 9);
      /* keranjang */
      g.save(); g.translate(st.bx, by);
      g.fillStyle = '#C98A4B'; rr(g, -40, 0, 80, 30, 9); g.fill();
      g.strokeStyle = '#8A5A24'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = 'rgba(90,55,20,.35)'; g.lineWidth = 2;
      for (var k = -24; k <= 24; k += 16) { g.beginPath(); g.moveTo(k, 2); g.lineTo(k, 28); g.stroke(); }
      g.fillStyle = '#E0A45E'; rr(g, -44, -6, 88, 10, 5); g.fill();
      g.restore();
      /* item */
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (var j = 0; j < st.items.length; j++) {
        var q = st.items[j];
        g.save(); g.translate(q.x, q.y); g.rotate(Math.sin(q.rot) * 0.25);
        g.font = '30px serif'; g.fillText(q.emo, 0, 0);
        g.restore();
      }
      drawParts(rt);
      for (var h = 0; h < 3; h++) heart(g, W - 28 - h * 26, 122, 20, h < st.lives);
      rt.hud.right('<span class="gh-badge">🎁 ' + st.caught + ' / ' + st.need + '</span>');
    }
  };

  /* ============================================================
     TIKUS — palu ketuk tikus yang muncul dari lubang
     ============================================================ */
  var tikus = {
    init: function (rt) {
      var s = rt.stage;
      rt.st = {
        holes: [], hit: 0, lives: 3, need: 8 + Math.floor(s / 2),
        upT: Math.max(0.52, 1.35 - s * 0.0075), spawnT: 0.5,
        grow: 0, cur: -1, parts: []
      };
      var W = rt.W, top = 150, bottom = rt.H - 150;
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          rt.st.holes.push({ x: W / 2 + (c - 1) * 100, y: top + (r + 0.5) * (bottom - top) / 3, rr: 38 });
        }
      }
      rt.hud.sub('Ketuk ' + rt.st.need + ' tikus · jangan salah lubang');
      rt.hud.tip('Tikus keluar dari lubang, ketuk cepat!');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      st.spawnT -= dt;
      if (st.cur < 0 && st.spawnT <= 0) {
        st.cur = Math.floor(Math.random() * st.holes.length);
        st.grow = 0.0001;
        st.timer = st.upT;
      }
      if (st.cur >= 0) {
        st.grow = Math.min(1, st.grow + dt * 7);
        st.timer -= dt;
        if (inp.pressed) {
          for (var i = 0; i < st.holes.length; i++) {
            var h = st.holes[i];
            if (Math.hypot(inp.x - h.x, inp.y - h.y) <= h.rr + 6) {
              if (i === st.cur && st.grow >= 0.8) {
                st.hit++; sfx('pop'); parts(rt, h.x, h.y - 16, '#F6C445', 10);
                st.cur = -1; st.spawnT = Math.max(0.22, 0.62 - rt.stage * 0.0038);
                if (st.hit >= st.need) {
                  var stars = st.lives >= 3 ? 3 : (st.lives === 2 ? 2 : 1);
                  rt.finish(true, stars, 'Ketangkasan! ' + st.hit + ' tikus tertangkap.');
                  return;
                }
              } else if (i === st.cur) {
                /* tikus belum sepenuhnya keluar → ketukan diabaikan (tidak dihukum) */
              } else {
                st.lives--; sfx('reject'); parts(rt, inp.x, inp.y, '#E4574C', 8);
                if (st.lives <= 0) { rt.finish(false, 0, 'Terlalu banyak salah ketuk.'); return; }
              }
              break;
            }
          }
        }
        if (st.timer <= 0) {
          st.lives--; sfx('reject'); st.cur = -1;
          st.spawnT = Math.max(0.22, 0.62 - rt.stage * 0.0038);
          if (st.lives <= 0) { rt.finish(false, 0, 'Tikus lari terlalu sering!'); return; }
        }
      }
      updParts(rt, dt);

      /* gambar */
      clear(rt, '#C9E8B8', '#F6F2D8');
      g.fillStyle = '#A8D690'; g.fillRect(0, 112, W, H - 112);
      g.fillStyle = 'rgba(255,255,255,.5)';
      for (var t = 0; t < 6; t++) { g.beginPath(); g.arc(30 + t * 62, H - 40 - (t % 2) * 20, 14, 0, 7); g.fill(); }
      st.holes.forEach(function (h, i) {
        g.fillStyle = '#6B4A2A'; g.beginPath(); g.ellipse(h.x, h.y + 10, h.rr + 6, (h.rr + 6) * 0.42, 0, 0, 7); g.fill();
        g.fillStyle = '#3E2A15'; g.beginPath(); g.ellipse(h.x, h.y + 8, h.rr, h.rr * 0.36, 0, 0, 7); g.fill();
        if (i === st.cur) {
          var rise = 26 * st.grow;
          g.save(); g.translate(h.x, h.y + 6 - rise);
          g.fillStyle = '#B98762'; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill();
          g.strokeStyle = '#7A5436'; g.lineWidth = 2.4; g.stroke();
          g.fillStyle = '#B98762'; g.beginPath(); g.arc(-17, -17, 9, 0, 7); g.arc(17, -17, 9, 0, 7); g.fill(); g.stroke();
          g.fillStyle = '#F2B7B7'; g.beginPath(); g.arc(-14, -15, 4.5, 0, 7); g.arc(14, -15, 4.5, 0, 7); g.fill();
          g.fillStyle = '#2B2B2B'; g.beginPath(); g.arc(-8, -2, 3.4, 0, 7); g.arc(8, -2, 3.4, 0, 7); g.fill();
          g.fillStyle = '#E4574C'; g.beginPath(); g.arc(0, 4, 3.4, 0, 7); g.fill();
          g.restore();
        }
      });
      drawParts(rt);
      for (var hh = 0; hh < 3; hh++) heart(g, W - 28 - hh * 26, 122, 20, hh < st.lives);
      rt.hud.right('<span class="gh-badge">🐹 ' + st.hit + ' / ' + st.need + '</span>');
    }
  };

  /* ============================================================
     WARNA — ketuk warna TINTA (bukan warna yang tertulis)
     ============================================================ */
  var COLORWORDS = [
    { n: 'MERAH', c: '#E4574C' }, { n: 'BIRU', c: '#3B82C4' }, { n: 'HIJAU', c: '#2E9E6B' },
    { n: 'KUNING', c: '#E8B417' }, { n: 'UNGU', c: '#8E5FB5' }, { n: 'JINGGA', c: '#E8842C' },
    { n: 'MERAH MUDA', c: '#F27C95' }, { n: 'COKLAT', c: '#8A5A2B' }
  ];
  var warna = {
    init: function (rt) {
      var s = rt.stage;
      rt.st = {
        round: 0, total: 5 + Math.floor(s / 8), lives: 3, right: 0,
        limit: Math.max(1.5, 3.2 - s * 0.015), left: Math.max(1.5, 3.2 - s * 0.015),
        word: '', ink: null, opts: [], lockT: 0, msg: '', flash: 0
      };
      this.next(rt);
      rt.hud.sub('Ketuk warna TINTA · ronde ' + rt.st.total);
      rt.hud.tip('Baca soalnya: warna tinta tulisannya, bukan katanya!');
    },
    next: function (rt) {
      var st = rt.st, pool = COLORWORDS.slice();
      var ink = rand(pool);
      var word = rand(pool.filter(function (c) { return c.n !== ink.n; }) || pool);
      var others = [];
      while (others.length < 3) {
        var o = rand(pool);
        if (o.n === ink.n || others.indexOf(o) >= 0) continue;
        others.push(o);
      }
      var opts = [ink].concat(others);
      for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
      st.word = word.n; st.ink = ink; st.opts = opts;
      st.left = st.limit; st.lockT = 0; st.msg = '';
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      var by = Math.min(H - 220, 330);
      var bw = (W - 56) / 2, bh = 74;
      st.flash = Math.max(0, st.flash - dt);
      if (st.lockT > 0) {
        st.lockT -= dt;
        if (st.lockT <= 0) {
          if (st.round >= st.total) {
            var stars = st.lives >= 3 ? 3 : (st.lives === 2 ? 2 : 1);
            rt.finish(true, stars, st.right + ' warna benar dari ' + st.total + ' ronde!');
            return;
          }
          this.next(rt);
        }
      } else {
        st.left -= dt;
        var picked = -1;
        if (inp.pressed) {
          for (var i = 0; i < 4; i++) {
            var x = 20 + (i % 2) * (bw + 16), y = by + Math.floor(i / 2) * (bh + 14);
            if (hit(inp.x, inp.y, x, y, bw, bh)) { picked = i; break; }
          }
        }
        if (picked >= 0) {
          var o = st.opts[picked];
          if (o.n === st.ink.n) {
            st.right++; st.msg = 'Benar! 🎉'; st.flash = 0.25; sfx('approve');
          } else {
            st.lives--; st.msg = 'Itu warna ' + o.n; st.flash = 0.25; sfx('reject');
            parts(rt, inp.x, inp.y, '#E4574C', 8);
            if (st.lives <= 0) { rt.finish(false, 0, 'Hati habis. Perhatikan tintanya ya!'); return; }
          }
          st.round++; st.lockT = 0.42;
        } else if (st.left <= 0) {
          st.lives--; st.msg = 'Waktu habis!'; st.flash = 0.25; sfx('reject');
          if (st.lives <= 0) { rt.finish(false, 0, 'Waktu terus habis. Coba lagi lebih cepat!'); return; }
          st.round++; st.lockT = 0.42;
        }
      }
      updParts(rt, dt);

      /* gambar */
      clear(rt, '#FFF3D6', '#FDE8F0');
      g.fillStyle = '#fff'; g.globalAlpha = 0.65; rr(g, 18, 112, W - 36, 132, 22); g.fill(); g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,.06)'; rr(g, 18, 118, W - 36, 132, 22); g.fill();
      g.fillStyle = '#FFFFFF'; rr(g, 18, 112, W - 36, 132, 22); g.fill();
      if (st.ink) {
        g.font = '800 ' + (st.word.length > 8 ? 30 : 42) + 'px system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = st.ink.c; g.fillText(st.word, W / 2, 178);
      }
      g.fillStyle = 'rgba(0,0,0,.22)'; rr(g, 40, 262, W - 80, 10, 5); g.fill();
      g.fillStyle = st.left < 0.8 ? '#E4574C' : '#F6C445';
      rr(g, 40, 262, Math.max(0, (W - 80) * (st.left / st.limit)), 10, 5); g.fill();
      if (st.msg) { text(g, st.msg, W / 2, 292, 15, '#17332A', 'center'); }
      for (var k = 0; k < 4; k++) {
        var bx = 20 + (k % 2) * (bw + 16), byy = by + Math.floor(k / 2) * (bh + 14);
        var op = st.opts[k];
        g.fillStyle = 'rgba(0,0,0,.12)'; rr(g, bx, byy + 4, bw, bh, 18); g.fill();
        g.fillStyle = op.c; rr(g, bx, byy, bw, bh, 18); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.stroke();
        g.fillStyle = '#fff'; g.font = '800 16px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(op.n, bx + bw / 2, byy + bh / 2 + 1);
      }
      drawParts(rt);
      for (var h2 = 0; h2 < 3; h2++) heart(g, 34 + h2 * 26, H - 34, 22, h2 < st.lives);
      rt.hud.right('<span class="gh-badge">🎨 ' + st.round + ' / ' + st.total + '</span>');
    }
  };

  /* ============================================================
     PANTUL — papan memantulkan bola memecahkan bata
     ============================================================ */
  var pantul = {
    init: function (rt) {
      var s = rt.stage;
      var cols = 6, rows = 2 + Math.min(4, Math.floor((s - 1) / 20));
      var padW = Math.max(62, 104 - s * 0.32);
      rt.st = {
        pw: padW, px: rt.W / 2, ball: null, launchT: 0.7,
        bricks: [], cols: cols, rows: rows, lives: 3, left: rows * cols,
        speed: 168 + s * 1.5, parts: []
      };
      var W = rt.W, bw = (W - 32) / cols, bh = 22;
      var pal = ['#E4574C', '#F0932B', '#F6C445', '#2E9E6B', '#3B82C4', '#9B5DE5'];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          rt.st.bricks.push({ x: 16 + c * bw + 3, y: 132 + r * (bh + 8), w: bw - 6, h: bh, c: pal[r % pal.length], alive: true });
        }
      }
      rt.hud.sub('Pecahkan ' + rt.st.left + ' bata · jangan biarkan bola jatuh');
      rt.hud.tip('Geser jari di bawah untuk menggerakkan papan');
    },
    resetBall: function (rt) {
      var st = rt.st;
      st.ball = { x: st.px, y: rt.H - 150, vx: 0, vy: -st.speed, r: 8 };
      st.launchT = 0.55;
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      if (!st.ball) this.resetBall(rt);
      var py = H - 120;
      if (inp.down) st.px += (inp.x - st.px) * Math.min(1, dt * 16);
      st.px = Math.max(st.pw / 2 + 6, Math.min(W - st.pw / 2 - 6, st.px));
      var b = st.ball;
      if (st.launchT > 0) {
        st.launchT -= dt;
        b.x = st.px; b.y = py - 14;
      } else {
        /* gerak bertahap agar tidak menembus bata */
        var steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 8));
        var sdt = dt / steps;
        for (var si = 0; si < steps && st.launchT <= 0; si++) {
          b.x += b.vx * sdt; b.y += b.vy * sdt;
          if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); sfx('tap'); }
          if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); sfx('tap'); }
          if (b.y < 112 + b.r) { b.y = 112 + b.r; b.vy = Math.abs(b.vy); sfx('tap'); }
          /* papan */
          if (b.vy > 0 && b.y + b.r >= py && b.y - b.r <= py + 18 && Math.abs(b.x - st.px) <= st.pw / 2 + b.r * 0.6) {
            b.y = py - b.r;
            var angle = Math.max(-1, Math.min(1, (b.x - st.px) / (st.pw / 2))) * 1.0;
            var sp = Math.min(st.speed * 1.25, Math.hypot(b.vx, b.vy) + 3);
            b.vx = Math.sin(angle) * sp; b.vy = -Math.abs(Math.cos(angle) * sp);
            /* pantulan tegak lurus (vx≈0) membuat bola naik-turun di kolom yang sama terus-menerus:
               beri sedikit sudut minimal agar permainan selalu bergerak ke samping */
            if (Math.abs(b.vx) < sp * 0.24) {
              b.vx = (angle >= 0 ? 1 : -1) * sp * 0.32;
              b.vy = -Math.sqrt(Math.max(0, sp * sp - b.vx * b.vx));
            }
            sfx('tap'); parts(rt, b.x, py, '#F6C445', 4);
          }
          /* bata */
          for (var i = 0; i < st.bricks.length; i++) {
            var k = st.bricks[i];
            if (!k.alive) continue;
            var cx = Math.max(k.x, Math.min(b.x, k.x + k.w));
            var cy = Math.max(k.y, Math.min(b.y, k.y + k.h));
            if (Math.hypot(b.x - cx, b.y - cy) <= b.r) {
              k.alive = false; st.left--; sfx('pop');
              parts(rt, cx, cy, k.c, 10);
              if (Math.abs(b.x - cx) < Math.abs(b.y - cy)) b.vy = -b.vy; else b.vx = -b.vx;
              b.y += b.vy * 0.008; b.x += b.vx * 0.008;
              if (st.left <= 0) {
                var stars = st.lives >= 3 ? 3 : (st.lives === 2 ? 2 : 1);
                rt.finish(true, stars, 'Semua ' + (st.rows * st.cols) + ' bata pecah!');
                return;
              }
              break;
            }
          }
          if (b.y - b.r > H) break;
        }
        if (b.y - b.r > H) {
          st.lives--; sfx('reject');
          if (st.lives <= 0) { rt.finish(false, 0, 'Bola jatuh 3 kali. Coba lagi!'); return; }
          st.parts.push({ x: b.x, y: py, vx: 0, vy: 0, life: 0, max: 1, c: '#fff', r: 0 });
          this.resetBall(rt);
        }
      }
      updParts(rt, dt);

      /* gambar */
      clear(rt, '#D7EFFF', '#F4F1FF');
      g.fillStyle = 'rgba(0,0,0,.10)'; rr(g, 0, 104, W, H, 0); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; rr(g, 10, 112, W - 20, H - 122, 14); g.fill();
      st.bricks.forEach(function (bk) {
        if (!bk.alive) return;
        g.fillStyle = 'rgba(0,0,0,.12)'; rr(g, bk.x + 2, bk.y + 3, bk.w, bk.h, 6); g.fill();
        g.fillStyle = bk.c; rr(g, bk.x, bk.y, bk.w, bk.h, 6); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, bk.x + 4, bk.y + 3, bk.w - 8, 5, 3); g.fill();
      });
      /* papan */
      g.fillStyle = '#17332A'; rr(g, st.px - st.pw / 2, py, st.pw, 16, 8); g.fill();
      g.fillStyle = '#2E9E6B'; rr(g, st.px - st.pw / 2 + 4, py + 2, st.pw - 8, 6, 3); g.fill();
      /* bola */
      if (b) {
        g.fillStyle = '#E4574C'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(b.x - 2.5, b.y - 2.5, 2.6, 0, 7); g.fill();
      }
      drawParts(rt);
      for (var h = 0; h < 3; h++) heart(g, W - 28 - h * 26, 68, 20, h < st.lives);
      rt.hud.right('<span class="gh-badge">🧱 ' + st.left + '</span>');
    }
  };

  /* ============================================================
     LABIRIN — cari jalan keluar dengan tombol panah
     ============================================================ */
  var labirin = {
    gen: function (n) {
      var cells = [];
      for (var i = 0; i < n * n; i++) cells.push({ u: 1, r: 1, d: 1, l: 1, v: false });
      var stack = [0]; cells[0].v = true;
      var dirs = [[0, -1, 'u', 'd'], [0, 1, 'd', 'u'], [-1, 0, 'l', 'r'], [1, 0, 'r', 'l']];
      while (stack.length) {
        var cur = stack[stack.length - 1];
        var cx = cur % n, cy = Math.floor(cur / n);
        var opts = [];
        for (var k = 0; k < 4; k++) {
          var nx = cx + dirs[k][0], ny = cy + dirs[k][1];
          if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
          var ni = ny * n + nx;
          if (!cells[ni].v) opts.push([ni, dirs[k]]);
        }
        if (!opts.length) { stack.pop(); continue; }
        var pick = opts[Math.floor(Math.random() * opts.length)];
        var a = cells[cur], b = cells[pick[0]];
        a[pick[1][2]] = 0; b[pick[1][3]] = 0;
        b.v = true; stack.push(pick[0]);
      }
      return cells;
    },
    init: function (rt) {
      var s = rt.stage;
      var n = s <= 25 ? 5 : (s <= 55 ? 7 : (s <= 85 ? 9 : 11));
      rt.st = {
        n: n, cells: this.gen(n), px: 0, py: 0, moves: 0,
        limit: n * n * 3, winT: 0, shake: 0
      };
      rt.hud.sub('Temukan jalan keluar labirin ' + n + '×' + n);
      rt.hud.tip('Ketuk tombol panah untuk bergerak satu langkah');
    },
    geo: function (rt) {
      var W = rt.W, H = rt.H;
      var size = Math.min(W - 32, H - 360);
      var cell = size / rt.st.n;
      return { x0: (W - size) / 2, y0: 128, size: size, cell: cell };
    },
    btn: function (rt, x, y) {
      var H = rt.H, cx = rt.W / 2, by = H - 196, s = 46, g = 8;
      /* panah: atas, kiri, bawah, kanan */
      if (Math.abs(x - cx) <= s / 2 && Math.abs(y - by) <= s / 2) return 'u';
      if (Math.abs(x - (cx - s - g)) <= s / 2 && Math.abs(y - (by + s + g)) <= s / 2) return 'l';
      if (Math.abs(x - cx) <= s / 2 && Math.abs(y - (by + s + g)) <= s / 2) return 'd';
      if (Math.abs(x - (cx + s + g)) <= s / 2 && Math.abs(y - (by + s + g)) <= s / 2) return 'r';
      return null;
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      st.shake = Math.max(0, st.shake - dt * 4);
      if (st.winT > 0) {
        st.winT -= dt;
        if (st.winT <= 0) {
          var stars = st.moves <= st.limit * 0.6 ? 3 : (st.moves <= st.limit * 0.85 ? 2 : 1);
          rt.finish(true, stars, 'Keluar labirin dalam ' + st.moves + ' langkah!');
          return;
        }
      } else if (inp.pressed) {
        var dir = this.btn(rt, inp.x, inp.y);
        if (dir) {
          var cur = st.cells[st.py * st.n + st.px];
          if (cur[dir] === 0) {
            st.px += dir === 'l' ? -1 : (dir === 'r' ? 1 : 0);
            st.py += dir === 'u' ? -1 : (dir === 'd' ? 1 : 0);
            st.moves++; sfx('tap');
            if (st.px === st.n - 1 && st.py === st.n - 1) { st.winT = 0.35; sfx('approve'); }
            else if (st.moves >= st.limit) { rt.finish(false, 0, 'Langkah habis (' + st.limit + '). Coba lagi!'); return; }
          } else { st.shake = 1; sfx('reject'); }
        }
      }
      var b = this.geo(rt);
      var n = st.n, cell = b.cell;

      /* gambar */
      clear(rt, '#DDF1FF', '#EAFBEF');
      g.fillStyle = '#FFFFFF'; rr(g, b.x0 - 8, b.y0 - 8, b.size + 16, b.size + 16, 16); g.fill();
      g.strokeStyle = '#B6D8C4'; g.lineWidth = 3; g.stroke();
      /* dinding */
      g.strokeStyle = '#2E7D5B'; g.lineWidth = Math.max(3, cell * 0.13); g.lineCap = 'round';
      for (var y = 0; y < n; y++) {
        for (var x = 0; x < n; x++) {
          var c = st.cells[y * n + x];
          var x0 = b.x0 + x * cell, y0 = b.y0 + y * cell;
          g.beginPath();
          if (c.u) { g.moveTo(x0, y0); g.lineTo(x0 + cell, y0); }
          if (c.l) { g.moveTo(x0, y0); g.lineTo(x0, y0 + cell); }
          if (y === n - 1 && c.d) { g.moveTo(x0, y0 + cell); g.lineTo(x0 + cell, y0 + cell); }
          if (x === n - 1 && c.r) { g.moveTo(x0 + cell, y0); g.lineTo(x0 + cell, y0 + cell); }
          g.stroke();
        }
      }
      /* pintu keluar */
      var ex = b.x0 + (n - 1) * cell, ey = b.y0 + (n - 1) * cell;
      g.fillStyle = '#F6C445'; rr(g, ex + cell * 0.2, ey + cell * 0.2, cell * 0.6, cell * 0.6, 8); g.fill();
      g.fillStyle = '#8A5A00'; g.font = '800 ' + Math.round(cell * 0.4) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('★', ex + cell * 0.5, ey + cell * 0.52);
      /* pemain */
      var pxx = b.x0 + (st.px + 0.5) * cell, pyy = b.y0 + (st.py + 0.5) * cell;
      if (st.shake > 0.3) pxx += Math.sin(rt.t * 60) * 3;
      drawPet(rt, pxx, pyy, cell * 0.86, 0);
      /* tombol panah */
      var cx = W / 2, by = H - 196, bs = 46, gg = 8;
      function pad(kx, ky, arrow) {
        g.fillStyle = 'rgba(0,0,0,.14)'; rr(g, kx - bs / 2, ky - bs / 2 + 4, bs, bs, 14); g.fill();
        g.fillStyle = '#2E9E6B'; rr(g, kx - bs / 2, ky - bs / 2, bs, bs, 14); g.fill();
        g.fillStyle = '#fff'; g.font = '800 24px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(arrow, kx, ky + 1);
      }
      pad(cx, by, '▲'); pad(cx - bs - gg, by + bs + gg, '◀'); pad(cx, by + bs + gg, '▼'); pad(cx + bs + gg, by + bs + gg, '▶');
      rt.hud.right('<span class="gh-badge">👣 ' + st.moves + '</span><span class="gh-badge">' + n + '×' + n + '</span>');
    }
  };

  window.TD_GAMES_REGISTER({ id: 'tangkap', name: 'Tangkap', emoji: '🧺', desc: 'Tangkap bintang & buah, hindari bom', color: '#E08A2C' }, tangkap);
  window.TD_GAMES_REGISTER({ id: 'tikus', name: 'Tikus', emoji: '🐹', desc: 'Ketuk tikus yang keluar dari lubang', color: '#8A5A2B' }, tikus);
  window.TD_GAMES_REGISTER({ id: 'warna', name: 'Warna', emoji: '🎨', desc: 'Ketuk warna tinta, bukan nama warnanya', color: '#D06A9A' }, warna);
  window.TD_GAMES_REGISTER({ id: 'pantul', name: 'Pantul', emoji: '🏓', desc: 'Pantulkan bola, pecahkan semua bata', color: '#3B82C4' }, pantul);
  window.TD_GAMES_REGISTER({ id: 'labirin', name: 'Labirin', emoji: '🌀', desc: 'Cari jalan keluar labirin dengan panah', color: '#2E7D5B' }, labirin);
})();
