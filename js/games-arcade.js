/* Tamadien — Arena Game (arcade): Lari (endless runner) & Tembak (fps pseudo-3D).
   Dimuat setelah games.js; mendaftar lewat TD_GAMES_REGISTER. 100 stage per game. */
(function () {
  'use strict';
  var U = window.TD_GAMES._util;
  var sfx = U.sfx, esc = U.esc;
  var clear = U.clear, text = U.text, rr = U.rr, coinIcon = U.coinIcon, heart = U.heart;
  var parts = U.parts, updParts = U.updParts, drawParts = U.drawParts, drawPet = U.drawPet;

  /* ============================================================
     GAME: LARI — 100 stage
     ============================================================ */
  var lari = {
    init: function (rt) {
      var H = rt.H, s = rt.stage;
      var hearts = 3 + (s >= 60 ? 1 : 0);
      rt.st = {
        y: 0, vy: 0, dist: 0, goal: 350 + s * 14, speed: 150 + s * 1.1, obs: [], coins: [],
        hearts: hearts, hearts0: hearts, inv: 0, nextDist: 200, nextCoin: 140,
        jumps: 0, maxJumps: s >= 20 ? 2 : 1, parts: [], groundY: H - 96, coinsGot: 0
      };
      rt.hud.sub('Lari ' + rt.st.goal + ' m · hati ' + hearts);
      rt.hud.tip('Ketuk layar untuk melompat' + (s >= 20 ? ' (bisa 2x)' : ''));
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      var GY = st.groundY;
      if (inp.pressed && st.jumps < st.maxJumps) { st.vy = -385; st.jumps++; sfx('tap'); }
      st.vy += 1020 * dt; st.y += st.vy * dt;
      if (st.y >= 0) { st.y = 0; st.vy = 0; st.jumps = 0; }
      if (st.inv > 0) st.inv -= dt;

      var move = st.speed * dt;
      st.dist += move / 10;

      st.nextDist -= move;
      if (st.nextDist <= 0) {
        var fly = Math.random() < 0.35 && rt.stage >= 2;
        var wide = Math.random() < 0.25;
        st.obs.push({
          x: W + 40, kind: fly ? 'bird' : 'rock',
          w: fly ? 42 : (wide ? 42 : 30), h: fly ? 26 : (wide ? 30 : 34),
          y: fly ? GY - 112 : GY - (wide ? 30 : 34), t: 0
        });
        st.nextDist = 240 + Math.random() * 150 - Math.min(55, rt.stage * 0.55);
        if (st.nextDist < 165) st.nextDist = 165;
      }
      st.nextCoin -= move;
      if (st.nextCoin <= 0) {
        st.coins.push({ x: W + 30, y: GY - (Math.random() < 0.5 ? 46 : 104), got: false });
        st.nextCoin = 170 + Math.random() * 140;
      }

      var petX = 84, pw = 34, ph = 46;
      var py = GY - ph + st.y;
      for (var i = st.obs.length - 1; i >= 0; i--) {
        var o = st.obs[i];
        o.x -= move; o.t += dt;
        if (o.x < -70) { st.obs.splice(i, 1); continue; }
        if (st.inv <= 0 && petX + pw / 2 > o.x && petX - pw / 2 < o.x + o.w && py + ph > o.y && py < o.y + o.h) {
          st.hearts--; st.inv = 1.2; st.vy = -220; sfx('reject');
          parts(rt, petX, py + 10, '#E4574C', 10);
          if (st.hearts <= 0) { rt.finish(false, 0, 'Kamu terjatuh. Sudah lari ' + Math.floor(st.dist) + ' m.'); return; }
        }
      }
      for (var j = st.coins.length - 1; j >= 0; j--) {
        var c = st.coins[j];
        c.x -= move;
        if (c.x < -30) { st.coins.splice(j, 1); continue; }
        if (!c.got && Math.abs(c.x - petX) < 26 && Math.abs(c.y - (py + ph / 2)) < 34) {
          c.got = true; st.coinsGot++; sfx('coin'); parts(rt, c.x, c.y, '#F6C445', 6);
        }
      }
      updParts(rt, dt);

      if (st.dist >= st.goal) {
        var stars = Math.min(3, st.hearts);
        rt.finish(true, stars, 'Finish! Kamu berlari ' + st.goal + ' m dengan ' + st.hearts + ' hati tersisa dan ' + st.coinsGot + ' koin.', st.coinsGot);
        return;
      }

      clear(rt, '#BFE8FF', '#EFFBF3');
      g.fillStyle = 'rgba(255,255,255,.8)';
      for (var cl = 0; cl < 3; cl++) {
        var cx2 = ((cl * 160 - st.dist * 2.2) % (W + 120) + W + 120) % (W + 120) - 60;
        var cy2 = 60 + cl * 46;
        g.beginPath(); g.arc(cx2, cy2, 20, 0, 7); g.arc(cx2 + 20, cy2 + 4, 14, 0, 7); g.arc(cx2 - 18, cy2 + 5, 12, 0, 7); g.fill();
      }
      g.fillStyle = '#A9DDA8';
      for (var hk = 0; hk < 3; hk++) {
        var hx = ((hk * 220 - st.dist * 5) % (W + 260) + W + 260) % (W + 260) - 120;
        g.beginPath(); g.arc(hx, GY, 110, Math.PI, 0); g.fill();
      }
      g.fillStyle = '#8ACB78'; g.fillRect(0, GY, W, H - GY);
      g.fillStyle = '#6DB05E'; g.fillRect(0, GY, W, 12);
      g.fillStyle = 'rgba(255,255,255,.28)';
      for (var st2 = 0; st2 < 9; st2++) {
        var sx2 = ((st2 * 52 - (st.dist * 10)) % 52 + 52) % 52 + ((st2 * 2) % 4) * 4;
        g.fillRect(sx2 - 26, GY + 26 + (st2 % 3) * 16, 20, 4);
      }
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
      st.coins.forEach(function (c) {
        if (c.got) return;
        var r2 = 10 + Math.sin(rt.t * 6 + c.x * 0.1) * 1.5;
        coinIcon(g, c.x, c.y, r2);
      });
      if (st.inv <= 0 || Math.floor(rt.t * 12) % 2 === 0) drawPet(rt, petX, py + ph / 2, 58, 0);
      drawParts(rt);
      var prog = Math.min(1, st.dist / st.goal);
      g.fillStyle = 'rgba(255,255,255,.55)'; rr(g, 24, H - 44, W - 48, 12, 6); g.fill();
      g.fillStyle = '#2E9E6B'; rr(g, 24, H - 44, (W - 48) * prog, 12, 6); g.fill();
      text(g, Math.floor(st.dist) + ' m / ' + st.goal + ' m', W / 2, H - 24, 12, '#2E5A3E', 'center');
      rt.hud.right('<span class="gh-badge">' + '❤️'.repeat(Math.max(0, st.hearts)) + '</span><span class="gh-badge">💰 ' + st.coinsGot + '</span>');
    }
  };

  /* ============================================================
     GAME: TEMBAK (fps pseudo-3D) — 100 stage
     ============================================================ */
  var tembak = {
    init: function (rt) {
      var s = rt.stage;
      var lives = 3 + (s >= 60 ? 2 : 0);
      rt.st = {
        mons: [], kills: 0, need: 8 + Math.floor(s / 2.5), lives: lives, lives0: lives,
        spawn: 0, spawnRate: Math.max(0.45, 1.4 - s * 0.007),
        speed: 0.05 + s * 0.0011, ammo: 6, ammoMax: 6, reload: 0, flash: 0, hitFx: [],
        parts: [], shake: 0, horizon: rt.H * 0.34, cross: { x: rt.W / 2, y: rt.H * 0.62 }
      };
      rt.hud.sub('Kalahkan ' + rt.st.need + ' monster · ' + lives + ' nyawa');
      rt.hud.tip('Ketuk monster untuk menembak');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      var hz = st.horizon;
      st.flash = Math.max(0, st.flash - dt * 3);
      st.shake = Math.max(0, st.shake - dt * 3);
      if (st.reload > 0) { st.reload -= dt; if (st.reload <= 0) { st.ammo = st.ammoMax; sfx('check'); } }

      st.spawn -= dt;
      if (st.spawn <= 0 && st.kills < st.need) {
        st.mons.push({ wx: (Math.random() * 1.7 - 0.85), d: 0.02, wob: Math.random() * 6, kind: Math.floor(Math.random() * 3), r: 0.9 + Math.random() * 0.3 });
        st.spawn = st.spawnRate * (0.75 + Math.random() * 0.5);
      }
      function pos(m) {
        var size = 22 + m.d * 118 * m.r;
        return {
          x: W / 2 + m.wx * (26 + m.d * (W / 2 - 42)),
          y: hz + m.d * (H * 0.62 - hz) + m.d * 10,
          s: size
        };
      }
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
      if (inp.pressed) {
        if (st.reload > 0) { /* tunggu */ }
        else if (st.ammo <= 0) { st.reload = 0.9; sfx('tap'); }
        else {
          st.ammo--; st.flash = 0.5; sfx('send');
          var best = null, bestD = 9;
          /* urut dari monster TERDEKAT (d terbesar, digambar paling atas) supaya yang dikenai ketukan tangan anak */
          var order = st.mons.slice().sort(function (a, b) { return b.d - a.d; });
          for (var j = 0; j < order.length; j++) {
            var mm = order[j], pp = pos(mm);
            if (mm.d >= bestD) continue;
            if (Math.hypot(inp.x - pp.x, inp.y - pp.y) < pp.s * 0.62 + 6) { best = mm; bestD = mm.d; break; }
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
      if (inp.x || inp.y) {
        st.cross.x += (inp.x - st.cross.x) * Math.min(1, dt * 18);
        st.cross.y += (inp.y - st.cross.y) * Math.min(1, dt * 18);
      }
      for (var h = st.hitFx.length - 1; h >= 0; h--) { st.hitFx[h].t -= dt; if (st.hitFx[h].t <= 0) st.hitFx.splice(h, 1); }
      updParts(rt, dt);

      if (st.kills >= st.need) {
        var stars = st.lives >= st.lives0 ? 3 : (st.lives >= st.lives0 - 1 ? 2 : 1);
        rt.finish(true, stars, 'Bersih! ' + st.kills + ' monster dikalahkan dengan ' + st.lives + ' nyawa.');
        return;
      }

      var grd = g.createLinearGradient(0, 0, 0, hz + 40);
      grd.addColorStop(0, '#241A44'); grd.addColorStop(1, '#6B3FA0');
      g.fillStyle = grd; g.fillRect(0, 0, W, hz + 40);
      g.fillStyle = 'rgba(255,255,255,.6)';
      for (var s2 = 0; s2 < 24; s2++) g.fillRect((s2 * 73) % W, (s2 * 37) % (hz - 10), 2, 2);
      g.fillStyle = '#FFE9A8'; g.beginPath(); g.arc(W - 62, 66, 24, 0, 7); g.fill();
      g.fillStyle = '#6B3FA0'; g.beginPath(); g.arc(W - 72, 58, 20, 0, 7); g.fill();
      var sh = st.shake ? (Math.random() - 0.5) * 8 * st.shake : 0;
      g.save(); g.translate(sh, 0);
      var ggr = g.createLinearGradient(0, hz, 0, H);
      ggr.addColorStop(0, '#37285E'); ggr.addColorStop(1, '#1C1436');
      g.fillStyle = ggr; g.fillRect(-10, hz, W + 20, H - hz);
      g.strokeStyle = 'rgba(160,120,255,.25)'; g.lineWidth = 1.5;
      for (var l = 0; l < 9; l++) {
        var ly = hz + Math.pow((l + 1) / 9, 2) * (H - hz);
        g.beginPath(); g.moveTo(0, ly); g.lineTo(W, ly); g.stroke();
      }
      for (var l2 = -6; l2 <= 6; l2++) {
        g.beginPath(); g.moveTo(W / 2 + l2 * 14, hz); g.lineTo(W / 2 + l2 * 90, H); g.stroke();
      }
      var list = st.mons.slice().sort(function (a, b) { return a.d - b.d; });
      list.forEach(function (m) {
        var p = pos(m), sz = p.s, bob = Math.sin(m.wob) * sz * 0.05;
        g.save(); g.translate(p.x, p.y + bob);
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, sz * 0.52, sz * 0.44, sz * 0.14, 0, 0, 7); g.fill();
        var col = m.kind === 0 ? '#7BC96F' : (m.kind === 1 ? '#9B5DE5' : '#E4574C');
        var dcol = m.kind === 0 ? '#3E8F45' : (m.kind === 1 ? '#5B2E9E' : '#9E2F27');
        g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, sz * 0.44, sz * 0.5, 0, 0, 7); g.fill();
        g.strokeStyle = dcol; g.lineWidth = Math.max(2, sz * 0.03); g.stroke();
        g.fillStyle = dcol;
        g.beginPath(); g.moveTo(-sz * 0.3, -sz * 0.34); g.lineTo(-sz * 0.42, -sz * 0.68); g.lineTo(-sz * 0.12, -sz * 0.46); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(sz * 0.3, -sz * 0.34); g.lineTo(sz * 0.42, -sz * 0.68); g.lineTo(sz * 0.12, -sz * 0.46); g.closePath(); g.fill();
        g.fillStyle = '#fff';
        g.beginPath(); g.ellipse(-sz * 0.16, -sz * 0.1, sz * 0.11, sz * 0.12, 0, 0, 7); g.fill();
        g.beginPath(); g.ellipse(sz * 0.16, -sz * 0.1, sz * 0.11, sz * 0.12, 0, 0, 7); g.fill();
        g.fillStyle = '#221'; g.beginPath(); g.arc(-sz * 0.14, -sz * 0.08, sz * 0.055, 0, 7); g.arc(sz * 0.14, -sz * 0.08, sz * 0.055, 0, 7); g.fill();
        g.strokeStyle = dcol; g.lineWidth = Math.max(2, sz * 0.035);
        g.beginPath(); g.moveTo(-sz * 0.28, -sz * 0.24); g.lineTo(-sz * 0.06, -sz * 0.17); g.stroke();
        g.beginPath(); g.moveTo(sz * 0.28, -sz * 0.24); g.lineTo(sz * 0.06, -sz * 0.17); g.stroke();
        g.fillStyle = '#3B1B1B'; g.beginPath(); g.ellipse(0, sz * 0.2, sz * 0.2, sz * 0.1, 0, 0, 7); g.fill();
        g.fillStyle = '#fff';
        for (var t3 = -2; t3 <= 2; t3++) {
          g.beginPath(); g.moveTo(t3 * sz * 0.07 - sz * 0.03, sz * 0.14); g.lineTo(t3 * sz * 0.07, sz * 0.24); g.lineTo(t3 * sz * 0.07 + sz * 0.03, sz * 0.14); g.closePath(); g.fill();
        }
        g.restore();
      });
      st.hitFx.forEach(function (f) {
        g.strokeStyle = 'rgba(255,255,255,' + (f.t / 0.35) + ')'; g.lineWidth = 3;
        g.beginPath(); g.arc(f.x, f.y, f.r * (1.4 - f.t), 0, 7); g.stroke();
      });
      drawParts(rt);
      g.fillStyle = '#2B2F3A'; rr(g, W / 2 - 22, H - 118, 44, 130, 14); g.fill();
      g.fillStyle = '#1B1E26'; rr(g, W / 2 - 14, H - 150, 28, 60, 8); g.fill();
      g.fillStyle = '#4A5064'; rr(g, W / 2 - 30, H - 132, 60, 16, 8); g.fill();
      if (st.flash > 0.05 && st.lives > 0 && st.flash <= 0.5) {
        g.fillStyle = 'rgba(255,225,120,' + st.flash + ')';
        g.beginPath(); g.arc(W / 2, H - 156, 30 * st.flash + 10, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,' + (st.flash * 0.8) + ')';
        g.beginPath(); g.arc(W / 2, H - 156, 14 * st.flash + 4, 0, 7); g.fill();
      }
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2;
      var cr = st.cross;
      g.beginPath(); g.arc(cr.x, cr.y, 16, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(cr.x - 26, cr.y); g.lineTo(cr.x - 8, cr.y); g.moveTo(cr.x + 8, cr.y); g.lineTo(cr.x + 26, cr.y);
      g.moveTo(cr.x, cr.y - 26); g.lineTo(cr.x, cr.y - 8); g.moveTo(cr.x, cr.y + 8); g.lineTo(cr.x, cr.y + 26); g.stroke();
      g.restore();
      if (st.flash > 0.5) { g.fillStyle = 'rgba(228,87,76,' + (st.flash - 0.5) + ')'; g.fillRect(0, 0, W, H); }
      rt.hud.right('<span class="gh-badge">☠️ ' + st.kills + '/' + st.need + '</span><span class="gh-badge">' + '❤️'.repeat(Math.max(0, st.lives)) + '</span><span class="gh-badge">' + (st.reload > 0 ? '⏳' : '🔸' + st.ammo) + '</span>');
    }
  };

  window.TD_GAMES_REGISTER({ id: 'lari', name: 'Lari', emoji: '🏃', desc: 'Lompati batu dan burung sampai finish', color: '#2E9E6B' }, lari);
  window.TD_GAMES_REGISTER({ id: 'tembak', name: 'Tembak', emoji: '🔫', desc: 'Tembak monster yang mendekat', color: '#6B4EA8' }, tembak);
})();
