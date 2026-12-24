/* Tamadien — util UI kecil (tanpa framework). */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* tanggal WIB (Asia/Jakarta) agar konsisten antara HP anak & orang tua */
  var dayFmt = null;
  try {
    dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
  } catch (e) { dayFmt = null; }
  function dayKey(d) {
    var x = d || new Date();
    if (dayFmt) { try { return dayFmt.format(x); } catch (e) {} }
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function fmtDate(ts) {
    var d = ts && ts.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date(ts || Date.now()));
    var now = new Date();
    var same = dayKey(d) === dayKey(now);
    var hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (same) return 'Hari ini, ' + hm;
    var y = new Date(now.getTime() - 86400000);
    if (dayKey(d) === dayKey(y)) return 'Kemarin, ' + hm;
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + hm;
  }
  function timeAgo(ts) {
    var d = ts && ts.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date(ts || Date.now()));
    var s = Math.max(0, (Date.now() - d.getTime()) / 1000);
    if (s < 60) return 'baru saja';
    if (s < 3600) return Math.floor(s / 60) + ' menit lalu';
    if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
    return Math.floor(s / 86400) + ' hari lalu';
  }

  var toastTimer = null;
  function toast(msg, kind) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 2600);
  }

  /* Modal / bottom sheet */
  var modalSeq = 0, activeConfirm = null;
  function modal(html, opts) {
    opts = opts || {};
    var root = $('#modal-root');
    /* modal baru menggantikan modal lama → pastikan confirm lama tidak menggantung */
    if (activeConfirm && !opts._keepConfirm) { var ac = activeConfirm; activeConfirm = null; ac(false); }
    if (root._tdOnClose) { var prevCb = root._tdOnClose; root._tdOnClose = null; try { prevCb(); } catch (e) {} }
    root._tdModalSeq = ++modalSeq;
    root.innerHTML = '<div class="modal-back" data-close="1"><div class="modal-card" role="dialog" aria-modal="true">' +
      (opts.title ? '<div class="modal-head"><h3>' + esc(opts.title) + '</h3><button class="iconbtn" data-close="1" aria-label="Tutup">✕</button></div>' : '') +
      '<div class="modal-body">' + html + '</div></div></div>';
    if (opts.full) root.querySelector('.modal-back').classList.add('full');
    root._tdOnClose = opts.onClose || null;
    root.querySelector('.modal-back').addEventListener('click', function (e) {
      if (e.target.dataset.close) closeModal();
    });
    if (opts.onOpen) opts.onOpen(root.querySelector('.modal-card'));
    return root;
  }
  function modalId() { var root = $('#modal-root'); return (root && root._tdModalSeq) || 0; }
  function closeModal() {
    var root = $('#modal-root');
    var cb = root && root._tdOnClose;
    if (root) { root._tdOnClose = null; root.innerHTML = ''; }
    if (activeConfirm) { var ac = activeConfirm; activeConfirm = null; ac(false); }
    if (cb) { try { cb(); } catch (e) {} }
  }
  function clearModals() {
    var root = $('#modal-root');
    if (root) { root._tdOnClose = null; root.innerHTML = ''; }
    if (activeConfirm) { var ac = activeConfirm; activeConfirm = null; ac(false); }
  }

  function confirmDialog(title, text, okLabel, cancelLabel) {
    return new Promise(function (resolve) {
      var done = false;
      function settle(v) { if (done) return; done = true; if (activeConfirm === settle) activeConfirm = null; resolve(v); }
      activeConfirm = settle;
      modal('<p class="modal-text">' + esc(text) + '</p>' +
        '<div class="modal-actions"><button class="btn btn-ghost" data-x="0">' + esc(cancelLabel || 'Batal') + '</button>' +
        '<button class="btn btn-primary" data-x="1">' + esc(okLabel || 'Ya') + '</button></div>', {
        title: title,
        _keepConfirm: true,
        onClose: function () { settle(false); },
        onOpen: function (card) {
          card.querySelectorAll('[data-x]').forEach(function (b) {
            b.addEventListener('click', function () {
              var v = b.dataset.x === '1';
              settle(v);
              closeModal();
            });
          });
        }
      });
    });
  }

  /* Kode anak 8 karakter, tanpa karakter ambigu (0/O/1/I/L). */
  var CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function genCode() {
    var out = '';
    if (window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint32Array(8);
      window.crypto.getRandomValues(arr);
      for (var i = 0; i < 8; i++) out += CODE_CHARS[arr[i] % CODE_CHARS.length];
    } else {
      for (var j = 0; j < 8; j++) out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return out;
  }

  function logoSVG(size) {
    var s = size || 28;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect width="64" height="64" rx="16" fill="#17312A"/>' +
      '<path d="M32 9 C43 9 51 27 51 39 C51 50 43 56 32 56 C21 56 13 50 13 39 C13 27 21 9 32 9 Z" fill="#EFE6D2"/>' +
      '<ellipse cx="26" cy="22" rx="5" ry="8" fill="#FFFDF7" opacity=".8" transform="rotate(-18 26 22)"/>' +
      '<circle cx="39" cy="30" r="4" fill="#D9A441"/>' +
      '<circle cx="25" cy="39" r="3" fill="#35C79C"/>' +
      '<circle cx="40" cy="45" r="3" fill="#D9A441"/>' +
      '</svg>';
  }

  function initials(name) {
    var s = String(name == null ? '' : name).trim();
    if (!s) return '?';
    var p = s.split(/\s+/);
    return ((p[0][0] || '') + (p[1] ? (p[1][0] || '') : '')).toUpperCase() || '?';
  }

  window.TD_UI = {
    $: $, $all: $all, esc: esc, dayKey: dayKey, fmtDate: fmtDate, timeAgo: timeAgo,
    toast: toast, modal: modal, closeModal: closeModal, clearModals: clearModals, confirmDialog: confirmDialog, modalId: modalId,
    genCode: genCode, logoSVG: logoSVG, initials: initials
  };
})();
