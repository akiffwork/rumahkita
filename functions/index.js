// Phone notifications (every family, Lite and Plus), same as the household app:
//   choreAssigned  a chore given to someone (newFor) pushes to that person's phones.
//   noteAdded      a new note pushes to the person it is for, or everyone else in the home.
// Phones save their push token in households/<h>/tokens/<token> {member, email}.
//
// Rumah Kita Plus payments through ToyyibPay.
//   plusCheckout  (callable)  an owner or co-admin asks to pay; we make a ToyyibPay bill and return its page.
//   plusPaid      (HTTPS)     ToyyibPay calls this after payment. We ask ToyyibPay again to be sure it was paid,
//                             then turn the household to Plus until plusUntil (adding to any time already paid).
//   plusExpire    (daily)     paid homes whose plusUntil has passed go back to Lite.
// Settings come from functions/.env (TOYYIBPAY_BASE, TOYYIBPAY_CATEGORY, APP_URL) plus TOYYIBPAY_SECRET,
// which the deploy workflow adds from the GitHub secret of the same name.
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
admin.initializeApp();
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const db = admin.firestore();

const REGION = 'asia-southeast1';
const PRICES = { month: { sen: 500, months: 1, label: '1 month' }, year: { sen: 4900, months: 12, label: '1 year' } };
const cfg = () => ({
  base: (process.env.TOYYIBPAY_BASE || 'https://dev.toyyibpay.com').replace(/\/$/, ''),
  category: process.env.TOYYIBPAY_CATEGORY || '',
  secret: process.env.TOYYIBPAY_SECRET || '',
  app: process.env.APP_URL || 'https://akiffwork.github.io/rumahkita/',
});

async function tp(path, fields){ const c = cfg();
  const r = await fetch(c.base + '/index.php/api/' + path, { method: 'POST', body: new URLSearchParams({ userSecretKey: c.secret, ...fields }) });
  const t = await r.text(); try { return JSON.parse(t); } catch (e) { console.error('ToyyibPay', path, r.status, t.slice(0, 300));
    throw new functions.https.HttpsError('unavailable', 'Could not start the payment (ToyyibPay: ' + (t.trim().slice(0, 120) || 'HTTP ' + r.status) + ').'); } }

function addMonths(fromMs, n){ const d = new Date(fromMs); const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); return d.getTime(); }

exports.plusCheckout = functions.region(REGION).https.onCall(async (data, ctx) => {
  const email = ctx.auth && ctx.auth.token.email_verified && String(ctx.auth.token.email || '').toLowerCase();
  if (!email) throw new functions.https.HttpsError('unauthenticated', 'Sign in first.');
  const term = PRICES[data && data.term] ? data.term : 'month', price = PRICES[term], c = cfg();
  if (!c.secret || !c.category) throw new functions.https.HttpsError('failed-precondition', 'Payments are not set up yet.');
  const hid = String(data && data.household || '');
  const hs = hid && await db.doc('households/' + hid).get();
  if (!hs || !hs.exists) throw new functions.https.HttpsError('not-found', 'Household not found.');
  const h = hs.data();
  if (!(h.admins || []).includes(email)) throw new functions.https.HttpsError('permission-denied', 'Only the owner or a co-admin can pay.');
  const ref = db.collection('payments').doc();
  const res = await tp('createBill', {
    categoryCode: c.category,
    billName: 'Rumah Kita Plus',
    billDescription: ('Plus for ' + (h.name || 'your home') + ', ' + price.label).slice(0, 100),
    billPriceSetting: '1', billPayorInfo: '0', billAmount: String(price.sen),
    billReturnUrl: c.app + '?paid=' + ref.id,
    billCallbackUrl: `https://${REGION}-${process.env.GCLOUD_PROJECT}.cloudfunctions.net/plusPaid`,
    billExternalReferenceNo: ref.id, billPaymentChannel: '2',
  });
  const code = Array.isArray(res) && res[0] && res[0].BillCode;
  if (!code) { console.error('createBill', JSON.stringify(res).slice(0, 300));
    throw new functions.https.HttpsError('unavailable', 'Could not start the payment (ToyyibPay: ' + JSON.stringify(res).slice(0, 120) + ').'); }
  await ref.set({ household: hid, term, sen: price.sen, billCode: code, by: email, status: 'pending', at: FieldValue.serverTimestamp() });
  return { url: c.base + '/' + code, id: ref.id };
});

// Marks a payment paid (once) after checking with ToyyibPay, and extends the household's Plus.
async function settle(payId){
  const ref = db.doc('payments/' + payId); const p = await ref.get();
  if (!p.exists) return 'unknown';
  const pay = p.data(); if (pay.status === 'paid') return 'already';
  const tx = await tp('getBillTransactions', { billCode: pay.billCode, billpaymentStatus: '1' }).catch(() => []);
  const ok = Array.isArray(tx) && tx.find(t => String(t.billpaymentStatus) === '1' && Math.round(Number(t.billpaymentAmount) * 100) >= pay.sen);
  if (!ok) return 'not-paid';
  return db.runTransaction(async t => {
    const again = await t.get(ref); if (again.data().status === 'paid') return 'already';
    const hRef = db.doc('households/' + pay.household); const hs = await t.get(hRef); if (!hs.exists) return 'no-home';
    const now = Date.now(), cur = hs.data().plusUntil ? hs.data().plusUntil.toMillis() : 0;
    const until = addMonths(Math.max(now, cur), PRICES[pay.term].months);
    t.update(hRef, { plan: 'plus', plusUntil: Timestamp.fromMillis(until) });
    t.update(ref, { status: 'paid', paidAt: FieldValue.serverTimestamp(), refno: ok.billpaymentInvoiceNo || '', until: Timestamp.fromMillis(until) });
    return 'paid';
  });
}

exports.plusPaid = functions.region(REGION).https.onRequest(async (req, res) => {
  const b = req.method === 'POST' ? req.body : req.query;
  const id = String((b && (b.order_id || b.billExternalReferenceNo)) || '');
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) { res.status(400).send('bad'); return; }
  try { res.send(await settle(id)); } catch (e) { console.error('plusPaid', id, e); res.status(500).send('error'); }
});

// The app calls this when the family comes back from ToyyibPay, in case the callback is slow.
exports.plusCheck = functions.region(REGION).https.onCall(async (data, ctx) => {
  if (!ctx.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in first.');
  const id = String(data && data.id || ''); if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return { result: 'bad' };
  return { result: await settle(id) };
});

exports.plusExpire = functions.region(REGION).pubsub.schedule('every day 03:00').timeZone('Asia/Kuala_Lumpur').onRun(async () => {
  const q = await db.collection('households').where('plusUntil', '<', Timestamp.now()).get();
  const due = q.docs.filter(d => d.data().plan === 'plus');
  await Promise.all(due.map(d => d.ref.update({ plan: 'lite' })));
  console.log('plusExpire', due.length);
});

/* ---------- phone notifications ---------- */
const DEAD = /registration-token-not-registered|invalid-registration-token|invalid-argument/;

exports.choreAssigned = functions
  .region(REGION)
  .firestore.document('households/{h}/chores/{id}')
  .onWrite(async (change, ctx) => {
    const after = change.after.exists ? change.after.data() : null;
    if (!after || !after.newFor) return;
    const before = change.before.exists ? change.before.data() : {};
    if (before.newFor === after.newFor && before.who === after.who) return; // nothing new
    if (after.tolongAt && Date.now() - Date.parse(after.tolongAt) < 120000) return; // the "minta tolong" note already sent one push

    const db = admin.firestore();
    const base = `households/${ctx.params.h}`;
    const [bySnap, tokSnap] = await Promise.all([
      after.by ? db.doc(`${base}/members/${after.by}`).get() : Promise.resolve(null),
      db.collection(`${base}/tokens`).where('member', '==', after.newFor).get(),
    ]);
    if (tokSnap.empty) return;

    const byName = bySnap && bySnap.exists ? bySnap.data().name : 'Someone';
    const toSnap = await db.doc(`${base}/members/${after.newFor}`).get();
    const toName = toSnap.exists ? toSnap.data().name : '';
    const tokens = tokSnap.docs.map(d => d.id);
    const res = await admin.messaging().sendEachForMulticast({
      tokens,
      data: {
        title: `${byName} assigned a chore for you!`,
        body: `${toName ? toName + ', tolong ' : 'Tolong '}${(after.title || 'buat satu kerja').toLowerCase()}. Terima kasih! Love, ${byName} 💕`,
        url: './#chores',
        tag: `chore-${ctx.params.id}`,
      },
      webpush: { headers: { Urgency: 'high', TTL: '86400' } },
    });
    // Forget phones that uninstalled the app or turned notifications off.
    await Promise.all(res.responses.map((r, i) =>
      !r.success && DEAD.test((r.error && r.error.code) || '') ? db.doc(`${base}/tokens/${tokens[i]}`).delete() : null));
  });

// Sends a push when someone leaves a note. `to` is a member id, or '' for everyone except the writer.
exports.noteAdded = functions
  .region(REGION)
  .firestore.document('households/{h}/notes/{id}')
  .onCreate(async (snap, ctx) => {
    const n = snap.data() || {};
    if (n.ex || (!n.text && !n.photo)) return;
    const db = admin.firestore();
    const base = `households/${ctx.params.h}`;
    let tokSnap;
    if (n.to) tokSnap = await db.collection(`${base}/tokens`).where('member', '==', n.to).get();
    else tokSnap = await db.collection(`${base}/tokens`).get();
    const docs = tokSnap.docs.filter(d => d.data().member && d.data().member !== n.from);
    if (!docs.length) return;
    const fromSnap = n.from ? await db.doc(`${base}/members/${n.from}`).get() : null;
    const fromName = fromSnap && fromSnap.exists ? fromSnap.data().name : 'Someone';
    const tokens = docs.map(d => d.id);
    const raw = n.text || '';
    const text = (n.photo ? '📷 ' : '') + (raw ? (raw.length > 240 ? raw.slice(0, 240) + '…' : raw) : 'Sent you a selfie');
    const res = await admin.messaging().sendEachForMulticast({
      tokens,
      data: { title: n.title ? String(n.title).slice(0, 80) : `Note from ${fromName}`, body: text, url: n.kind === 'tolong' ? './#chores' : './#home', tag: `note-${ctx.params.id}` },
      webpush: { headers: { Urgency: 'high', TTL: '86400' } },
    });
    await Promise.all(res.responses.map((r, i) =>
      !r.success && DEAD.test((r.error && r.error.code) || '') ? db.doc(`${base}/tokens/${tokens[i]}`).delete() : null));
  });
