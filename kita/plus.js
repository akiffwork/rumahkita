/* ---------- Rumah Kita: Lite and Plus ----------
   Inserted into app.js after families.js by tools/sync-household.py. Every household starts on Lite.
   Plus is switched on per household by a Rumah Kita admin (households/{id}.plan), never by the family.
   Lite: up to 2 adults, notes, chores (no points/rewards), groceries (no prices), calendar, meals, lists,
   the household budget, LITE_BILLS commitments, LITE_GOALS savings goal, a 7-day bin.
   Plus: kids (view, points, rewards, pockets, wishes), my own money, house upkeep, tax receipts,
   price book, unlimited commitments and goals, a 30-day bin.
   Locks wrap the household app's own functions, so the household app itself needs no changes. */
const PLUS_SIGNINS = 12, LITE_BILLS = 5, LITE_GOALS = 1, LITE_ADULTS = 2;
const isPlus = () => !KITA || !!(hhDoc && hhDoc.plan === 'plus');
function binDays(){ return isPlus() ? 30 : 7; }
const PLUS = {
 kids: ['Bring the kids in', 'Add children, give them a kids view on a shared phone, chores with points, rewards and a wish list.'],
 rewards: ['Points and rewards', 'Kids earn points for chores, with bonuses for a clean week, and swap them for rewards you set.'],
 wishes: ['Wish list', 'Kids ask for gifts and treats. You approve, save towards it, or turn it into a reward.'],
 pockets: ['Pocket money', 'Track duit belanja, loans to the kids and what they spent, person by person.'],
 mine: ['My own money', 'Your private income, spending and goals, plus nafkah and zakat pendapatan, which only you can see.'],
 house: ['House upkeep', 'Repairs, aircon servicing and big plans, each with a cost and a tabung to save for it.'],
 tax: ['Tax receipts (LHDN)', 'Snap receipts all year, sorted by relief type with the caps, ready for e-Filing.'],
 price: ['Grocery price book', 'Log what you paid and the app learns usual prices, the cheapest shop, and what this list will cost.'],
 bills: ['Unlimited commitments', 'Lite keeps ' + LITE_BILLS + ' bills and loans. Plus has no limit.'],
 goals: ['Unlimited savings goals', 'Lite keeps ' + LITE_GOALS + ' tabung. Plus lets you save for many things at once.'],
 adults: ['More grown-ups', 'Lite is for the two of you. Plus adds grandparents, helpers and anyone else who lives with you.']};
const PLUS_ALL = ['kids', 'mine', 'house', 'tax', 'price', 'bills', 'goals'];
const PLUS_I = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 6.6L21 9.3l-5.2 4.3L17.6 21 12 17.3 6.4 21l1.8-7.4L3 9.3l6.6-.7z"/></svg>';
const plusTag = '<span class="plustag">' + PLUS_I + 'Plus</span>';
function plusWall(key){ const [t, d] = PLUS[key] || PLUS.kids;
 return '<div class="card pluswall">' + plusTag + '<h3>' + esc(t) + '</h3><p class="note">' + esc(d) + '</p><button class="btn" data-plus="' + esc(key) + '">See Rumah Kita Plus</button></div>'; }
function plusSheet(key){ const main = PLUS[key];
 openSheet({title: 'Rumah Kita Plus', body:
  (main ? '<div class="pluswall flat">' + plusTag + '<h3>' + esc(main[0]) + '</h3><p class="note">' + esc(main[1]) + '</p></div>' : '') +
  '<label>Everything in Plus</label>' + [...new Set([key, ...PLUS_ALL])].filter(k => PLUS[k] && k !== key).map(k => '<div class="row" style="padding:8px 0"><span class="pdot">' + PLUS_I + '</span><div class="main"><div class="t">' + esc(PLUS[k][0]) + '</div><div class="m">' + esc(PLUS[k][1]) + '</div></div></div>').join('') +
  (hhIsAdmin() ? '<div class="price"><button type="button" class="pbuy" data-buy="month"><b>RM 5</b><span>a month</span></button><button type="button" class="pbuy best" data-buy="year"><b>RM 49</b><span>a year, 2 months free</span></button></div><p class="note">One plan for the whole home. Pay by FPX online banking or card through ToyyibPay. Nothing you saved is lost if you go back to Lite.</p>'
   : '<p class="note">One plan for the whole home, RM 5 a month or RM 49 a year. Ask ' + esc(kitaOwnerName()) + ' to upgrade under Household. Nothing you saved is lost on Lite.</p>') }); }
const kitaOwnerName = () => { const m = hhDoc && S.members.find(x => (x.email || '').toLowerCase() === hhDoc.owner); return m ? m.name : (hhDoc ? hhDoc.owner : 'the owner'); };
const plusUntilTxt = () => hhDoc && hhDoc.plusUntil && hhDoc.plusUntil.toDate ? hhDoc.plusUntil.toDate().toLocaleDateString('en-MY', {day: 'numeric', month: 'short', year: 'numeric'}) : '';

// Paying: ToyyibPay bill made on our server, then off to ToyyibPay's page and back with ?paid=<payment id>.
let fnMod = null;
async function kitaFn(name, data){ if (!fnMod) fnMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js');
 return (await fnMod.httpsCallable(fnMod.getFunctions(fbApp, 'asia-southeast1'), name)(data)).data; }
async function plusBuy(term){ if (!hhDoc || !navigator.onLine) return toast('Go online to pay', {icon: 'info'}); const t = toast('Opening ToyyibPay…', {icon: 'busy', ms: 0});
 try { const r = await kitaFn('plusCheckout', {term, household: HH}); t.update('Taking you to ToyyibPay…', {icon: 'busy', ms: 0}); location.href = r.url; }
 catch(e) { t.update(e.message && !/internal/i.test(e.message) ? e.message : 'Could not start the payment. Try again in a minute.', {icon: 'err', ms: 6000}); } }
document.addEventListener('click', e => { const b = e.target.closest('[data-buy]'); if (!b) return; e.preventDefault(); b.disabled = true; plusBuy(b.dataset.buy); });
let paidChecked = false;
async function kitaReturn(){ const q = new URLSearchParams(location.search), id = q.get('paid'); if (!id || paidChecked) return; paidChecked = true;
 history.replaceState(null, '', location.pathname + location.hash);
 if (q.get('status_id') && q.get('status_id') !== '1') return toast('The payment did not go through. Nothing was charged.', {icon: 'info', ms: 7000});
 const t = toast('Checking your payment…', {icon: 'busy', ms: 0});
 for (let i = 0; i < 5; i++) { try { const r = await kitaFn('plusCheck', {id}); if (r.result === 'paid' || r.result === 'already') return t.update('Terima kasih! Plus is on for your whole home.', {icon: 'party', ms: 7000}); } catch(e) {} await new Promise(ok => setTimeout(ok, 3000)); }
 t.update('Payment is still being confirmed. Plus turns on by itself once ToyyibPay confirms it.', {icon: 'info', ms: 8000}); }

// Views: show what the feature does instead of the feature.
const _vHouse = vHouse, _vTax = vTax, _vWishes = vWishes, _vRewards = vRewards, _vPockets = vPockets;
vHouse = (...a) => isPlus() ? _vHouse(...a) : plusWall('house');
vTax = (...a) => isPlus() ? _vTax(...a) : plusWall('tax');
vWishes = (...a) => isPlus() || kidMode() ? _vWishes(...a) : plusWall('wishes');
vRewards = (...a) => isPlus() || kidMode() ? _vRewards(...a) : plusWall('rewards');
vPockets = (...a) => isPlus() ? _vPockets(...a) : plusWall('pockets');
// Forms: Plus-only features, and Lite's limits on new items.
const _houseForm = houseForm, _receiptForm = receiptForm, _wishForm = wishForm, _rewardForm = rewardForm, _giveForm = giveForm, _billForm = billForm, _goalForm = goalForm, _enterKid = enterKid, _addMember = addMember, _boughtForm = boughtForm, _priceInfo = priceInfo;
houseForm = (...a) => isPlus() ? _houseForm(...a) : plusSheet('house');
receiptForm = (...a) => isPlus() ? _receiptForm(...a) : plusSheet('tax');
wishForm = (...a) => isPlus() || kidMode() ? _wishForm(...a) : plusSheet('wishes');
rewardForm = (...a) => isPlus() ? _rewardForm(...a) : plusSheet('rewards');
giveForm = (...a) => isPlus() ? _giveForm(...a) : plusSheet('pockets');
enterKid = (...a) => isPlus() ? _enterKid(...a) : plusSheet('kids');
billForm = (b, ...a) => (!(b && b.id) && !isPlus() && S.bills.filter(x => !x.priv).length >= LITE_BILLS) ? plusSheet('bills') : _billForm(b, ...a);
goalForm = (g, ...a) => (!(g && g.id) && !isPlus() && S.goals.filter(x => !x.priv).length >= LITE_GOALS) ? plusSheet('goals') : _goalForm(g, ...a);
priceInfo = (...a) => isPlus() ? _priceInfo(...a) : null;
boughtForm = (g, ...a) => { if (isPlus()) return _boughtForm(g, ...a); const prev = strip(g); api.upd('groceries', g.id, {st: 'ok', askTo: ''}); toast('Bought ' + g.name, {action: {label: 'Undo', fn: () => api.set('groceries', g.id, prev)}}); };
addMember = f => { if (!isPlus() && f && f.newm && f.newm.value.trim()) { const r = f.newr ? f.newr.value : '';
  if (r === 'Child') { f.newm.value = ''; return setTimeout(() => plusSheet('kids'), 120); }
  if (S.members.filter(m => m.role !== 'Child').length >= LITE_ADULTS) { f.newm.value = ''; return setTimeout(() => plusSheet('adults'), 120); } }
 return _addMember(f); };
// One gate for every way a child could be added (Add, role dropdown, "add me", Save): the data layer.
const kidBlocked = (d, prev) => !isPlus() && d && d.role === 'Child' && !d.ex && !(prev && prev.role === 'Child');
const _apiAdd = api.add, _apiUpd = api.upd;
api.add = (c, d, ...a) => { if (c === 'members' && kidBlocked(d)) { setTimeout(() => plusSheet('kids'), 150); return Promise.resolve(false); } if (c === 'members') kitaSyncKids(); return _apiAdd.call(api, c, d, ...a); };
api.upd = (c, id, d, ...a) => { if (c === 'members') kitaSyncKids(); if (c === 'members' && kidBlocked(d, byId('members', id))) { const {role, ...rest} = d; setTimeout(() => plusSheet('kids'), 150); return Object.keys(rest).length ? _apiUpd.call(api, c, id, rest, ...a) : Promise.resolve(false); } return _apiUpd.call(api, c, id, d, ...a); };
const _apiDel = api.del; api.del = (c, ...a) => { if (c === 'members') kitaSyncKids(); return _apiDel.call(api, c, ...a); };
// Lite: say "Plus" on the Child choice, and start the Add box on a grown-up.
const _settingsForm = settingsForm;
settingsForm = (...a) => { const r = _settingsForm(...a);
 if (KITA && isPlus() && hhIsAdmin()) S.members.filter(m => m.role === 'Child').forEach(m => { const el = document.querySelector('#sheetForm [name="me_' + m.id + '"]'); if (el) { el.hidden = false; el.placeholder = 'Their own Google email (optional, for their own phone)'; } });
 if (!isPlus()) { document.querySelectorAll('#sheetForm select option[value="Child"]').forEach(o => { o.textContent = 'Child (Plus)'; });
  const nr = document.querySelector('#sheetForm [name=newr]'); if (nr && nr.value === 'Child') nr.value = S.members.some(m => m.role === 'Husband') ? 'Wife' : 'Husband';
  document.querySelectorAll('#sheetForm select[name^="mr_"]').forEach(sel => { const was = sel.value; sel.addEventListener('change', () => { if (sel.value === 'Child' && was !== 'Child') { sel.value = was; toast('Children are part of Rumah Kita Plus', {icon: 'info', action: {label: 'See Plus', fn: () => plusSheet('kids')}}); } }); }); }
 return r; };
// Private views of money ("Mine", spouse's shared) are Plus.
document.addEventListener('click', e => { if (isPlus()) return; const t = e.target.closest('[data-scope],[data-plus]'); if (!t) return;
 if (t.dataset.plus) { e.preventDefault(); e.stopImmediatePropagation(); return plusSheet(t.dataset.plus); }
 if (t.dataset.scope !== 'home') { e.preventDefault(); e.stopImmediatePropagation(); plusSheet('mine'); } }, true);

function kitaPlanRow(){ if (!KITA || !hhDoc) return ''; return '<label>Your plan</label><div class="row" style="border:0;padding-top:0"><div class="main"><div class="t">' + (isPlus() ? 'Rumah Kita Plus' : 'Rumah Kita Lite (free)') + '</div><div class="m">' + (isPlus() ? (plusUntilTxt() ? 'Paid until ' + plusUntilTxt() + '. ' : '') + 'Everything is on for your whole home.' : 'Kids, your own money, House, Tax and the price book are in Plus. Deleted items stay in the Bin for 7 days.') + '</div></div>' + (isPlus() ? (plusUntilTxt() && hhIsAdmin() ? '<button type="button" class="btn ghost sm" data-renew="1">Renew</button>' : '') : '<button type="button" class="btn sm" data-plus="kids">See Plus</button>') + '</div>'; }

// Rumah Kita admins: every household and its plan.
let kitaHHs = [], kitaHHL = false;
function kitaHouseholds_(){ if (!kitaSuper || !kitaUnsubs || kitaHHL) return; kitaHHL = true;
 kitaUnsubs.push(FB.onSnapshot(FB.collection(fs, 'households'), s => { kitaHHs = s.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => String(b.at).localeCompare(String(a.at))); render(); }, () => { kitaHHs = []; })); }
function kitaPlansSection(){ if (!KITA || !kitaSuper) return ''; kitaHouseholds_();
 return '<label>Households and plans</label><p class="note" style="margin-top:0">Only Rumah Kita admins see this. Tap to switch a home between Lite and Plus.</p>'
  + kitaHHs.map(x => '<div class="row" style="border:0;padding:4px 0"><div class="main"><div class="t" style="font-size:15px">' + esc(x.name || x.id) + '</div><div class="m">' + esc(x.owner) + ' · ' + (x.members || []).length + ' signed in</div></div><button type="button" class="chip' + (x.plan === 'plus' ? ' on' : '') + '" data-kplan="' + esc(x.id) + '">' + (x.plan === 'plus' ? 'Plus' : 'Lite') + '</button></div>').join(''); }
document.addEventListener('click', e => { if (e.target.closest('[data-renew]')) { e.preventDefault(); closeSheet(); setTimeout(() => openSheet({title: 'Renew Plus', body: '<p class="note">Paid until ' + esc(plusUntilTxt()) + '. More time is added after that date.</p><div class="price"><button type="button" class="pbuy" data-buy="month"><b>RM 5</b><span>1 more month</span></button><button type="button" class="pbuy best" data-buy="year"><b>RM 49</b><span>1 more year</span></button></div>'}), 60); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-kplan]'); if (!b) return; e.preventDefault(); const x = kitaHHs.find(h => h.id === b.dataset.kplan); if (!x) return; const plan = x.plan === 'plus' ? 'lite' : 'plus';
 FB.updateDoc(FB.doc(fs, 'households', x.id), {plan}).then(() => { toast((x.name || x.id) + ' is on ' + (plan === 'plus' ? 'Plus' : 'Lite') + ' now', {icon: 'ok'}); setTimeout(settingsForm, 60); }).catch(er => toast('Could not switch (' + (er.code || 'error') + ')', {icon: 'err'})); });


// Rumah Kita admins only: test switches for their own home (Lite/Plus, and a kids view preview without the PIN).
function kitaTestRow(){ if (!KITA || !kitaSuper || !hhDoc) return ''; const plus = hhDoc.plan === 'plus';
 return '<label>Testing (only Rumah Kita admins see this)</label><div class="chips" style="margin-bottom:0">'
  + '<button type="button" class="chip' + (plus ? '' : ' on') + '" data-ktest="lite">Lite</button><button type="button" class="chip' + (plus ? ' on' : '') + '" data-ktest="plus">Plus</button>'
  + '<button type="button" class="chip" data-ktest="kids">Preview kids view</button><button type="button" class="chip" data-ktest="guide">Preview setup guide</button></div><p class="note">Switches this home\'s plan for real (no payment). The kids preview opens without the PIN; Exit brings you straight back. The setup guide preview runs the new-family steps for the plan above, as if this home were empty, and saves nothing.</p>'; }
let kitaPreview = (() => { try { return sessionStorage.getItem('rk:kidPreview') === '1'; } catch(e) { return false; } })();
const _exitKidFormT = exitKidForm;
exitKidForm = (...a) => { if (!kitaPreview) return _exitKidFormT(...a); kitaPreview = false; try { sessionStorage.removeItem('rk:kidPreview'); localStorage.removeItem('rk:kid'); } catch(e) {} kidId = ''; render(); toast('Back to your own view.', {icon: 'ok'}); };
document.addEventListener('click', async e => { const b = e.target.closest('button[data-ktest]'); if (!b || !kitaSuper) return; e.preventDefault(); const v = b.dataset.ktest;
 if (v === 'guide') { closeSheet(); kgPreview(true); kgJump = false; location.hash = 'home'; render(); scrollTo(0, 0); return; }
 if (v === 'lite' || v === 'plus') { if (hhDoc.plan === v) return; try { await FB.updateDoc(FB.doc(fs, 'households', HH), {plan: v}); toast('This home is on ' + (v === 'plus' ? 'Plus' : 'Lite') + ' now (test).', {icon: 'ok'}); setTimeout(settingsForm, 300); } catch(er) { toast('Could not switch (' + (er.code || 'error') + ')', {icon: 'err'}); } return; }
 let kid = S.members.find(m => m.role === 'Child');
 if (!kid) { api.add('members', {name: 'Adik (test)', role: 'Child', color: COLORS[3 % COLORS.length], email: '', ex: true}); await new Promise(r => setTimeout(r, 400));
  kid = S.members.find(m => m.role === 'Child'); if (!kid) return toast('Could not make a test child. Try again.', {icon: 'err'}); }
 closeSheet(); kitaPreview = true; try { sessionStorage.setItem('rk:kidPreview', '1'); localStorage.setItem('rk:kid', kid.id); } catch(er) {} kidId = kid.id; ui.chore = 'list'; location.hash = 'home'; render();
 toast('Kids view preview as ' + mName(kid.id) + '. Tap Exit to come back.', {icon: 'ok', ms: 6000}); });
