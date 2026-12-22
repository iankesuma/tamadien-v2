/* Tamadien — Cloud Functions (Firebase Gen 2):
   1) laporan baru dari anak  → push ke HP orang tua
   2) laporan diputuskan       → push ke HP anak YANG BERSANGKUTAN (difilter uid)
   Deploy:  npm --prefix functions install && firebase deploy --only functions,firestore:rules */
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');

initializeApp();
const db = getFirestore();

async function tokensForRole(fid, role, uid) {
  const snap = await db.collection(`families/${fid}/tokens`).where('role', '==', role).get();
  return snap.docs
    .filter((d) => !uid || d.data().uid === uid)
    .map((d) => d.id)
    .filter(Boolean);
}

const CHUNK = 500;              /* sendEachForMulticast maksimum 500 token per panggilan */
const DEAD_CODES = ['registration-token-not-registered', 'invalid-registration-token', 'invalid-argument', 'mismatch-sender'];

async function sendToRole(fid, role, title, body, data, uid) {
  let tokens = await tokensForRole(fid, role, uid);
  if (!tokens.length) return;
  const bad = [];
  for (let i = 0; i < tokens.length; i += CHUNK) {
    const part = tokens.slice(i, i + CHUNK);
    let res;
    try {
      res = await getMessaging().sendEachForMulticast({
        tokens: part,
        notification: { title, body },
        data: data || {},
        android: { priority: 'high', notification: { channelId: 'default' } }
      });
    } catch (e) {
      console.error('push gagal (sementara?)', fid, role, e && e.message);
      continue;                 /* error kirim massal jangan menghapus token */
    }
    res.responses.forEach((r, j) => {
      if (r.success) return;
      const code = (r.error && r.error.code) || '';
      if (DEAD_CODES.some((d) => code.includes(d))) bad.push(part[j]);
      else console.warn('push gagal', code, fid);
    });
  }
  await Promise.all(bad.map((t) => db.doc(`families/${fid}/tokens/${t}`).delete().catch(() => {})));
}

/* ---- debounce per batchId: 1 laporan batch (anak centang banyak) = 1 push ----
   Handler MENUNGGU (await) sampai flush selesai supaya instance Gen2 tidak dibekukan
   sebelum timer jalan; tiap pemanggil menerima promise yang selesai setelah flush. */
const pendingReports = new Map();   // key -> { fid, kind, items:[], timer, waiters:[] }
const FLUSH_MS = 2800;

function schedule(fid, key, kind, item) {
  const k = `${fid}|${kind}|${key}`;
  let g = pendingReports.get(k);
  if (!g) { g = { fid, kind, items: [], timer: null, waiters: [] }; pendingReports.set(k, g); }
  g.items.push(item);
  if (g.timer) clearTimeout(g.timer);
  const p = new Promise((resolve) => g.waiters.push(resolve));
  g.timer = setTimeout(() => {
    pendingReports.delete(k);
    const waiters = g.waiters;
    flush(g)
      .catch((e) => console.error('flush gagal', e && e.message || e))
      .then(() => waiters.forEach((w) => w(true)));
  }, FLUSH_MS);
  return p;
}

async function flush(g) {
  const first = g.items[0];
  const n = g.items.length;
  const total = g.items.reduce((a, x) => a + (Number(x.points) || 0), 0);
  if (g.kind === 'report') {
    const title = n === 1 ? `Laporan baru dari ${first.childName || 'anak'}` : `📩 ${n} laporan dari ${first.childName || 'anak'}`;
    const body = n === 1 ? `${first.title} (+${first.points} poin)` : `Total +${total} poin menunggu konfirmasimu — buka Tamadien`;
    await sendToRole(g.fid, 'parent', title, body, { type: 'report', batchId: first.batchId || '', count: String(n) });
    return;
  }
  /* keputusan: kelompokkan per anak supaya hanya HP anak itu yang menerima */
  const byChild = new Map();
  g.items.forEach((x) => {
    const cid = x.childId || '';
    if (!byChild.has(cid)) byChild.set(cid, []);
    byChild.get(cid).push(x);
  });
  for (const [cid, items] of byChild) {
    const ok = items.filter((x) => x.status === 'approved');
    const no = items.filter((x) => x.status !== 'approved');
    if (ok.length) {
      const okTotal = ok.reduce((a, x) => a + (Number(x.points) || 0), 0);
      const body = ok.length === 1 ? `${ok[0].title} — +${ok[0].points} poin` : `${ok.length} kegiatan disetujui — +${okTotal} poin`;
      await sendToRole(g.fid, 'child', 'Disetujui! 🎉', `${body} untuk hewan peliharaanmu!`, { type: 'decision', status: 'approved', count: String(ok.length) }, cid || undefined);
    }
    if (no.length) {
      const body = no.length === 1 ? `${no[0].title} belum disetujui. Coba lapor ulang ya.` : `${no.length} laporan belum disetujui. Coba lapor ulang ya.`;
      await sendToRole(g.fid, 'child', 'Belum disetujui', body, { type: 'decision', status: 'rejected', count: String(no.length) }, cid || undefined);
    }
  }
}

exports.onReportCreated = onDocumentCreated('families/{fid}/reports/{rid}', async (event) => {
  const r = (event.data && event.data.data()) || {};
  if (r.status !== 'pending') return;
  // kunci = batchId; laporan tanpa batchId memakai id-nya sendiri
  await schedule(event.params.fid, r.batchId || event.params.rid, 'report', { ...r, points: Number(r.points) || 0 });
});

exports.onReportDecided = onDocumentUpdated('families/{fid}/reports/{rid}', async (event) => {
  const before = (event.data.before && event.data.before.data()) || {};
  const after = (event.data.after && event.data.after.data()) || {};
  if (before.status === after.status || after.status === 'pending') return;
  await schedule(event.params.fid, after.batchId || `dec-${event.params.rid}`, 'decision', {
    title: after.title, points: Number(after.points) || 0, status: after.status, childId: after.childId || ''
  });
});
