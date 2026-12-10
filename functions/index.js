// Auto-log (Plus): payIn takes a payment alert from a phone (bank notification, screenshot or iPhone Shortcut)
// and puts it in that person's private "Payments to log" (households/<h>/people/<email>/inbox).
//
// Phone notifications (every family, Lite and Plus), same as the household app:
//   choreAssigned  a chore given to someone (newFor) pushes to that person's phones.
//   choreNudge     (1 pm, 8 pm) open chores due today or late push again to the person they are for.
//   dietNudge      (every 15 min, Plus) Diet reminders: meal times or the fasting window, and a 9:30 pm check-in.
//   planEve        (10 pm) "Tomorrow" push listing plans that start tomorrow.
//   planMorning    (6 am) "Selamat pagi" push with today's plans: title, time, place, notes.
//   wishAdded      someone fills in Want to try: push to Rumah Kita admins' phones.
//   noteAdded      a new note pushes to the person it is for, or everyone else in the home.
// Phones save their push token in households/<h>/tokens/<token> {member, email}.
//
// Rumah Kita Plus payments through ToyyibPay.
//   plusCheckout  (callable)  an owner or co-admin asks to pay; we make a ToyyibPay bill and return its page.
//   plusPaid      (HTTPS)     ToyyibPay calls this after payment. We ask ToyyibPay again to be sure it was paid,
//                             then turn the household to Plus until plusUntil (adding to any time already paid).
//   trialStart    (new home)  a new household gets Plus free for 30 days (trial: true).
//   planKeep      (home)      on Lite with more than 2 people, picks who keeps using it besides the owner.
//   plusExpire    (daily)     paid and trial homes whose plusUntil has passed go back to Lite.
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
    t.update(hRef, { plan: 'plus', plusUntil: Timestamp.fromMillis(until), trial: FieldValue.delete() });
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

// Every new home gets Plus free for 30 days (Akeep). plusExpire moves it back to Lite afterwards;
// trial stays true so the app can say the trial ended. Paying clears it and adds time after the trial.
const TRIAL_DAYS = 30;
exports.trialStart = functions.region(REGION).firestore.document('households/{h}').onCreate(async snap => {
  const d = snap.data() || {}; if (d.plusUntil || d.trial !== undefined) return;
  await snap.ref.update({ plan: 'plus', trial: true, plusUntil: Timestamp.fromMillis(Date.now() + TRIAL_DAYS * 864e5) });
});

// On Lite a home of more than 2 keeps the owner and one other grown-up (keep); the rest are paused (firestore.rules
// active()). When a home is on Lite with no valid keep, pick a co-admin, else the first other grown-up added.
exports.planKeep = functions.region(REGION).firestore.document('households/{h}').onWrite(async change => {
  if (!change.after.exists) return; const d = change.after.data();
  const mem = d.members || [], kids = d.kids || [];
  if (d.plan === 'plus' || mem.length <= 2) return;
  if (d.keep && mem.includes(d.keep) && !kids.includes(d.keep) && d.keep !== d.owner) return;
  const others = mem.filter(e => e !== d.owner && !kids.includes(e));
  const pick = others.find(e => (d.admins || []).includes(e)) || others[0];
  await change.after.ref.update({ keep: pick || FieldValue.delete() });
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

// Chore reminders (Akeep: chore notifications stay until done). At 1 pm and 8 pm Malaysia time, every chore given
// to someone that is due today or late and not done pushes again to that person's phones. The tag chore-<id>
// replaces the earlier notification for the same chore, so each chore shows once, and the app clears it when done.
const myDate = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
exports.choreNudge = functions.region(REGION).pubsub.schedule('0 13,20 * * *').timeZone('Asia/Kuala_Lumpur').onRun(async () => {
  const t = myDate(); let sent = 0;
  const homes = await db.collection('households').get();
  for (const h of homes.docs) {
    const base = `households/${h.id}`;
    const [ch, tok, mem] = await Promise.all([db.collection(`${base}/chores`).get(), db.collection(`${base}/tokens`).get(), db.collection(`${base}/members`).get()]);
    if (tok.empty || ch.empty) continue;
    const names = Object.fromEntries(mem.docs.map(d => [d.id, d.data().name || '']));
    const toks = {}; tok.docs.forEach(d => { const m = d.data().member; if (m) (toks[m] = toks[m] || []).push(d.id); });
    for (const c of ch.docs) { const x = c.data();
      if (!x.who || !toks[x.who] || (x.freq === 'once' && x.doneAt) || !x.due || x.due > t) continue;
      const late = x.due < t, nm = names[x.who] || '';
      const tokens = toks[x.who];
      const res = await admin.messaging().sendEachForMulticast({ tokens,
        data: { title: late ? `Chore still waiting: ${x.title || 'a chore'}` : `Chore for today: ${x.title || 'a chore'}`,
          body: `${nm ? nm + ', tolong ' : 'Tolong '}siapkan ${(x.title || 'kerja ini').toLowerCase()}${late ? ' (lewat)' : ''}. Tick it done in Rumah Kita to clear this.`,
          url: './#chores', tag: `chore-${c.id}` },
        webpush: { headers: { Urgency: 'high', TTL: '21600' } } });
      sent += res.successCount;
      await Promise.all(res.responses.map((r, i) => !r.success && DEAD.test((r.error && r.error.code) || '') ? db.doc(`${base}/tokens/${tokens[i]}`).delete() : null));
    }
  }
  console.log('choreNudge', t, sent);
});

// Diet (Plus): reminders from each person's private households/<h>/people/<email>/me/diet.
// Intermittent fasting: window opens, 1 hour before it closes, and closes. Other diets: 10 minutes before each meal time.
// Everyone: 9:30 pm check-in when today has no Eh, Easy!/Hampir/Terciduk yet. Skipped while muted or reminders are off.
const DIET_TIPS = ['Air kosong: zero calories, zero regret, zero ringgit.', '"Sikit je" is how every second plate starts. We see you.', 'Lauk and sayur first, nasi sikit. Boleh!', 'A teh tarik is about 6 teaspoons of sugar. Kosong wins.', 'One Terciduk day is not a verdict. Esok kita sambung.', 'Every Eh, Easy! day is a ring on your calendar. Fill the month!'];
const hm = s => { const [h, m] = String(s || '').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const hmTxt = n => { n = ((n % 1440) + 1440) % 1440; const h = Math.floor(n / 60), m = n % 60; return ((h + 11) % 12 + 1) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); };
function dietDue(d, now, today){ // what to say in this 15-minute slot, or null
  const hit = at => { const x = ((at % 1440) + 1440) % 1440; return x <= now && x > now - 15; };
  const tip = DIET_TIPS[Math.floor(Math.random() * DIET_TIPS.length)];
  if (d.diet === 'if') { const s = hm(d.ifstart || '12:00'), e = s + (24 - parseInt(d.ifwin || '16'));
    if (hit(s)) return ['Your eating window is open', `Eat until ${hmTxt(e)}. Lauk and sayur first. ${tip}`];
    if (hit(e - 60)) return ['1 hour left to eat', `Your window closes at ${hmTxt(e)}. Last meal now if you're hungry.`];
    if (hit(e)) return ['Window closed. Puasa mode on', `Next meal at ${hmTxt(s)}. Air kosong, teh O or kopi O kosong are fine.`];
  } else { const names = ['Breakfast', 'Lunch', 'Dinner'];
    for (let i = 0; i < 3; i++) { const t = (d.times || [])[i]; if (t && hit(hm(t) - 10)) {
      const goal = d.diet === 'cal' ? `Target ${Number(d.kcal || 0).toLocaleString('en-MY')} kcal today.` : d.diet === 'atkins' ? 'Skip the nasi, roti and mee.' : 'No sweet drinks, kosong only.';
      return [`${names[i]} in 10 minutes`, `${goal} ${tip}`]; } } }
  const L = (d.log || {})[today] || {};
  if (hit(hm('21:30')) && !L.r) return ['How did today go?', 'Eh, Easy!, Hampir or Terciduk? Tap to log it before bed.'];
  return null; }
exports.dietNudge = functions.region(REGION).pubsub.schedule('every 15 minutes').timeZone('Asia/Kuala_Lumpur').onRun(async () => {
  const t = myDate(), my = new Date(Date.now() + 8 * 3600e3), now = my.getUTCHours() * 60 + my.getUTCMinutes(); let sent = 0;
  const homes = await db.collection('households').where('plan', '==', 'plus').get();
  for (const h of homes.docs) {
    const base = `households/${h.id}`, tok = await db.collection(`${base}/tokens`).get(); if (tok.empty) continue;
    const by = {}; tok.docs.forEach(x => { const e = String(x.data().email || '').toLowerCase(); if (e) (by[e] = by[e] || []).push(x.id); });
    for (const [email, tokens] of Object.entries(by)) {
      const s = await db.doc(`${base}/people/${email}/me/diet`).get(); const d = s.exists ? s.data() : null;
      if (!d || !d.diet || d.rem === false || (d.mute && d.mute >= t)) continue;
      const due = dietDue(d, now, t); if (!due) continue;
      const res = await admin.messaging().sendEachForMulticast({ tokens, data: { title: due[0], body: due[1], url: './#diet', tag: 'diet' },
        webpush: { headers: { Urgency: 'high', TTL: '1800' } } });
      sent += res.successCount;
      await Promise.all(res.responses.map((r, i) => !r.success && DEAD.test((r.error && r.error.code) || '') ? db.doc(`${base}/tokens/${tokens[i]}`).delete() : null));
    }
  }
  if (sent) console.log('dietNudge', t, now, sent);
});

// Akeep: a push to every Rumah Kita admin's phones when someone fills in Want to try on the sign-in page.
// Admins are rumahConfig/admins.emails; their phones are the tokens saved with their email in any home they're in.
exports.wishAdded = functions.region(REGION).firestore.document('interest/{email}').onCreate(async snap => {
  const w = snap.data() || {};
  const a = await db.doc('rumahConfig/admins').get(); const admins = ((a.exists && a.data().emails) || []).map(e => String(e).toLowerCase());
  const tokens = new Map(); // token -> its doc path
  for (const em of admins) {
    const hs = await db.collection('households').where('members', 'array-contains', em).get();
    for (const h of hs.docs) { const t = await h.ref.collection('tokens').where('email', '==', em).get(); t.docs.forEach(d => tokens.set(d.id, d.ref)); }
  }
  if (!tokens.size) return;
  const list = [...tokens.keys()], total = (await db.collection('interest').count().get()).data().count;
  const res = await admin.messaging().sendEachForMulticast({ tokens: list,
    data: { title: `New "Want to try": ${String(w.name || snap.id).slice(0, 40)}`,
      body: `${w.home ? String(w.home).slice(0, 60) + ' · ' : ''}${total} on the list now. Tap to see it in Admin.`,
      url: './#admin', tag: `wish-${snap.id}`, always: '1' },
    webpush: { headers: { Urgency: 'high', TTL: '86400' } } });
  await Promise.all(res.responses.map((r, i) => !r.success && DEAD.test((r.error && r.error.code) || '') ? tokens.get(list[i]).delete() : null));
  console.log('wishAdded', snap.id, 'phones', list.length, 'sent', res.successCount, res.responses.map(r => r.error && r.error.code).filter(Boolean).join(','));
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

/* ---------- auto-log payments (Plus) ---------- */
// Payment alerts from a phone (Android app or automation, or iPhone Shortcut).
// GET or POST .../payIn?k=<key>&t=<notification text>  (or amt=12.50&to=Shop, shot=1 for a screenshot).
// The key maps to one person: paykeys/<key> {h, email} and households/<h>/paykeys/<key> {email, member}.
const PAID = /\b(?:paid|payment|sent|spent|purchase|debited|deducted|charged|transaction|successful(?:ly)? paid|pembayaran|bayaran|dibayar|transfer(?:red)?|pindahan|DuitNow)\b/i;
const PROMO = /\b(?:deals?|vouchers?|promos?|promotions?|coupons?|discounts?|offers?|flash sale|claim|redeem|grab (?:it|yours|now)|use it|shop now|limited time|free (?:gift|shipping|delivery))\b|\d+\s?% off/i;
const GOT = /\b(?:received|receive|credited|terima|diterima|refund|cashback|masuk)\b/i;
function parsePay(t) {
  const c = String(t).replace(/,/g, ''), m = c.match(/(?:RM|MYR)\s?(\d+(?:\.\d{1,2})?)/i) || c.match(/(\d+(?:\.\d{1,2})?)\s?(?:MYR|RM)\b/i);
  return { amt: m ? Number(m[1]) : 0, to: payee(t) };
}
// Who was paid. Card alerts say "charged to your Debit Card on 03-12-26 at PSS GAMBANG RSA",
// so skip "to your card/account" and prefer the shop after at/di/merchant.
const NOTPAYEE = /^(?:your|you|my|anda|akaun|account|a\/c|ac|card|kad|debit|credit|kredit|e-?wallet|wallet|\d{1,2}[:.]\d{2}|\d{1,2}\s?(?:am|pm)|\d{1,2}[-\/]\d{1,2})/i;
const STOP = '(?=\\s+(?:on|pada|via|using|with|ref|reference|for|from|successful(?:ly)?|berjaya|has|is|was|dated|at\\s+\\d)\\b|[.!\\n]|\\s*$)';
function payee(t) {
  const s = String(t);
  const tries = [
    new RegExp('\\b(?:merchant(?:\\s+name)?|payee|recipient|penerima|peniaga)\\s*[:\\-]\\s*([^\\n.!]{2,60}?)' + STOP, 'i'),
    new RegExp('\\b(?:at|di|by|from)\\s+([A-Za-z0-9][^\\n.!]{1,60}?)' + STOP, 'gi'),
    new RegExp('\\b(?:to|kepada)\\s+([A-Za-z0-9][^\\n.!]{1,60}?)' + STOP, 'gi'),
  ];
  for (const re of tries) for (const x of s.matchAll(re.global ? re : new RegExp(re.source, 'gi'))) { const v = x[1].trim(); if (v && !NOTPAYEE.test(v)) return v; }
  return '';
}
exports.payIn = functions
  .region(REGION)
  .https.onRequest(async (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') { res.set('Access-Control-Allow-Headers', 'Content-Type'); return res.status(204).send(''); }
    const q = { ...(req.query || {}), ...(typeof req.body === 'object' && req.body ? req.body : {}) };
    if (typeof req.body === 'string' && req.body && !q.t) q.t = req.body;
    const key = String(q.k || '').trim();
    if (!/^[A-Za-z0-9]{16,64}$/.test(key)) return res.status(400).send('bad key');
    // paykeys/<key> {h} says which home the key belongs to, so the link carries no email.
    const top = await db.doc(`paykeys/${key}`).get();
    const h = top.exists ? String(top.data().h || '') : '';
    if (!h) return res.status(403).send('unknown key');
    const base = `households/${h}`;
    const [ks, hs] = await Promise.all([db.doc(`${base}/paykeys/${key}`).get(), db.doc(base).get()]);
    if (!ks.exists || !hs.exists) return res.status(403).send('unknown key');
    if ((hs.data() || {}).plan !== 'plus') return res.status(200).send('ignored: auto-log is part of Rumah Kita Plus');
    const { email, member } = ks.data();
    const t = String(q.t || '').slice(0, 400);
    // Remember the last call so the app can show what arrived and what happened to it.
    const note = (r) => ks.ref.update({ last: { at: new Date().toISOString(), res: r, t: t.slice(0, 160), amt: String(q.amt || '').slice(0, 20) } }).catch(() => {});
    // With "any app" selected on the phone, promos also mention RM, so a notification must read like a payment.
    // Our own "Log RM x at y?" alert must never be logged again (the phone app reads all notifications).
    if (t && /Tap to add it to Rumah|^\s*(?:Rumah\s+)?Log RM\s?[\d.,]+ at /i.test(t)) { await note('ignored: Rumah alert'); return res.status(200).send('ignored: Rumah alert'); }
    // Social apps: "sent you a post", "shared a reel" mention RM prices but are not payments.
    if (t && /\b(?:sent you|sent a|shared|a post|a reel|replied|mentioned|commented)\b/i.test(t)) { await note('ignored: not a payment'); return res.status(200).send('ignored: not a payment'); }
    // Shop and wallet promos: "RM1 Deals For You! ... Pay with DuitNow QR" mention RM and pay words but are ads.
    if (t && PROMO.test(t)) { await note('ignored: promo'); return res.status(200).send('ignored: promo'); }
    if (t && !PAID.test(t)) { const r = GOT.test(t) ? 'ignored: money in' : 'ignored: not a payment'; await note(r); return res.status(200).send(r); }
    const p = parsePay(t);
    const amt = Number(String(q.amt || '').replace(/[^\d.]/g, '')) || p.amt;
    const to = String(q.to || '').slice(0, 80).trim() || p.to;
    if (!amt || amt <= 0 || amt > 100000) { await note('ignored: no amount'); return res.status(200).send('ignored: no amount'); }
    const shot = String(q.shot || '') === '1', src = shot ? 'Screenshot' : String(q.src || '').slice(0, 30), inbox = db.collection(`${base}/people/${email}/inbox`);
    // A payment screenshot and the bank's own notification are the same payment: keep one, with the better shop name.
    const near = (await inbox.where('amt', '==', amt).get()).docs.find(d => { const x = d.data(); return Math.abs(Date.now() - Date.parse(x.at || 0)) < 20 * 60000 && (shot || /screenshot/i.test(x.src || '')); });
    if (near) {
      const x = near.data(), better = shot ? (to || x.to) : (x.to || to);
      if (better !== x.to) await near.ref.update({ to: better });
      await note('same payment as before' + (better ? ' (' + better + ')' : ''));
      return res.status(200).send('ok: already there');
    }
    await note('saved RM ' + amt.toFixed(2) + (to ? ' at ' + to : '') + (shot ? ' from a screenshot' : ''));
    const ref = await inbox.add({ amt, to, t, src, at: new Date().toISOString(), ...(q.ref ? { ref: String(q.ref).slice(0, 40) } : {}) });
    const tokSnap = await db.collection(`${base}/tokens`).where('member', '==', member).get();
    if (!tokSnap.empty) {
      const tokens = tokSnap.docs.map(d => d.id);
      const r = await admin.messaging().sendEachForMulticast({
        tokens,
        data: { title: `Log RM ${amt.toFixed(2)}${to ? ' at ' + to : ''}?`, body: 'Tap to add it to Rumah Kita', url: './#home', tag: `pay-${ref.id}`, always: '1' },
        webpush: { headers: { Urgency: 'high', TTL: '86400' } },
      });
      await Promise.all(r.responses.map((x, i) =>
        !x.success && DEAD.test((x.error && x.error.code) || '') ? db.doc(`${base}/tokens/${tokens[i]}`).delete() : null));
    }
    res.status(200).send('ok');
  });

// Plan reminders (Akeep: every planned event should remind). Times are Malaysia time.
//   10 pm  "Tomorrow" for plans that start tomorrow.
//   6 am   a "Selamat pagi" greeting with today's plans (title, time, place, notes), including day k of a longer plan.
// One notification per person per day lists all their plans; tag plans-<date>, so the 6 am one replaces last night's.
// Everyone in the home gets plans for the whole family; a plan "For" one person also goes to that person.
// Plans for a child also go to the adults, so parents are reminded of kids' plans. Example entries are skipped.
const PLAN_REP = {weekly: 'every week', monthly: 'every month', yearly: 'every year'};
const pDay = s => Date.parse(s + 'T00:00:00Z');
const pAdd = (s, n) => new Date(pDay(s) + n * 864e5).toISOString().slice(0, 10);
const pDiff = (a, b) => Math.round((pDay(b) - pDay(a)) / 864e5);
// Same rules as occurs()/evDays()/evDayOf() in app.js.
function planOn1(e, d){ if (!e.date || d < e.date || (e.until && d > e.until)) return false; if (d === e.date) return true;
  return e.repeat === 'weekly' ? pDiff(e.date, d) % 7 === 0 : e.repeat === 'monthly' ? d.slice(8) === e.date.slice(8) : e.repeat === 'yearly' ? d.slice(5) === e.date.slice(5) : false; }
const planDays = e => e.end && e.date && e.end > e.date ? Math.min(pDiff(e.date, e.end), 366) + 1 : 1;
function planDayOf(e, d){ for (let k = 0, n = planDays(e); k < n; k++) if (planOn1(e, pAdd(d, -k))) return k + 1; return 0; }
const planTime = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); if (!m) return ''; const h = +m[1], mi = +m[2]; return ((h + 11) % 12 + 1) + (mi ? ':' + m[2] : '') + (h < 12 ? ' am' : ' pm'); };
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
// One line (plus a notes line) per plan.
function planLine(p, names, me){ const e = p.e, n = planDays(e);
  const bits = [planTime(e.time) || 'All day', clip(e.title || 'A plan', 60)];
  if (n > 1) bits.push(`day ${p.k} of ${n}`);
  if (e.place) bits.push('at ' + clip(e.place, 50));
  if (e.who) bits.push(e.who === me ? 'for you' : names[e.who] ? 'for ' + names[e.who] : '');
  return '• ' + bits.filter(Boolean).join(' · ') + (e.note ? '\n   Notes: ' + clip(e.note, 110) : ''); }
// [title, body] for one person, or null. when: 'eve' (plans tomorrow) or 'am' (plans today).
function planText(when, plans, name, names, me){
  if (!plans.length) return null;
  const list = plans.slice(0, 5).map(p => planLine(p, names, me)).join('\n') + (plans.length > 5 ? `\n+ ${plans.length - 5} more in the calendar` : '');
  const one = plans.length === 1, nm = name ? ', ' + name : '';
  if (when === 'eve') return [one ? `Tomorrow: ${clip(plans[0].e.title || 'a plan', 60)}` : `Tomorrow: ${plans.length} plans`,
    `Just a heads-up${nm}, here is what's on tomorrow:\n${list}\nGet things ready tonight. Selamat malam! 🌙`];
  return [`Selamat pagi${nm}! ☀️`, (one ? 'Today you have a plan:' : `Today you have ${plans.length} plans:`) + `\n${list}\nHave a lovely day! 💕`];
}
// Plans of one home for a day: 'eve' only those that start that day, 'am' every one on that day.
function plansFor(events, d, when){ const out = [];
  for (const e of events) { if (e.ex || e.gone) continue; const k = planDays(e) > 1 ? planDayOf(e, d) : (planOn1(e, d) ? 1 : 0);
    if (!k || (when === 'eve' && k > 1)) continue; out.push({e, k}); }
  return out.sort((a, b) => (a.e.time || '').localeCompare(b.e.time || '')); }
// Who sees a plan: whole family -> everyone; for one person -> that person and the adults (kids' plans need a parent).
const planFor = (e, member, kids) => !e.who || e.who === member || !kids.has(member);
async function planNudge(when){
  const fdb = admin.firestore(), today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const d = when === 'eve' ? pAdd(today, 1) : today; let sent = 0;
  const homes = await fdb.collection('households').listDocuments(); // the household doc itself may not exist, only its collections
  for (const h of homes) {
    const base = `households/${h.id}`, tok = await fdb.collection(`${base}/tokens`).get(); if (tok.empty) continue;
    const evs = await fdb.collection(`${base}/events`).get(); if (evs.empty) continue;
    const plans = plansFor(evs.docs.map(x => x.data()), d, when); if (!plans.length) continue;
    const mem = await fdb.collection(`${base}/members`).get();
    const names = {}, kids = new Set(); mem.docs.forEach(x => { const m = x.data(); names[x.id] = String(m.name || '').trim(); if (m.role === 'Child') kids.add(x.id); });
    const by = {}; tok.docs.forEach(x => { const m = x.data().member; if (m) (by[m] = by[m] || []).push(x.id); });
    for (const [member, tokens] of Object.entries(by)) {
      const mine = plans.filter(p => planFor(p.e, member, kids)); const txt = planText(when, mine, names[member], names, member); if (!txt) continue;
      const res = await admin.messaging().sendEachForMulticast({ tokens, data: { title: txt[0], body: txt[1], url: './#plan', tag: `plans-${d}` },
        webpush: { headers: { Urgency: 'high', TTL: when === 'eve' ? '28800' : '21600' } } });
      sent += res.successCount;
      await Promise.all(res.responses.map((r, i) => !r.success && DEAD.test((r.error && r.error.code) || '') ? fdb.doc(`${base}/tokens/${tokens[i]}`).delete() : null));
    }
  }
  console.log('planNudge', when, d, sent);
}
exports.planEve = functions.region('asia-southeast1').pubsub.schedule('0 22 * * *').timeZone('Asia/Kuala_Lumpur').onRun(() => planNudge('eve'));
exports.planMorning = functions.region('asia-southeast1').pubsub.schedule('0 6 * * *').timeZone('Asia/Kuala_Lumpur').onRun(() => planNudge('am'));
