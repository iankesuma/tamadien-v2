/* Tamadien — hewan peliharaan: 6 karakter x 4 fase (telur → bayi → remaja → dewasa).
   Sprite SVG prosedural, deterministik dari (animalId, xp). */
(function () {
  'use strict';

  var ANIMALS = [
    { id: 'kucing',  name: 'Kucing',  main: '#F2B05E', light: '#FFE9C9', dark: '#B97A2E', belly: '#FFF6E8', cheek: '#F6A6A6' },
    { id: 'kelinci', name: 'Kelinci', main: '#F6EDE6', light: '#FFFFFF', dark: '#D9BCAA', belly: '#FFFFFF', cheek: '#F3A8B4' },
    { id: 'burung',  name: 'Burung',  main: '#5BB8E8', light: '#D6F0FF', dark: '#2A7FB5', belly: '#F3FBFF', cheek: '#F6A6A6' },
    { id: 'ikan',    name: 'Ikan',    main: '#5ED3B2', light: '#D9FBF0', dark: '#248F74', belly: '#EFFFFA', cheek: '#F6A6A6' },
    { id: 'beruang', name: 'Beruang', main: '#B98762', light: '#EBCDB0', dark: '#7A5436', belly: '#F5E3D1', cheek: '#E79191' },
    { id: 'rusa',    name: 'Rusa',    main: '#D9A066', light: '#FFF1DE', dark: '#8A5E33', belly: '#FFF7EC', cheek: '#F2A7A0' }
  ];

  var PHASES = [
    { id: 'telur',  name: 'Telur',  min: 0,   max: 50,  hint: 'Masih berupa telur. Kebaikan hari ini menghangatkannya.' },
    { id: 'bayi',   name: 'Bayi',   min: 50,  max: 150, hint: 'Telur menetas! Rawat ia dengan kegiatan baik setiap hari.' },
    { id: 'remaja', name: 'Remaja', min: 150, max: 400, hint: 'Si kecil tumbuh remaja. Terus semangat berbuat baik!' },
    { id: 'dewasa', name: 'Dewasa', min: 400, max: null, hint: 'Ia sudah dewasa dan gagah. Kebaikanmu menghiasi hidupnya.' }
  ];

  function animal(id) {
    for (var i = 0; i < ANIMALS.length; i++) if (ANIMALS[i].id === id) return ANIMALS[i];
    return ANIMALS[0];
  }

  function phaseIndex(xp) {
    var p = 0;
    for (var i = 0; i < PHASES.length; i++) if (xp >= PHASES[i].min) p = i;
    return p;
  }
  function phaseOf(xp) { return PHASES[phaseIndex(xp)]; }

  function phaseInfo(xp) {
    var i = phaseIndex(xp), ph = PHASES[i];
    if (ph.max == null) return { index: i, phase: ph, next: null, progress: 1, remaining: 0 };
    var span = ph.max - ph.min;
    return {
      index: i, phase: ph, next: PHASES[i + 1],
      progress: Math.max(0, Math.min(1, (xp - ph.min) / span)),
      remaining: Math.max(0, ph.max - xp)
    };
  }

  /* ---------- primitif gambar ---------- */
  function shadow(y) {
    return '<ellipse cx="80" cy="' + y + '" rx="46" ry="7" fill="#000" opacity=".08"/>';
  }
  function eye(cx, cy, r, style) {
    if (style === 'happy') {
      return '<path d="M' + (cx - r) + ' ' + cy + ' q' + r + ' ' + (-r * 1.15) + ' ' + (2 * r) + ' 0" stroke="#2B2B2B" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#2B2B2B"/>' +
           '<circle cx="' + (cx - r * 0.3) + '" cy="' + (cy - r * 0.35) + '" r="' + (r * 0.32) + '" fill="#fff"/>';
  }
  function smile(cx, cy, w) {
    return '<path d="M' + (cx - w / 2) + ' ' + cy + ' q' + w / 2 + ' ' + (w * 0.55) + ' ' + w + ' 0" stroke="#7A4A3A" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  }
  function cheeks(cx, cy, r, color) {
    return '<ellipse cx="' + (cx - r * 2.1) + '" cy="' + cy + '" rx="' + (r * 0.7) + '" ry="' + (r * 0.45) + '" fill="' + color + '" opacity=".55"/>' +
           '<ellipse cx="' + (cx + r * 2.1) + '" cy="' + cy + '" rx="' + (r * 0.7) + '" ry="' + (r * 0.45) + '" fill="' + color + '" opacity=".55"/>';
  }
  function crown(cx, cy) {
    return '<g class="pet-crown">' +
      '<path d="M' + (cx - 17) + ' ' + cy + ' l4 -14 l7 8 l6 -13 l6 13 l7 -8 l4 14 z" fill="#F6C445" stroke="#D99A17" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="' + (cx - 13) + '" cy="' + cy + '" r="2.6" fill="#E4574C"/>' +
      '<circle cx="' + cx + '" cy="' + (cy - 1) + '" r="2.8" fill="#3B82C4"/>' +
      '<circle cx="' + (cx + 13) + '" cy="' + cy + '" r="2.6" fill="#E4574C"/>' +
      '</g>';
  }
  function sparkles(strong) {
    var s = '<g class="pet-spark">';
    var pts = [[22, 46, 4], [138, 56, 3.4], [30, 96, 2.6], [132, 106, 3.8], [44, 30, 2.4], [120, 24, 2.8]];
    if (!strong) pts = pts.slice(0, 3);
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0], y = pts[i][1], r = pts[i][2];
      s += '<path d="M' + x + ' ' + (y - r) + ' L' + (x + r * 0.35) + ' ' + (y - r * 0.35) + ' L' + (x + r) + ' ' + y + ' L' + (x + r * 0.35) + ' ' + (y + r * 0.35) + ' L' + x + ' ' + (y + r) + ' L' + (x - r * 0.35) + ' ' + (y + r * 0.35) + ' L' + (x - r) + ' ' + y + ' L' + (x - r * 0.35) + ' ' + (y - r * 0.35) + ' Z" fill="' + (i % 2 ? '#FFD35C' : '#FFF1B8') + '"/>';
    }
    return s + '</g>';
  }

  /* ---------- fitur per hewan ---------- */
  function ears(a, hx, hy, hr, phase) {
    var s = '';
    if (a.id === 'kucing') {
      s += '<path d="M' + (hx - hr) + ' ' + (hy - hr * 0.45) + ' l' + (-hr * 0.15) + ' ' + (-hr * 0.95) + ' l' + (hr * 0.85) + ' ' + (hr * 0.45) + ' z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" stroke-linejoin="round"/>';
      s += '<path d="M' + (hx + hr) + ' ' + (hy - hr * 0.45) + ' l' + (hr * 0.15) + ' ' + (-hr * 0.95) + ' l' + (-hr * 0.85) + ' ' + (hr * 0.45) + ' z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" stroke-linejoin="round"/>';
      s += '<path d="M' + (hx - hr * 0.72) + ' ' + (hy - hr * 0.62) + ' l' + (hr * 0.06) + ' ' + (-hr * 0.36) + ' l' + (hr * 0.34) + ' ' + (hr * 0.2) + ' z" fill="' + a.belly + '"/>';
      s += '<path d="M' + (hx + hr * 0.72) + ' ' + (hy - hr * 0.62) + ' l' + (-hr * 0.06) + ' ' + (-hr * 0.36) + ' l' + (-hr * 0.34) + ' ' + (hr * 0.2) + ' z" fill="' + a.belly + '"/>';
    } else if (a.id === 'kelinci') {
      s += '<ellipse cx="' + (hx - hr * 0.45) + '" cy="' + (hy - hr * 1.5) + '" rx="' + (hr * 0.3) + '" ry="' + (hr * 1.05) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(-12 ' + (hx - hr * 0.45) + ' ' + (hy - hr * 1.1) + ')"/>';
      s += '<ellipse cx="' + (hx + hr * 0.45) + '" cy="' + (hy - hr * 1.5) + '" rx="' + (hr * 0.3) + '" ry="' + (hr * 1.05) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(12 ' + (hx + hr * 0.45) + ' ' + (hy - hr * 1.1) + ')"/>';
      s += '<ellipse cx="' + (hx - hr * 0.45) + '" cy="' + (hy - hr * 1.42) + '" rx="' + (hr * 0.13) + '" ry="' + (hr * 0.66) + '" fill="' + a.cheek + '" transform="rotate(-12 ' + (hx - hr * 0.45) + ' ' + (hy - hr * 1.1) + ')"/>';
      s += '<ellipse cx="' + (hx + hr * 0.45) + '" cy="' + (hy - hr * 1.42) + '" rx="' + (hr * 0.13) + '" ry="' + (hr * 0.66) + '" fill="' + a.cheek + '" transform="rotate(12 ' + (hx + hr * 0.45) + ' ' + (hy - hr * 1.1) + ')"/>';
    } else if (a.id === 'beruang') {
      s += '<circle cx="' + (hx - hr * 0.82) + '" cy="' + (hy - hr * 0.75) + '" r="' + (hr * 0.38) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
      s += '<circle cx="' + (hx + hr * 0.82) + '" cy="' + (hy - hr * 0.75) + '" r="' + (hr * 0.38) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
      s += '<circle cx="' + (hx - hr * 0.82) + '" cy="' + (hy - hr * 0.75) + '" r="' + (hr * 0.2) + '" fill="' + a.belly + '"/>';
      s += '<circle cx="' + (hx + hr * 0.82) + '" cy="' + (hy - hr * 0.75) + '" r="' + (hr * 0.2) + '" fill="' + a.belly + '"/>';
    } else if (a.id === 'rusa') {
      s += '<ellipse cx="' + (hx - hr * 0.86) + '" cy="' + (hy - hr * 0.5) + '" rx="' + (hr * 0.3) + '" ry="' + (hr * 0.5) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(-28 ' + (hx - hr * 0.86) + ' ' + (hy - hr * 0.5) + ')"/>';
      s += '<ellipse cx="' + (hx + hr * 0.86) + '" cy="' + (hy - hr * 0.5) + '" rx="' + (hr * 0.3) + '" ry="' + (hr * 0.5) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(28 ' + (hx + hr * 0.86) + ' ' + (hy - hr * 0.5) + ')"/>';
      if (phase >= 2) {
        var st = phase >= 3 ? 1 : 0.6;
        s += '<g stroke="#8A5E33" stroke-width="' + (3 * st) + '" fill="none" stroke-linecap="round">' +
          '<path d="M' + (hx - hr * 0.4) + ' ' + (hy - hr * 0.9) + ' l' + (-6 * st) + ' ' + (-13 * st) + ' m0 0 l' + (-8 * st) + ' ' + (-3 * st) + ' m0 0 l' + (-2 * st) + ' ' + (-8 * st) + '"/>' +
          '<path d="M' + (hx + hr * 0.4) + ' ' + (hy - hr * 0.9) + ' l' + (6 * st) + ' ' + (-13 * st) + ' m0 0 l' + (8 * st) + ' ' + (-3 * st) + ' m0 0 l' + (2 * st) + ' ' + (-8 * st) + '"/>' +
          '</g>';
      }
    } else if (a.id === 'burung') {
      s += '<path d="M' + (hx - 5) + ' ' + (hy - hr * 0.9) + ' q-4 -16 2 -20 q6 6 3 12 q6 -8 12 -2 q-4 8 -10 10 z" fill="' + a.dark + '"/>';
    }
    return s;
  }

  function tail(a, bx, by, phase) {
    if (a.id === 'kucing') {
      return '<path d="M' + (bx + 28) + ' ' + (by + 8) + ' q26 4 22 -24" stroke="' + a.main + '" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M' + (bx + 28) + ' ' + (by + 8) + ' q26 4 22 -24" stroke="' + a.dark + '" stroke-width="9" fill="none" stroke-linecap="round" opacity=".18"/>';
    }
    if (a.id === 'kelinci') {
      return '<circle cx="' + (bx + 32) + '" cy="' + (by + 12) + '" r="10" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="2"/>';
    }
    if (a.id === 'beruang') return '<circle cx="' + (bx + 30) + '" cy="' + (by + 12) + '" r="7" fill="' + a.dark + '"/>';
    if (a.id === 'rusa') return '<ellipse cx="' + (bx + 28) + '" cy="' + (by + 4) + '" rx="6" ry="9" fill="' + a.belly + '" stroke="' + a.dark + '" stroke-width="2"/>';
    if (a.id === 'burung') return '<path d="M' + (bx + 24) + ' ' + (by + 16) + ' l22 -6 l-8 14 l14 2 l-24 8 z" fill="' + a.dark + '"/>';
    if (a.id === 'ikan') return '<path d="M' + (bx + 26) + ' ' + (by + 6) + ' l26 -16 l-8 20 l10 14 z" fill="' + a.dark + '" opacity=".9"/>';
    return '';
  }

  function wings(a, bx, by, phase) {
    if (a.id === 'burung' || a.id === 'ikan') {
      var s = '<path d="M' + (bx - 26) + ' ' + (by - 8) + ' q-30 6 -34 28 q16 -4 24 2 z" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="2"/>';
      s += '<path d="M' + (bx + 26) + ' ' + (by - 8) + ' q30 6 34 28 q-16 -4 -24 2 z" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="2"/>';
      return s;
    }
    return '';
  }

  function bodyPattern(a, bx, by, rx, ry, phase) {
    if (a.id === 'kucing') {
      return '<path d="M' + (bx - rx * 0.5) + ' ' + (by - ry * 0.2) + ' q' + (rx * 0.5) + ' ' + (ry * 0.3) + ' ' + rx + ' 0" stroke="' + a.dark + '" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>';
    }
    if (a.id === 'rusa' && phase >= 2) {
      return '<circle cx="' + (bx - 12) + '" cy="' + (by - 4) + '" r="3" fill="' + a.belly + '"/><circle cx="' + (bx + 8) + '" cy="' + (by + 6) + '" r="3" fill="' + a.belly + '"/><circle cx="' + (bx + 16) + '" cy="' + (by - 10) + '" r="2.4" fill="' + a.belly + '"/>';
    }
    return '';
  }

  /* ---------- render per fase ---------- */
  function svgTelur(a, xp) {
    var near = xp >= 40;
    var s = '<svg class="pet-svg phase-telur" viewBox="0 0 160 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Telur ' + a.name + '">';
    s += shadow(162);
    s += '<g class="pet-wobble">';
    s += '<path d="M80 42 C104 42 122 86 122 116 C122 142 102 158 80 158 C58 158 38 142 38 116 C38 86 56 42 80 42 Z" fill="' + a.light + '" stroke="' + a.main + '" stroke-width="3.5"/>';
    s += '<ellipse cx="66" cy="72" rx="12" ry="18" fill="#fff" opacity=".65" transform="rotate(-18 66 72)"/>';
    s += '<circle cx="98" cy="84" r="9" fill="' + a.main + '" opacity=".85"/>';
    s += '<circle cx="62" cy="108" r="6" fill="' + a.main + '" opacity=".8"/>';
    s += '<circle cx="102" cy="118" r="7" fill="' + a.main + '" opacity=".7"/>';
    s += '<circle cx="72" cy="138" r="5" fill="' + a.main + '" opacity=".75"/>';
    s += '<circle cx="96" cy="144" r="4" fill="' + a.main + '" opacity=".6"/>';
    if (near) {
      s += '<path d="M80 50 l-8 16 l9 6 l-7 14 l8 6 m0 -22 l9 -8 m-9 8 l10 6" stroke="' + a.dark + '" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/>';
      s += '<path d="M56 120 l8 4 l-4 8 l9 2 m46 -24 l-8 5 l5 8" stroke="' + a.dark + '" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".6"/>';
    }
    s += '</g></svg>';
    return s;
  }

  function svgBayi(a) {
    var cx = 80, cy = 118, rx = 36, ry = 34, hx = 80, hy = 104, hr = 30;
    var s = '<svg class="pet-svg phase-bayi" viewBox="0 0 160 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bayi ' + a.name + '">';
    s += shadow(160);
    s += '<g class="pet-bob">';
    /* kaki */
    s += '<ellipse cx="64" cy="150" rx="12" ry="8" fill="' + a.dark + '"/>';
    s += '<ellipse cx="96" cy="150" rx="12" ry="8" fill="' + a.dark + '"/>';
    /* badan */
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + cx + '" cy="' + (cy + 10) + '" rx="' + (rx * 0.62) + '" ry="' + (ry * 0.58) + '" fill="' + a.belly + '"/>';
    s += tail(a, cx, cy, 1);
    s += ears(a, hx, hy, hr, 1);
    /* wajah */
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 6) + '" rx="24" ry="20" fill="' + a.light + '" opacity="0"/>';
    s += eye(cx - 13, cy - 8, 5.2) + eye(cx + 13, cy - 8, 5.2);
    s += cheeks(cx, cy - 1, 6, a.cheek);
    s += smile(cx, cy + 2, 12);
    if (a.id === 'burung') s += '<path d="M74 ' + (cy - 6) + ' l6 5 l6 -5 z" fill="#F2A93B"/>';
    if (a.id === 'ikan') s += '<path d="M76 ' + (cy - 14) + ' q4 -8 8 0" stroke="' + a.dark + '" stroke-width="2" fill="none"/>';
    s += bodyPattern(a, cx, cy, rx, ry, 1);
    s += '</g></svg>';
    return s;
  }

  function svgRemaja(a) {
    var hx = 80, hy = 74, hr = 27, bx = 80, by = 132, brx = 29, bry = 34;
    var s = '<svg class="pet-svg phase-remaja" viewBox="0 0 160 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Remaja ' + a.name + '">';
    s += shadow(168);
    s += '<g class="pet-bob">';
    s += tail(a, bx, by, 2);
    /* kaki */
    s += '<rect x="62" y="156" width="14" height="14" rx="6" fill="' + a.dark + '"/>';
    s += '<rect x="84" y="156" width="14" height="14" rx="6" fill="' + a.dark + '"/>';
    /* badan */
    s += '<ellipse cx="' + bx + '" cy="' + by + '" rx="' + brx + '" ry="' + bry + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + bx + '" cy="' + (by + 8) + '" rx="' + (brx * 0.62) + '" ry="' + (bry * 0.62) + '" fill="' + a.belly + '"/>';
    s += bodyPattern(a, bx, by, brx, bry, 2);
    /* tangan */
    s += '<ellipse cx="' + (bx - brx - 2) + '" cy="' + (by - 4) + '" rx="8" ry="13" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.5" transform="rotate(18 ' + (bx - brx) + ' ' + (by - 4) + ')"/>';
    s += '<ellipse cx="' + (bx + brx + 2) + '" cy="' + (by - 4) + '" rx="8" ry="13" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.5" transform="rotate(-18 ' + (bx + brx) + ' ' + (by - 4) + ')"/>';
    /* kepala */
    s += ears(a, hx, hy, hr, 2);
    s += '<circle cx="' + hx + '" cy="' + hy + '" r="' + hr + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + hx + '" cy="' + (hy + 8) + '" rx="17" ry="12" fill="' + a.belly + '"/>';
    s += eye(hx - 11, hy - 2, 4.6) + eye(hx + 11, hy - 2, 4.6);
    s += cheeks(hx, hy + 7, 5, a.cheek);
    s += smile(hx, hy + 9, 10);
    if (a.id === 'burung') s += '<path d="M73 ' + (hy + 2) + ' l7 6 l7 -6 z" fill="#F2A93B"/>';
    if (a.id === 'ikan') s += '<path d="M60 ' + (by - 10) + ' q-16 6 -12 22 q10 -8 16 -6 z" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="2"/>';
    /* syal remaja */
    s += '<path d="M' + (hx - 20) + ' ' + (hy + 24) + ' q20 9 40 0 l4 9 q-24 10 -48 0 z" fill="#E4574C"/>';
    s += '<path d="M' + (hx + 14) + ' ' + (hy + 30) + ' l12 4 l-3 15 l-9 -4 z" fill="#C8413A"/>';
    s += '</g></svg>';
    return s;
  }

  function svgDewasa(a) {
    var hx = 80, hy = 72, hr = 29, bx = 80, by = 132, brx = 34, bry = 38;
    var s = '<svg class="pet-svg phase-dewasa" viewBox="0 0 160 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Dewasa ' + a.name + '">';
    s += '<defs><radialGradient id="glow-' + a.id + '" cx="50%" cy="55%" r="55%"><stop offset="0%" stop-color="#FFE27A" stop-opacity=".55"/><stop offset="100%" stop-color="#FFE27A" stop-opacity="0"/></radialGradient></defs>';
    s += '<circle cx="80" cy="108" r="78" fill="url(#glow-' + a.id + ')"/>';
    s += shadow(170);
    s += sparkles(true);
    s += '<g class="pet-bob">';
    s += tail(a, bx, by, 3);
    s += wings(a, bx, by, 3);
    /* kaki */
    s += '<rect x="58" y="160" width="17" height="14" rx="7" fill="' + a.dark + '"/>';
    s += '<rect x="85" y="160" width="17" height="14" rx="7" fill="' + a.dark + '"/>';
    /* badan */
    s += '<ellipse cx="' + bx + '" cy="' + by + '" rx="' + brx + '" ry="' + bry + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + bx + '" cy="' + (by + 8) + '" rx="' + (brx * 0.64) + '" ry="' + (bry * 0.64) + '" fill="' + a.belly + '"/>';
    s += bodyPattern(a, bx, by, brx, bry, 3);
    /* tangan */
    s += '<ellipse cx="' + (bx - brx - 3) + '" cy="' + (by - 6) + '" rx="9" ry="15" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.5" transform="rotate(20 ' + (bx - brx) + ' ' + (by - 6) + ')"/>';
    s += '<ellipse cx="' + (bx + brx + 3) + '" cy="' + (by - 6) + '" rx="9" ry="15" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.5" transform="rotate(-20 ' + (bx + brx) + ' ' + (by - 6) + ')"/>';
    /* kepala */
    s += ears(a, hx, hy, hr, 3);
    s += '<circle cx="' + hx + '" cy="' + hy + '" r="' + hr + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + hx + '" cy="' + (hy + 8) + '" rx="18" ry="13" fill="' + a.belly + '"/>';
    s += eye(hx - 12, hy - 2, 5, 'happy') + eye(hx + 12, hy - 2, 5, 'happy');
    s += cheeks(hx, hy + 7, 5.5, a.cheek);
    s += smile(hx, hy + 8, 12);
    if (a.id === 'burung') s += '<path d="M72 ' + (hy + 2) + ' l8 7 l8 -7 z" fill="#F2A93B"/>';
    /* mahkota + selendang */
    s += crown(hx, hy - hr - 2);
    s += '<path d="M' + (hx - 22) + ' ' + (hy + 26) + ' q22 10 44 0 l5 10 q-27 11 -54 0 z" fill="#F6C445"/>';
    s += '<circle cx="' + hx + '" cy="' + (hy + 34) + '" r="5" fill="#E4574C"/>';
    s += '</g></svg>';
    return s;
  }

  function svg(animalId, xp) {
    var a = animal(animalId);
    var i = phaseIndex(xp);
    if (i === 0) return svgTelur(a, xp);
    if (i === 1) return svgBayi(a);
    if (i === 2) return svgRemaja(a);
    return svgDewasa(a);
  }

  window.TD_PET = {
    ANIMALS: ANIMALS,
    PHASES: PHASES,
    animal: animal,
    phaseOf: phaseOf,
    phaseIndex: phaseIndex,
    phaseInfo: phaseInfo,
    svg: svg
  };
})();
