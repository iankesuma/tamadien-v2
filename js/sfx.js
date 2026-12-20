/* Tamadien — efek suara (Web Audio API, tanpa file audio).
   Semua nada disintesis: enak didengar, kecil, jalan offline di WebView Android. */
(function () {
  'use strict';

  var ctx = null;
  var unlocked = false;
  var master = 0.5;

  function ac() {
    if (!ctx) {
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      try { ctx = new A(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  /* satu nada: freq (Hz), mulai (detik), durasi (detik), bentuk gelombang, volume */
  function tone(freq, start, dur, type, vol) {
    var c = ac();
    if (!c) return;
    try {
      var t0 = c.currentTime + start;
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (vol || 0.2) * master), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  function slide(f1, f2, start, dur, type, vol) {
    var c = ac();
    if (!c) return;
    try {
      var t0 = c.currentTime + start;
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(f1, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (vol || 0.25) * master), t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  /* "tik" pendek berbasis noise untuk telur retak */
  function tick(start, vol) {
    var c = ac();
    if (!c) return;
    try {
      var t0 = c.currentTime + start;
      var len = Math.floor(c.sampleRate * 0.04);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      var src = c.createBufferSource(); src.buffer = buf;
      var g = c.createGain(); g.gain.value = (vol || 0.3) * master;
      var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 1.2;
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(t0);
    } catch (e) {}
  }

  function buzz(ms) {
    if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
  }

  var PLAYS = {
    /* tap ringan untuk navigasi / pilih */
    tap: function () { tone(700, 0, 0.05, 'sine', 0.1); },
    /* laporan terkirim (anak) */
    send: function () {
      slide(520, 900, 0, 0.16, 'triangle', 0.22);
      tone(1040, 0.15, 0.12, 'sine', 0.16);
      buzz(25);
    },
    /* laporan masuk (orang tua) */
    receive: function () {
      tone(880, 0, 0.12, 'sine', 0.22);
      tone(1175, 0.13, 0.18, 'sine', 0.22);
      buzz([30, 60, 30]);
    },
    /* disetujui — arpeggio naik */
    approve: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) tone(notes[i], i * 0.09, 0.22, 'triangle', 0.22);
      tone(1318.5, 0.42, 0.35, 'sine', 0.16);
      buzz([40, 50, 40]);
    },
    /* ditolak — dua nada turun, lembut */
    reject: function () {
      slide(392, 294, 0, 0.2, 'triangle', 0.2);
      slide(294, 220, 0.2, 0.28, 'triangle', 0.16);
      buzz(25);
    },
    /* koin / poin */
    coin: function () {
      tone(987.77, 0, 0.07, 'square', 0.12);
      tone(1318.51, 0.07, 0.18, 'square', 0.1);
    },
    /* fase baru — fanfare */
    levelup: function () {
      var n = [392, 523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < n.length; i++) tone(n[i], i * 0.11, 0.3, 'sawtooth', 0.12);
      tone(1567.98, 0.58, 0.5, 'sine', 0.18);
      tone(783.99, 0.58, 0.5, 'triangle', 0.16);
      buzz([50, 60, 50, 60, 80]);
    },
    /* pop kecil (modal, tambah anak, pilih hewan) */
    pop: function () {
      slide(420, 760, 0, 0.09, 'sine', 0.2);
      buzz(12);
    },
    /* diajak bermain — cicit riang */
    pet: function () {
      slide(660, 1180, 0, 0.13, 'sine', 0.2);
      tone(1320, 0.13, 0.1, 'sine', 0.16);
      tone(1480, 0.2, 0.12, 'triangle', 0.12);
      buzz(15);
    },
    /* menandai kegiatan selesai (centang) */
    check: function () {
      tone(659.25, 0, 0.08, 'sine', 0.16);
      tone(880, 0.08, 0.14, 'sine', 0.16);
    }
  };

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ac();
  }

  var SFX = {
    play: function (name) {
      try { if (PLAYS[name]) PLAYS[name](); } catch (e) {}
    },
    unlock: unlock,
    setVolume: function (v) { master = Math.max(0, Math.min(1, v)); }
  };

  if (typeof window !== 'undefined') {
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, unlock, { once: true, passive: true });
    });
  }
  window.TD_SFX = SFX;
})();
