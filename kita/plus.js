/* ---------- Rumah Kita: Lite and Plus ----------
   Inserted into app.js after families.js by tools/sync-household.py. Every household starts on Lite.
   Plus is switched on per household by a Rumah Kita admin (households/{id}.plan), never by the family.
   Lite: up to 2 adults, notes, chores (no points/rewards), groceries (no prices), calendar, meals, lists,
   the household budget, LITE_BILLS commitments, LITE_GOALS savings goal, a 7-day bin.
   Plus: kids (view, points, rewards, pockets, wishes), my own money, house upkeep, tax receipts,
   price book, unlimited commitments and goals, a 30-day bin.
   Locks wrap the household app's own functions, so the household app itself needs no changes. */
const LITE_BILLS = 5, LITE_GOALS = 1, LITE_ADULTS = 2;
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
  '<p class="note">One plan for the whole home. Nothing you saved is lost on Lite. To upgrade, message the person who invited you to Rumah Kita.</p>' }); }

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
// Private views of money ("Mine", spouse's shared) are Plus.
document.addEventListener('click', e => { if (isPlus()) return; const t = e.target.closest('[data-scope],[data-plus]'); if (!t) return;
 if (t.dataset.plus) { e.preventDefault(); e.stopImmediatePropagation(); return plusSheet(t.dataset.plus); }
 if (t.dataset.scope !== 'home') { e.preventDefault(); e.stopImmediatePropagation(); plusSheet('mine'); } }, true);

function kitaPlanRow(){ if (!KITA || !hhDoc) return ''; return '<label>Your plan</label><div class="row" style="border:0;padding-top:0"><div class="main"><div class="t">' + (isPlus() ? 'Rumah Kita Plus' : 'Rumah Kita Lite (free)') + '</div><div class="m">' + (isPlus() ? 'Everything is on for your whole home.' : 'Kids, your own money, House, Tax and the price book are in Plus. Deleted items stay in the Bin for 7 days.') + '</div></div>' + (isPlus() ? '' : '<button type="button" class="btn sm" data-plus="kids">See Plus</button>') + '</div>'; }

// Rumah Kita admins: every household and its plan.
let kitaHHs = [], kitaHHL = false;
function kitaHouseholds_(){ if (!kitaSuper || !kitaUnsubs || kitaHHL) return; kitaHHL = true;
 kitaUnsubs.push(FB.onSnapshot(FB.collection(fs, 'households'), s => { kitaHHs = s.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => String(b.at).localeCompare(String(a.at))); render(); }, () => { kitaHHs = []; })); }
function kitaPlansSection(){ if (!KITA || !kitaSuper) return ''; kitaHouseholds_();
 return '<label>Households and plans</label><p class="note" style="margin-top:0">Only Rumah Kita admins see this. Tap to switch a home between Lite and Plus.</p>'
  + kitaHHs.map(x => '<div class="row" style="border:0;padding:4px 0"><div class="main"><div class="t" style="font-size:15px">' + esc(x.name || x.id) + '</div><div class="m">' + esc(x.owner) + ' · ' + (x.members || []).length + ' signed in</div></div><button type="button" class="chip' + (x.plan === 'plus' ? ' on' : '') + '" data-kplan="' + esc(x.id) + '">' + (x.plan === 'plus' ? 'Plus' : 'Lite') + '</button></div>').join(''); }
document.addEventListener('click', e => { const b = e.target.closest('[data-kplan]'); if (!b) return; e.preventDefault(); const x = kitaHHs.find(h => h.id === b.dataset.kplan); if (!x) return; const plan = x.plan === 'plus' ? 'lite' : 'plus';
 FB.updateDoc(FB.doc(fs, 'households', x.id), {plan}).then(() => { toast((x.name || x.id) + ' is on ' + (plan === 'plus' ? 'Plus' : 'Lite') + ' now', {icon: 'ok'}); setTimeout(settingsForm, 60); }).catch(er => toast('Could not switch (' + (er.code || 'error') + ')', {icon: 'err'})); });

