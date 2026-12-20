/* Tamadien — Cloud Functions (Firebase Gen 2):
   1) laporan baru dari anak  → push ke HP orang tua
   2) laporan diputuskan       → push ke HP anak
   Deploy:  npm --prefix functions install && firebase deploy --only functions,firestore:rules */
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');

initializeApp();
const db = getFirestore();

async function tokensForRole(fid, role) {
  const snap = await db.collection(`families/${fid}/tokens`).where('role', '==', role).get();
  return snap.docs.map((d) => d.id).filter(Boolean);
}

async function sendToRole(fid, role, title, body, data) {
  const tokens = await tokensForRole(fid, role);
  if (!tokens.length) return;
  const res = await getMessaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    data: data || {},
    android: { priority: 'high', notification: { channelId: 'default' } }
  });
  const bad = [];
  res.responses.forEach((r, i) => {
    if (r.success) return;
    const code = (r.error && r.error.code) || '';
    if (code.includes('registration-token-not-registered') || code.includes('invalid-argument')) bad.push(tokens[i]);
  });
  await Promise.all(bad.map((t) => db.doc(`families/${fid}/tokens/${t}`).delete().catch(() => {})));
}

exports.onReportCreated = onDocumentCreated('families/{fid}/reports/{rid}', async (event) => {
  const r = (event.data && event.data.data()) || {};
  if (r.status !== 'pending') return;
  await sendToRole(
    event.params.fid,
    'parent',
    `Laporan baru dari ${r.childName || 'anak'}`,
    `${r.title} (+${r.points} poin) — buka Tamadien untuk konfirmasi`,
    { reportId: event.params.rid, type: 'report' }
  );
});

exports.onReportDecided = onDocumentUpdated('families/{fid}/reports/{rid}', async (event) => {
  const before = (event.data.before && event.data.before.data()) || {};
  const after = (event.data.after && event.data.after.data()) || {};
  if (before.status === after.status || after.status === 'pending') return;
  const ok = after.status === 'approved';
  await sendToRole(
    event.params.fid,
    'child',
    ok ? 'Disetujui! 🎉' : 'Belum disetujui',
    ok ? `${after.title} — +${after.points} poin untuk hewan peliharaanmu!` : `${after.title} belum disetujui. Coba lapor ulang ya.`,
    { reportId: event.params.rid, type: 'decision', status: after.status }
  );
});
