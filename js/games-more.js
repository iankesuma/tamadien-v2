/* Tamadien — Arena Game (otak & ketangkasan): Puzzle, Ingat, Susun, Kuis, Pancing.
   Dimuat setelah games.js & games-arcade.js. 100 stage per game. */
(function () {
  'use strict';
  var U = window.TD_GAMES._util;
  var sfx = U.sfx, esc = U.esc, clear = U.clear, text = U.text, rr = U.rr, heart = U.heart;
  var parts = U.parts, updParts = U.updParts, drawParts = U.drawParts, drawPet = U.drawPet, fmtTime = U.fmtTime;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ============================================================
     PUZZLE — geser keping gambar hewan (3x3 → 4x4 → 5x5)
     ============================================================ */
  var puzzle = {
    init: function (rt) {
      var s = rt.stage;
      var n = s <= 35 ? 3 : (s <= 75 ? 4 : 5);
      var tiles = [];
      for (var i = 0; i < n * n; i++) tiles.push(i);
      /* acak dengan langkah sah dari posisi selesai */
      var blank = n * n - 1;
      var steps = 60 * n;
      var prev = -1;
      for (var k = 0; k < steps; k++) {
        var r = Math.floor(blank / n), c = blank % n;
        var cand = [];
        if (r > 0) cand.push(blank - n);
        if (r < n - 1) cand.push(blank + n);
        if (c > 0) cand.push(blank - 1);
        if (c < n - 1) cand.push(blank + 1);
        var pick = cand[Math.floor(Math.random() * cand.length)];
        if (pick === prev) pick = cand[Math.floor(Math.random() * cand.length)];
        prev = blank;
        var tmp = tiles[blank]; tiles[blank] = tiles[pick]; tiles[pick] = tmp;
        blank = pick;
      }
      /* (jarang) bila hasil acak kebetulan sudah tersusun, lakukan SATU langkah sah dari ruang kosong
         (jangan menukar dua keping — itu merusak paritas dan membuat papan mustahil diselesaikan) */
      if (this.isSolved(tiles, n)) {
        var bl = tiles.indexOf(n * n - 1);
        var br0 = Math.floor(bl / n), bc0 = bl % n;
        var nb = br0 > 0 ? bl - n : (br0 < n - 1 ? bl + n : (bc0 > 0 ? bl - 1 : bl + 1));
        var t2 = tiles[bl]; tiles[bl] = tiles[nb]; tiles[nb] = t2;
      }
      rt.st = {
        n: n, tiles: tiles, moves: 0, limit: n * n * 8 + s * 2, parts: [], sel: -1, winT: 0
      };
      rt.hud.sub('Susun ' + (n * n - 1) + ' keping gambar ' + window.TD_PET.animal(window.TD_GAMES._state().animalId).name);
      rt.hud.tip('Ketuk keping di sebelah ruang kosong');
    },
    isSolved: function (tiles, n) {
      for (var i = 0; i < n * n; i++) if (tiles[i] !== i) return false;
      return true;
    },
    board: function (rt) {
      var W = rt.W, H = rt.H, st = rt.st;
      var size = Math.min(W - 36, H - 210);
      var x0 = (W - size) / 2, y0 = 108 + Math.max(0, (H - 210 - size) / 2) - 10;
      return { x0: x0, y0: y0, size: size, cell: size / st.n };
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      var n = st.n, b = this.board(rt);
      var blank = st.tiles.indexOf(n * n - 1);

      if (st.winT > 0) {
        st.winT -= dt;
        if (st.winT <= 0) {
          var ratio = st.moves / st.limit;
          var stars = ratio <= 0.55 ? 3 : (ratio <= 0.8 ? 2 : 1);
          rt.finish(true, stars, 'Gambar tersusun dalam ' + st.moves + ' langkah!');
          return;
        }
      }

      if (inp.pressed && st.winT <= 0) {
        var c = Math.floor((inp.x - b.x0) / b.cell), r = Math.floor((inp.y - b.y0) / b.cell);
        if (c >= 0 && c < n && r >= 0 && r < n) {
          var idx = r * n + c;
          var br = Math.floor(blank / n), bc = blank % n;
          if ((r === br && Math.abs(c - bc) === 1) || (c === bc && Math.abs(r - br) === 1)) {
            var tmp = st.tiles[idx]; st.tiles[idx] = st.tiles[blank]; st.tiles[blank] = tmp;
            st.moves++;
            sfx('tap');
            parts(rt, b.x0 + (c + 0.5) * b.cell, b.y0 + (r + 0.5) * b.cell, '#FFFFFF', 3);
            if (this.isSolved(st.tiles, n)) { st.winT = 0.45; sfx('approve'); }
            else if (st.moves >= st.limit) { rt.finish(false, 0, 'Langkah habis (' + st.limit + '). Coba lagi!'); return; }
          }
        }
      }
      updParts(rt, dt);

      /* gambar */
      clear(rt, '#FDEBD3', '#FFF9EF');
      /* papan */
      g.fillStyle = 'rgba(0,0,0,.08)'; rr(g, b.x0 - 6, b.y0 - 6, b.size + 12, b.size + 12, 16); g.fill();
      g.fillStyle = '#E8D5BC'; rr(g, b.x0 - 4, b.y0 - 4, b.size + 8, b.size + 8, 14); g.fill();
      var img = rt.picImg || rt.petImg;
      /* render keping ke canvas luar (clip + drawImage gambar SVG bermasalah di sebagian GPU),
         lalu tempel sebagai bitmap biasa ke canvas utama */
      if (!st.tex || st.texN !== n || st.texImg !== img) {
        st.tex = [];
        st.texN = n; st.texImg = img;
        var TS = 64 * n; /* resolusi tile 3x3=192 .. 5x5=320 (dulu 150*n → 25 kanvas 750² ≈ 56 MB per stage) */
        var iw = img ? (img.naturalWidth || 160) : 160;
        var ih = img ? (img.naturalHeight || 180) : 180;
        /* gambar SVG → canvas 1:1 dulu: drawImage SVG dgn skala sering gagal diam-diam di WebView */
        var baseC = document.createElement('canvas');
        baseC.width = iw; baseC.height = ih;
        if (img) { try { baseC.getContext('2d').drawImage(img, 0, 0); } catch (e) {} }
        var srcImg = img ? baseC : null;
        for (var tq = 0; tq < n * n; tq++) {
          var tc = document.createElement('canvas');
          tc.width = TS; tc.height = TS;
          var tg = tc.getContext('2d');
          var tr = Math.floor(tq / n), tcol = tq % n;
          var tb = tg.createLinearGradient(0, 0, TS, TS);
          tb.addColorStop(0, (tr + tcol) % 2 === 0 ? '#FFF3E2' : '#FFE8D2');
          tb.addColorStop(1, (tr + tcol) % 2 === 0 ? '#FFE8D2' : '#FFF3E2');
          tg.fillStyle = tb; tg.fillRect(0, 0, TS, TS);
          if (srcImg) {
            var cx0 = iw * 0.10, cy0 = ih * 0.16, cwid = iw * 0.80, chgt = ih * 0.80;
            tg.drawImage(srcImg, cx0 + tcol * cwid / n, cy0 + tr * chgt / n, cwid / n, chgt / n, 0, 0, TS, TS);
          } else {
            tg.fillStyle = '#F2B05E'; tg.fillRect(0, 0, TS, TS);
            tg.fillStyle = '#fff'; tg.font = '800 ' + (TS * 0.4) + 'px system-ui'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
            tg.fillText(String(tq + 1), TS / 2, TS / 2);
          }
          st.tex.push(tc);
        }
      }
      for (var i = 0; i < n * n; i++) {
        var val = st.tiles[i];
        var rr2 = Math.floor(i / n), cc = i % n;
        var x = b.x0 + cc * b.cell, y = b.y0 + rr2 * b.cell;
        var pad = Math.max(1.5, b.cell * 0.035);
        if (val === n * n - 1) {
          g.fillStyle = 'rgba(0,0,0,.10)'; rr(g, x + pad, y + pad, b.cell - pad * 2, b.cell - pad * 2, 8); g.fill();
          continue;
        }
        g.drawImage(st.tex[val], x + pad, y + pad, b.cell - pad * 2, b.cell - pad * 2);
        g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.5;
        rr(g, x + pad, y + pad, b.cell - pad * 2, b.cell - pad * 2, 8); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.5;
        rr(g, x + pad, y + pad, b.cell - pad * 2, b.cell - pad * 2, 8); g.stroke();
      }
      drawParts(rt);
      /* panel bawah */
      g.fillStyle = 'rgba(255,255,255,.9)'; rr(g, 20, H - 84, W - 40, 60, 18); g.fill();
      var left = Math.max(0, st.limit - st.moves);
      text(g, 'Langkah: ' + st.moves, 34, H - 62, 14, '#5C4A33', 'left');
      text(g, 'Sisa: ' + left, W - 34, H - 62, 14, left <= 8 ? '#C8413A' : '#5C4A33', 'right');
      g.fillStyle = 'rgba(0,0,0,.12)'; rr(g, 34, H - 44, W - 68, 9, 5); g.fill();
      g.fillStyle = left <= 8 ? '#E4574C' : '#D9792E'; rr(g, 34, H - 44, (W - 68) * (left / st.limit), 9, 5); g.fill();
      rt.hud.right('<span class="gh-badge">🧩 ' + n + '×' + n + '</span>');
    }
  };

  /* ============================================================
     INGAT — memory match (4..12 pasang)
     ============================================================ */
  var MEM_EMOJI = ['🐱', '🐶', '🦊', '🐼', '🐵', '🦁', '🐸', '🐢', '🦋', '🐝', '🍎', '🍌', '🍇', '🌻', '⭐', '🚀'];
  var ingat = {
    init: function (rt) {
      var s = rt.stage;
      var pairs = Math.min(12, 4 + Math.floor(s / 9));
      var pool = shuffle(MEM_EMOJI.slice()).slice(0, pairs);
      var deck = pool.concat(pool).map(function (e) { return { e: e, open: false, done: false }; });
      shuffle(deck);
      rt.st = {
        pairs: pairs, deck: deck, sel: [], lock: 0, matched: 0, wrong: 0,
        left: Math.max(25, 32 + pairs * 9 - s * 0.15), total: 32 + pairs * 9 - s * 0.15, parts: [], cols: pairs <= 6 ? 4 : 4
      };
      rt.st.cols = deck.length <= 16 ? 4 : 6;
      rt.hud.sub('Temukan ' + pairs + ' pasang kartu');
      rt.hud.tip('Ketuk 2 kartu untuk mencocokkan');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      st.left -= dt;
      if (st.lock > 0) {
        st.lock -= dt;
        if (st.lock <= 0) {
          var a = st.deck[st.sel[0]], b = st.deck[st.sel[1]];
          if (a && b && a.e === b.e) { a.done = b.done = true; st.matched++; sfx('approve'); }
          else { if (a) a.open = false; if (b) b.open = false; st.wrong++; sfx('reject'); }
          st.sel = [];
        }
      }
      /* cek menang SEBELUM cek waktu habis: pasangan terakhir di detik terakhir tetap dihitung menang */
      if (st.matched >= st.pairs) {
        var ratio = Math.max(0, st.left) / st.total;
        var stars = ratio > 0.45 && st.wrong <= st.pairs ? 3 : (ratio > 0.22 ? 2 : 1);
        rt.finish(true, stars, 'Semua ' + st.pairs + ' pasang kartu ditemukan!');
        return;
      }
      if (st.left <= 0) { rt.finish(false, 0, 'Waktu habis! Kamu menemukan ' + st.matched + ' dari ' + st.pairs + ' pasang.'); return; }

      var cols = st.cols, rows = Math.ceil(st.deck.length / cols);
      var top = 130, bottom = H - 110;
      var gap = 8;
      var cw = Math.min((W - 36 - gap * (cols - 1)) / cols, (bottom - top - gap * (rows - 1)) / rows * 0.86);
      var chh = cw * 1.22;
      var gx0 = (W - (cols * cw + (cols - 1) * gap)) / 2;
      var gy0 = top + ((bottom - top) - (rows * chh + (rows - 1) * gap)) / 2;

      if (inp.pressed && st.lock <= 0 && st.sel.length < 2) {
        for (var i = 0; i < st.deck.length; i++) {
          var c = i % cols, r = Math.floor(i / cols);
          var x = gx0 + c * (cw + gap), y = gy0 + r * (chh + gap);
          if (inp.x >= x && inp.x <= x + cw && inp.y >= y && inp.y <= y + chh) {
            var card = st.deck[i];
            if (card.done || card.open || st.sel.indexOf(i) >= 0) break;
            card.open = true; st.sel.push(i); sfx('tap');
            if (st.sel.length === 2) {
              var a = st.deck[st.sel[0]], b = st.deck[st.sel[1]];
              if (a.e === b.e) {
                a.done = b.done = true; st.matched++; st.sel = []; sfx('approve');
                parts(rt, x + cw / 2, y + chh / 2, '#F6C445', 6);
              } else st.lock = 0.75;
            }
            break;
          }
        }
      }
      updParts(rt, dt);

      clear(rt, '#CDEFF8', '#F2FBF7');
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(60, 62, 24, 0, 7); g.arc(86, 56, 18, 0, 7); g.fill();
      for (var k = 0; k < st.deck.length; k++) {
        var card2 = st.deck[k];
        var cc = k % cols, rr3 = Math.floor(k / cols);
        var cx = gx0 + cc * (cw + gap), cy = gy0 + rr3 * (chh + gap);
        g.save();
        if (card2.done) g.globalAlpha = 0.45;
        if (card2.open || card2.done) {
          g.fillStyle = '#FFFFFF'; rr(g, cx, cy, cw, chh, 12); g.fill();
          g.strokeStyle = '#2C8FA8'; g.lineWidth = 3; g.stroke();
          g.font = Math.round(cw * 0.6) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(card2.e, cx + cw / 2, cy + chh / 2 + 2);
        } else {
          g.fillStyle = '#2C8FA8'; rr(g, cx, cy, cw, chh, 12); g.fill();
          g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, cx + 4, cy + 4, cw - 8, chh * 0.42, 9); g.fill();
          g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '800 ' + Math.round(cw * 0.42) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('?', cx + cw / 2, cy + chh / 2 + 1);
        }
        g.restore();
      }
      drawParts(rt);
      g.fillStyle = 'rgba(255,255,255,.88)'; rr(g, 20, H - 84, W - 40, 60, 18); g.fill();
      text(g, '🃏 ' + st.matched + ' / ' + st.pairs + ' pasang', 34, H - 60, 14, '#1E5265', 'left');
      text(g, '⏱️ ' + fmtTime(st.left), W - 34, H - 60, 15, st.left < 8 ? '#C8413A' : '#1E5265', 'right');
      g.fillStyle = 'rgba(0,0,0,.12)'; rr(g, 34, H - 44, W - 68, 9, 5); g.fill();
      g.fillStyle = '#2C8FA8'; rr(g, 34, H - 44, (W - 68) * Math.min(1, st.left / st.total), 9, 5); g.fill();
      rt.hud.right('<span class="gh-badge">❤️ ' + st.wrong + '</span>');
    }
  };

  /* ============================================================
     SUSUN — tumpuk balok, hapus baris (goal baris per stage)
     ============================================================ */
  var SHAPES = [
    [[1, 1, 1, 1]],
    [[1, 1], [1, 1]],
    [[0, 1, 0], [1, 1, 1]],
    [[0, 1, 1], [1, 1, 0]],
    [[1, 1, 0], [0, 1, 1]],
    [[1, 0, 0], [1, 1, 1]],
    [[0, 0, 1], [1, 1, 1]]
  ];
  var SHAPE_COL = ['#3BC9DB', '#F6C445', '#B197FC', '#51CF66', '#FF8787', '#4DABF7', '#FFA94D'];
  function rotM(m) {
    var r = m.length, c = m[0].length, out = [];
    for (var i = 0; i < c; i++) { out.push([]); for (var j = r - 1; j >= 0; j--) out[i].push(m[j][i]); }
    return out;
  }
  var susun = {
    init: function (rt) {
      var s = rt.stage;
      var cols = 8, rows = 14;
      var W = rt.W, H = rt.H;
      /* papan mulai di y=150 & berakhir sebelum baris tombol (H-104), agar strip NEXT + progres di atasnya tidak menimpa papan */
      var cell = Math.floor(Math.min((W - 28) / cols, (H - 150 - 104) / rows));
      var boardW = cell * cols;
      rt.st = {
        cols: cols, rows: rows, cell: cell, bx: (W - boardW) / 2, by: 150,
        grid: (function () { var g2 = []; for (var r = 0; r < rows; r++) { g2.push([]); for (var c = 0; c < cols; c++) g2[r].push(0); } return g2; })(),
        need: 5 + Math.floor(s / 4), lines: 0, dropT: 0, dropMax: Math.max(0.14, 0.55 - s * 0.004),
        piece: null, next: null, parts: [], maxH: 0, fast: false, overT: 0, buttons: []
      };
      this.spawn(rt);
      rt.hud.sub('Hapus ' + rt.st.need + ' baris penuh');
      rt.hud.tip('◀ ⟳ ▶ geser/putar · ⬇ jatuhkan');
    },
    shape: function () {
      var k = Math.floor(Math.random() * SHAPES.length);
      return { m: SHAPES[k].map(function (r) { return r.slice(); }), col: SHAPE_COL[k] };
    },
    spawn: function (rt) {
      var st = rt.st;
      var p = st.next || this.shape();
      st.next = this.shape();
      st.piece = { m: p.m, col: p.col, x: Math.floor((st.cols - p.m[0].length) / 2), y: 0 };
      /* blok baru tidak bertumpuk → batalkan hitungan game-over lama (bisa pulih dengan menghapus baris) */
      st.overT = this.collide(st, st.piece, 0, 0) ? 1.2 : 0;
    },
    collide: function (st, piece, dx, dy, m) {
      var mat = m || piece.m;
      for (var r = 0; r < mat.length; r++) {
        for (var c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          var nx = piece.x + c + dx, ny = piece.y + r + dy;
          if (nx < 0 || nx >= st.cols || ny >= st.rows) return true;
          if (ny >= 0 && st.grid[ny][nx]) return true;
        }
      }
      return false;
    },
    merge: function (st, rt) {
      var p = st.piece;
      if (!p) return;
      for (var r = 0; r < p.m.length; r++) for (var c = 0; c < p.m[r].length; c++) {
        if (p.m[r][c] && p.y + r >= 0) st.grid[p.y + r][p.x + c] = p.col;
      }
      /* hapus baris penuh */
      var cleared = 0;
      for (var row = st.rows - 1; row >= 0; row--) {
        if (st.grid[row].every(function (v) { return v; })) {
          st.grid.splice(row, 1);
          st.grid.unshift(Array(st.cols).fill(0));
          cleared++;
        }
      }
      if (cleared) { st.lines += cleared; sfx('coin'); }
      /* tinggi tumpukan */
      var h = 0;
      for (var rr4 = 0; rr4 < st.rows; rr4++) { if (st.grid[rr4].some(function (v) { return v; })) { h = st.rows - rr4; break; } }
      if (h > st.maxH) st.maxH = h;
      st.piece = null;
      this.spawn(rt);
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      var cell = st.cell, bx = st.bx, by = st.by, cols = st.cols, rows = st.rows;

      /* tombol kontrol */
      var bw = (W - 40 - 24) / 4, bh = 58, byy = H - 96;
      var labels = ['◀', '⟳', '▶', '⬇'];
      st.buttons = [];
      for (var i = 0; i < 4; i++) st.buttons.push({ x: 20 + i * (bw + 8), y: byy, w: bw, h: bh, label: labels[i] });

      if (inp.pressed) {
        var hit = -1;
        for (var j = 0; j < 4; j++) {
          var b = st.buttons[j];
          if (inp.x >= b.x && inp.x <= b.x + b.w && inp.y >= b.y && inp.y <= b.y + b.h) hit = j;
        }
        if (hit >= 0 && st.piece) {
          if (hit === 0 && !this.collide(st, st.piece, -1, 0)) { st.piece.x--; sfx('tap'); }
          if (hit === 1) {
            var m2 = rotM(st.piece.m);
            if (!this.collide(st, st.piece, 0, 0, m2)) st.piece.m = m2;
            sfx('tap');
          }
          if (hit === 2 && !this.collide(st, st.piece, 1, 0)) { st.piece.x++; sfx('tap'); }
          if (hit === 3) {
            while (!this.collide(st, st.piece, 0, 1)) { st.piece.y++; st.dropT = 0; }
            this.merge(st, rt);
          }
        }
      }

      if (st.overT > 0) {
        st.overT -= dt;
        if (st.overT <= 0) { rt.finish(false, 0, 'Balok menumpuk terlalu tinggi. Hapus ' + st.lines + ' baris.'); return; }
      } else if (st.piece) {
        st.dropT += dt;
        if (st.dropT >= st.dropMax) {
          st.dropT = 0;
          if (!this.collide(st, st.piece, 0, 1)) st.piece.y++;
          else this.merge(st, rt);
        }
      }
      updParts(rt, dt);

      if (st.lines >= st.need) {
        var stars = st.maxH <= Math.floor(rows * 0.45) ? 3 : (st.maxH <= Math.floor(rows * 0.72) ? 2 : 1);
        var bonus = Math.floor(st.lines - st.need);
        rt.finish(true, stars, st.need + ' baris bersih! Tumpukan tertinggi ' + st.maxH + ' baris.');
        return;
      }
      if (st.overT > 0) {
        /* menggambar layar game over ditunda: lanjut gambar */
      }

      /* gambar */
      clear(rt, '#211A3B', '#3A2B63');
      g.fillStyle = 'rgba(255,255,255,.35)';
      for (var s2 = 0; s2 < 18; s2++) g.fillRect((s2 * 61) % W, (s2 * 43) % 80, 2, 2);
      /* papan */
      g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, bx - 6, by - 6, cell * cols + 12, cell * rows + 12, 12); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1;
      for (var r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(bx, by + r * cell); g.lineTo(bx + cols * cell, by + r * cell); g.stroke(); }
      for (var c = 0; c <= cols; c++) { g.beginPath(); g.moveTo(bx + c * cell, by); g.lineTo(bx + c * cell, by + rows * cell); g.stroke(); }
      /* grid terisi */
      for (var rr5 = 0; rr5 < rows; rr5++) for (var cc2 = 0; cc2 < cols; cc2++) {
        var val = st.grid[rr5][cc2];
        if (!val) continue;
        g.fillStyle = val; rr(g, bx + cc2 * cell + 1, by + rr5 * cell + 1, cell - 2, cell - 2, Math.max(3, cell * 0.18)); g.fill();
        g.fillStyle = 'rgba(255,255,255,.28)'; rr(g, bx + cc2 * cell + 3, by + rr5 * cell + 3, cell - 6, cell * 0.28, 3); g.fill();
      }
      /* bayangan & keping aktif */
      if (st.piece) {
        var gy = st.piece.y;
        while (!this.collide(st, st.piece, 0, gy - st.piece.y + 1)) gy++;
        g.globalAlpha = 0.22;
        this.drawPiece(g, st, st.piece.m, st.piece.x, gy, st.piece.col, false);
        g.globalAlpha = 1;
        this.drawPiece(g, st, st.piece.m, st.piece.x, st.piece.y, st.piece.col, true);
        /* keping berikutnya (kiri atas, strip di atas papan) */
        g.fillStyle = 'rgba(255,255,255,.1)'; rr(g, 14, 100, 74, 46, 12); g.fill();
        text(g, 'NEXT', 22, 109, 9, 'rgba(255,255,255,.7)', 'left');
        var nx0 = 24, ny0 = 117;
        for (var nr = 0; nr < st.next.m.length; nr++) for (var nc = 0; nc < st.next.m[nr].length; nc++) {
          if (!st.next.m[nr][nc]) continue;
          g.fillStyle = st.next.col; rr(g, nx0 + nc * 10, ny0 + nr * 10, 9, 9, 2); g.fill();
        }
      }
      /* tombol */
      st.buttons.forEach(function (bt) {
        g.fillStyle = 'rgba(255,255,255,.92)'; rr(g, bt.x, bt.y, bt.w, bt.h, 16); g.fill();
        g.fillStyle = '#2B1F52'; g.font = '800 22px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(bt.label, bt.x + bt.w / 2, bt.y + bt.h / 2 + 1);
      });
      /* HUD progres baris (strip atas, di kanan kotak NEXT) */
      g.fillStyle = 'rgba(255,255,255,.14)'; rr(g, 96, 128, W - 112, 10, 5); g.fill();
      g.fillStyle = '#F6C445'; rr(g, 96, 128, (W - 112) * Math.min(1, st.lines / st.need), 10, 5); g.fill();
      text(g, 'Baris ' + st.lines + '/' + st.need, 96, 114, 11, 'rgba(255,255,255,.85)', 'left');
      drawParts(rt);
      rt.hud.right('<span class="gh-badge">🧱 ' + st.lines + '/' + st.need + '</span>');
    },
    drawPiece: function (g, st, m, px, py, col, solid) {
      var cell = st.cell, bx = st.bx, by = st.by;
      for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        var x = bx + (px + c) * cell, y = by + (py + r) * cell;
        g.fillStyle = solid ? col : '#FFFFFF';
        rr(g, x + 1, y + 1, cell - 2, cell - 2, Math.max(3, cell * 0.18)); g.fill();
        if (solid) { g.fillStyle = 'rgba(255,255,255,.28)'; rr(g, x + 3, y + 3, cell - 6, cell * 0.28, 3); g.fill(); }
      }
    }
  };

  /* ============================================================
     KUIS — pertanyaan pilihan ganda (makin banyak & makin cepat)
     ============================================================ */
  var BANK = [
    ['Berapa jumlah rakaat sholat Subuh?', ['2 rakaat', '3 rakaat', '4 rakaat', '5 rakaat'], 0],
    ['Kitab suci umat Islam adalah…', ['Al-Qur\'an', 'Injil', 'Taurat', 'Zabur'], 0],
    ['Siapa nabi terakhir?', ['Nabi Muhammad ﷺ', 'Nabi Isa', 'Nabi Musa', 'Nabi Ibrahim'], 0],
    ['Berapa jumlah rukun Islam?', ['5', '4', '6', '3'], 0],
    ['Berapa jumlah rukun iman?', ['6', '5', '4', '7'], 0],
    ['Siapa malaikat yang menyampaikan wahyu?', ['Jibril', 'Mikail', 'Israfil', 'Izrail'], 0],
    ['Bulan puasa umat Islam adalah…', ['Ramadhan', 'Syawal', 'Rajab', 'Safar'], 0],
    ['Sholat wajib yang jumlahnya 4 rakaat adalah…', ['Dzuhur', 'Subuh', 'Maghrib', 'Witir'], 0],
    ['Arah kiblat sholat adalah…', ['Ka\'bah di Makkah', 'Madinah', 'Yerusalem', 'Masjid Nabawi'], 0],
    ['Bunyi kalimat syahadat diawali dengan…', ['Asyhadu', 'Bismillah', 'Alhamdulillah', 'Subhanallah'], 0],
    ['Nabi yang membangun kapal besar adalah…', ['Nabi Nuh', 'Nabi Musa', 'Nabi Yunus', 'Nabi Daud'], 0],
    ['Nabi yang pernah ditelan ikan besar adalah…', ['Nabi Yunus', 'Nabi Yusuf', 'Nabi Ayub', 'Nabi Hud'], 0],
    ['Siapa yang mengumandangkan adzan pertama kali?', ['Bilal bin Rabah', 'Abu Bakar', 'Umar', 'Ali'], 0],
    ['Berapa jumlah huruf hijaiyah?', ['28', '26', '30', '32'], 0],
    ['Surat pertama dalam Al-Qur\'an adalah…', ['Al-Fatihah', 'Al-Baqarah', 'An-Nas', 'Al-Ikhlas'], 0],
    ['Surat terpanjang dalam Al-Qur\'an adalah…', ['Al-Baqarah', 'Ali Imran', 'An-Nisa', 'Al-Maidah'], 0],
    ['Berapa jumlah juz dalam Al-Qur\'an?', ['30', '20', '40', '25'], 0],
    ['Puasa dimulai saat…', ['Fajar (imsak)', 'Tengah malam', 'Pagi hari', 'Siang hari'], 0],
    ['Zakat fitrah dibayarkan sebelum…', ['Sholat Idul Fitri', 'Ramadhan', 'Awal puasa', 'Maghrib'], 0],
    ['Hari raya umat Islam setelah Ramadhan adalah…', ['Idul Fitri', 'Idul Adha', 'Isra Miraj', 'Maulid'], 0],
    ['Siapa khalifah pertama setelah Nabi Muhammad ﷺ?', ['Abu Bakar Ash-Shiddiq', 'Umar bin Khattab', 'Utsman bin Affan', 'Ali bin Abi Thalib'], 0],
    ['Berapa rakaat sholat Maghrib?', ['3', '2', '4', '5'], 0],
    ['Malaikat yang mencatat amal baik adalah…', ['Raqib', 'Atid', 'Munkar', 'Nakir'], 0],
    ['Doa sebelum makan diawali dengan…', ['Bismillah', 'Alhamdulillah', 'Astaghfirullah', 'Subhanallah'], 0],
    ['2 + 7 = ?', ['9', '8', '10', '7'], 0],
    ['15 - 6 = ?', ['9', '8', '10', '11'], 0],
    ['6 × 4 = ?', ['24', '20', '28', '22'], 0],
    ['36 ÷ 6 = ?', ['6', '5', '7', '8'], 0],
    ['Berapa sisi pada persegi?', ['4', '3', '5', '6'], 0],
    ['Berapa sudut pada segitiga?', ['3', '4', '2', '5'], 0],
    ['1 jam sama dengan…', ['60 menit', '30 menit', '100 menit', '50 menit'], 0],
    ['Hasil dari 25 + 38 = ?', ['63', '53', '64', '62'], 0],
    ['Bilangan ganjil berikutnya setelah 7 adalah…', ['9', '8', '10', '11'], 0],
    ['Setengah dari 48 adalah…', ['24', '22', '26', '20'], 0],
    ['Planet terdekat dengan Matahari adalah…', ['Merkurius', 'Venus', 'Bumi', 'Mars'], 0],
    ['Hewan yang bernafas dengan insang adalah…', ['Ikan', 'Kucing', 'Ayam', 'Katak dewasa'], 0],
    ['Bagian tumbuhan yang menyerap air adalah…', ['Akar', 'Daun', 'Bunga', 'Buah'], 0],
    [' Es yang dipanaskan akan menjadi…', ['Air', 'Batu', 'Kayu', 'Api'], 0],
    ['Berapa jumlah kaki serangga?', ['6', '4', '8', '10'], 0],
    ['Ibu kota Indonesia adalah…', ['Jakarta', 'Bandung', 'Surabaya', 'Medan'], 0],
    ['Lambang negara Indonesia adalah…', ['Garuda Pancasila', 'Harimau', 'Merpati', 'Banteng'], 0],
    ['Siapa proklamator kemerdekaan Indonesia bersama Soekarno?', ['Mohammad Hatta', 'Soeharto', 'Pattimura', 'Imam Bonjol'], 0],
    ['Pantun berasal dari bahasa…', ['Melayu', 'Jawa', 'Sunda', 'Bali'], 0],
    ['Bahasa Inggris dari "buku" adalah…', ['Book', 'Boek', 'Buck', 'Bike'], 0],
    ['Bahasa Inggris dari "merah" adalah…', ['Red', 'Blue', 'Green', 'Yellow'], 0],
    ['Bahasa Arab dari "air" adalah…', ['Ma\' (ماء)', 'Kitab', 'Bait', 'Bab'], 0],
    ['Bahasa Arab dari "pintu" adalah…', ['Bab (باب)', 'Bait', 'Kursi', 'Qalam'], 0],
    ['Bangun datar dengan semua sisi sama panjang adalah…', ['Persegi', 'Persegi panjang', 'Trapesium', 'Layang-layang'], 0],
    ['Jika 3 pensil harganya Rp 3.000, harga 1 pensil…', ['Rp 1.000', 'Rp 2.000', 'Rp 500', 'Rp 3.000'], 0],
    ['Sikap jujur termasuk akhlak…', ['Terpuji', 'Tercela', 'Biasa', 'Buruk'], 0],
    ['Membantu teman termasuk perilaku…', ['Baik', 'Buruk', 'Biasa', 'Salah'], 0]
  ];

  var kuis = {
    init: function (rt) {
      var s = rt.stage;
      var bank = shuffle(BANK.slice());
      var qn = Math.min(bank.length, 6 + Math.floor(s / 6));
      var qs = bank.slice(0, qn).map(function (q) {
        var opts = q[1].map(function (o, i) { return { t: o, ok: i === q[2] }; });
        shuffle(opts);
        return { q: q[0], opts: opts };
      });
      rt.st = {
        qs: qs, idx: 0, hearts: 3 + (s >= 60 ? 1 : 0), hearts0: 3 + (s >= 60 ? 1 : 0),
        perQ: Math.max(5, 12 - s * 0.05), left: Math.max(5, 12 - s * 0.05), lock: 0, picked: -1, parts: [],
        rects: []
      };
      rt.hud.sub(qn + ' pertanyaan · ' + rt.st.hearts + ' nyawa');
      rt.hud.tip('Ketuk jawaban yang benar sebelum waktu habis');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      if (st.idx >= st.qs.length) {
        var stars = st.hearts >= st.hearts0 ? 3 : (st.hearts >= st.hearts0 - 1 ? 2 : 1);
        rt.finish(true, stars, 'Semua ' + st.qs.length + ' pertanyaan selesai!');
        return;
      }
      var cur = st.qs[st.idx];
      st.left -= dt;
      if (st.lock > 0) {
        st.lock -= dt;
        if (st.lock <= 0) {
          if (st.correct) st.idx++;
          else if (st.hearts <= 0) { rt.finish(false, 0, 'Nyawa habis di pertanyaan ' + (st.idx + 1) + '.'); return; }
          st.picked = -1;
          st.left = st.perQ;
        }
      } else if (st.left <= 0) {
        st.hearts--; st.picked = -2; st.correct = false; st.lock = 0.7; sfx('reject');
        if (st.hearts <= 0) { rt.finish(false, 0, 'Nyawa habis di pertanyaan ' + (st.idx + 1) + '.'); return; }
      }
      /* susun kotak jawaban */
      var top = 214, hgt = 74, gap = 12;
      st.rects = [];
      for (var i = 0; i < 4; i++) st.rects.push({ x: 20, y: top + i * (hgt + gap), w: W - 40, h: hgt });
      if (inp.pressed && st.lock <= 0 && st.picked < 0) {
        for (var k = 0; k < 4; k++) {
          var rc = st.rects[k];
          if (inp.x >= rc.x && inp.x <= rc.x + rc.w && inp.y >= rc.y && inp.y <= rc.y + rc.h) {
            st.picked = k;
            st.correct = cur.opts[k].ok;
            st.lock = 0.7;
            if (st.correct) sfx('approve'); else { st.hearts--; sfx('reject'); }
            break;
          }
        }
      }
      updParts(rt, dt);

      clear(rt, '#FFF1DA', '#FFF9EF');
      /* kartu pertanyaan (diturunkan agar tidak tertutup tip di y 74..103) */
      g.fillStyle = 'rgba(0,0,0,.08)'; rr(g, 16, 116, W - 32, 76, 18); g.fill();
      g.fillStyle = '#FFFFFF'; rr(g, 20, 112, W - 40, 76, 18); g.fill();
      g.fillStyle = '#C8413A'; g.font = '800 11px system-ui'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText('PERTANYAAN ' + (st.idx + 1) + ' / ' + st.qs.length, 36, 130);
      /* teks pertanyaan (bisa 2 baris) */
      g.fillStyle = '#2B2020'; g.textAlign = 'center';
      var words = String(cur.q).trim().split(' '), lines = [''], size = 17;
      g.font = '800 ' + size + 'px system-ui';
      words.forEach(function (w) {
        var test = (lines[lines.length - 1] + ' ' + w).trim();
        if (g.measureText(test).width > W - 76 && lines.length < 2) lines.push(w);
        else lines[lines.length - 1] = test;
      });
      lines.forEach(function (ln, li) { g.fillText(ln, W / 2, 158 + li * 22); });
      /* timer */
      var tw = (W - 40) * Math.max(0, st.left / st.perQ);
      g.fillStyle = 'rgba(0,0,0,.10)'; rr(g, 20, 198, W - 40, 8, 4); g.fill();
      g.fillStyle = st.left < 3 ? '#E4574C' : '#C8413A'; rr(g, 20, 198, tw, 8, 4); g.fill();

      for (var j = 0; j < 4; j++) {
        var r2 = st.rects[j], o = cur.opts[j];
        var bg = '#FFFFFF', border = '#E8D5C2', tc = '#33242A';
        if (st.picked === j) {
          if (o.ok) { bg = '#DFF6E6'; border = '#2E9E6B'; tc = '#175C3C'; }
          else { bg = '#FDE2DF'; border = '#C8413A'; tc = '#8E241D'; }
        } else if (st.picked >= 0 && o.ok) { border = '#2E9E6B'; }
        g.fillStyle = 'rgba(0,0,0,.07)'; rr(g, r2.x, r2.y + 3, r2.w, r2.h, 16); g.fill();
        g.fillStyle = bg; rr(g, r2.x, r2.y, r2.w, r2.h, 16); g.fill();
        g.strokeStyle = border; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = border; g.beginPath(); g.arc(r2.x + 34, r2.y + r2.h / 2, 16, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.font = '800 14px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('ABCD'[j], r2.x + 34, r2.y + r2.h / 2 + 1);
        g.fillStyle = tc; g.font = '700 15px system-ui'; g.textAlign = 'left';
        var optT = String(o.t), maxW = r2.w - 74;
        g.font = '700 15px system-ui';
        if (g.measureText(optT).width > maxW) { g.font = '700 13px system-ui'; }
        g.fillText(optT, r2.x + 62, r2.y + r2.h / 2 + 1);
      }
      drawParts(rt);
      rt.hud.right('<span class="gh-badge">' + '❤️'.repeat(Math.max(0, st.hearts)) + '</span>');
    }
  };

  /* ============================================================
     PANCING — tangkap ikan yang berenang (makin cepat)
     ============================================================ */
  var FISH = ['🐟', '🐠', '🐡', '🦐', '🦑', '🐙'];
  var pancing = {
    init: function (rt) {
      var s = rt.stage;
      rt.st = {
        fish: [], need: 6 + Math.floor(s / 3), caught: 0, left: 42 + s * 0.25, total: 42 + s * 0.25,
        speed: 42 + s * 1.05, spawn: 0, spawnRate: Math.max(0.3, 0.8 - s * 0.004), parts: [], flash: 0, rod: 0
      };
      rt.hud.sub('Tangkap ' + rt.st.need + ' ikan');
      rt.hud.tip('Ketuk ikan yang berenang lewat');
    },
    update: function (rt, dt) {
      var g = rt.g, W = rt.W, H = rt.H, st = rt.st, inp = rt.inp;
      st.left -= dt;
      if (st.flash > 0) st.flash -= dt;

      st.spawn -= dt;
      if (st.spawn <= 0) {
        var dir = Math.random() < 0.5 ? 1 : -1;
        st.fish.push({
          x: dir > 0 ? -40 : W + 40, y: 176 + Math.random() * Math.max(20, H - 380), dir: dir,
          sp: st.speed * (0.75 + Math.random() * 0.6), e: FISH[Math.floor(Math.random() * FISH.length)],
          size: 30 + Math.random() * 16, wob: Math.random() * 6
        });
        st.spawn = st.spawnRate * (0.7 + Math.random() * 0.6);
      }
      for (var i = st.fish.length - 1; i >= 0; i--) {
        var f = st.fish[i];
        f.x += f.dir * f.sp * dt;
        f.wob += dt * 6;
        if (f.x < -70 || f.x > W + 70) st.fish.splice(i, 1);
      }
      if (inp.pressed) {
        st.rod = 1;
        var hit = null;
        for (var j = st.fish.length - 1; j >= 0; j--) {
          var ff = st.fish[j];
          if (Math.hypot(inp.x - ff.x, inp.y - ff.y) < ff.size * 0.62 + 6) { hit = ff; break; }
        }
        if (hit) {
          st.caught++; st.flash = 0.4;
          parts(rt, hit.x, hit.y, '#F6C445', 12);
          sfx('coin');
          st.fish.splice(st.fish.indexOf(hit), 1);
        } else sfx('tap');
      }
      updParts(rt, dt);

      if (st.caught >= st.need) {
        var ratio = Math.max(0, st.left) / st.total;
        var stars = ratio > 0.4 ? 3 : (ratio > 0.18 ? 2 : 1);
        rt.finish(true, stars, 'Tangkap ' + st.caught + ' ikan dengan sisa waktu ' + Math.max(0, Math.ceil(st.left)) + ' detik!');
        return;
      }
      if (st.left <= 0) { rt.finish(false, 0, 'Waktu habis! Kamu menangkap ' + st.caught + ' ikan.'); return; }

      /* latar */
      var grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#8FD9F5'); grd.addColorStop(0.35, '#3F9FD0'); grd.addColorStop(1, '#1B5C8A');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.16)';
      for (var w = 0; w < 5; w++) {
        var wy = 100 + w * 96;
        g.beginPath(); g.moveTo(0, wy);
        for (var x = 0; x <= W; x += 30) g.lineTo(x, wy + Math.sin(x * 0.04 + rt.t * 1.6 + w) * 7);
        g.lineTo(W, wy + 30); g.lineTo(0, wy + 30); g.closePath(); g.fill();
      }
      /* gelembung */
      g.fillStyle = 'rgba(255,255,255,.25)';
      for (var bb = 0; bb < 14; bb++) {
        var bx = (bb * 47) % W, by = H - ((rt.t * 24 + bb * 53) % (H - 60));
        g.beginPath(); g.arc(bx, by, 2 + (bb % 3), 0, 7); g.fill();
      }
      /* ikan */
      st.fish.forEach(function (f) {
        g.save();
        g.translate(f.x, f.y + Math.sin(f.wob) * 4);
        if (f.dir > 0) g.scale(-1, 1);
        g.font = Math.round(f.size) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(f.e, 0, 0);
        g.restore();
      });
      drawParts(rt);
      if (st.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + st.flash + ')'; g.fillRect(0, 0, W, H); }
      /* pemancing di bawah */
      g.fillStyle = '#8B5E3C'; rr(g, 0, H - 96, W, 96, 0); g.fill();
      g.fillStyle = '#6E4526'; rr(g, 0, H - 96, W, 12, 0); g.fill();
      drawPet(rt, 64, H - 54, 64, 0);
      g.strokeStyle = '#3B2818'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(96, H - 70); g.lineTo(150, H - 128); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(150, H - 128); g.lineTo(150, H - 128 + 26 + st.rod * 8); g.stroke();
      st.rod = Math.max(0, st.rod - dt * 3);
      /* HUD bawah (di bawah area tip) */
      g.fillStyle = 'rgba(255,255,255,.9)'; rr(g, 20, 112, W - 40, 46, 14); g.fill();
      text(g, '🎣 ' + st.caught + ' / ' + st.need, 34, 135, 15, '#124760', 'left');
      text(g, '⏱️ ' + fmtTime(Math.max(0, st.left)), W - 34, 135, 15, st.left < 8 ? '#C8413A' : '#124760', 'right');
      rt.hud.right('<span class="gh-badge">🐟 ' + st.caught + '/' + st.need + '</span>');
    }
  };

  window.TD_GAMES_REGISTER({ id: 'puzzle', name: 'Puzzle', emoji: '🧩', desc: 'Geser keping sampai gambar tersusun', color: '#D06A2E' }, puzzle);
  window.TD_GAMES_REGISTER({ id: 'ingat', name: 'Ingat', emoji: '🃏', desc: 'Cari pasangan kartu yang sama', color: '#2C8FA8' }, ingat);
  window.TD_GAMES_REGISTER({ id: 'susun', name: 'Susun', emoji: '🧱', desc: 'Susun balok, hapus baris penuh', color: '#9B5DE5' }, susun);
  window.TD_GAMES_REGISTER({ id: 'kuis', name: 'Kuis', emoji: '❓', desc: 'Jawab pertanyaan seru sebelum waktu habis', color: '#C8413A' }, kuis);
  window.TD_GAMES_REGISTER({ id: 'pancing', name: 'Pancing', emoji: '🎣', desc: 'Tangkap ikan yang berenang lewat', color: '#2F7FA8' }, pancing);
})();
