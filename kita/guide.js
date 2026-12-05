/* ---------- Rumah Kita: first-run setup guide ----------
   Home comes first: name the home, invite your spouse, add the kids (Plus). Once Home is done, Money,
   Chores and Plan each get their own short "Get started" card with their own steps. Every tab that
   still has steps glows in the bottom bar, and inside a tab only the next step's Start button glows.
   A step ticks itself once its first entry exists. State per account on this phone, rk:guide:<email>:
   {on: 1, done: {home: 1, ...}, hide: {money: 1, ...}, no: {kids: 1}, off: 1}.
   A home that is already set up the first time we look (Home steps done) never sees the guide. */
const KG = {
 home: {t: 'Set up your home', steps: [
  {id: 'name', t: 'Name your home', s: 'Like "Rumah Ali". Everyone in the family sees it at the top.', done: () => !!(settings().name || '').trim(), go: () => settingsForm()},
  {id: 'spouse', t: 'Invite your spouse', s: 'Add them with their name, role and Google email, so they can sign in and help.', done: () => !hhDoc || (hhDoc.members || []).length >= 2, go: () => settingsForm(), admin: 1},
  {id: 'drive', t: 'Keep photos in Google Drive', s: 'Receipts and photos go to a folder in your own Drive, shared with your family.', done: () => !kdOn() || kdUsable(), go: () => kdCfg().id && kdCfg().by !== em() ? kdPick() : hhIsAdmin() ? kdConnect() : settingsForm()},
  {id: 'kids', t: 'Add your kids', s: 'They get their own chores, points and wishes.', done: () => S.members.some(m => m.role === 'Child'), go: () => settingsForm(), plus: 1, no: 'No kids at home'}]},
 money: {t: 'Get started with Money', steps: [
  {id: 'budget', t: 'Set your monthly budget', s: 'Categories like groceries and petrol, each with a limit.', done: () => S.cats.length > 0, go: () => { ui.money = 'budget'; catsForm(); }},
  {id: 'bill', t: 'Add a commitment', s: 'A bill, loan or subscription you pay each month.', done: () => S.bills.length > 0, go: () => { ui.money = 'bills'; billForm(); }},
  {id: 'goal', t: 'Start a savings goal', s: 'Emergency fund, Raya or a family trip.', done: () => S.goals.length > 0, go: () => { ui.money = 'savings'; goalForm(); }}]},
 chores: {t: 'Get started with Chores', steps: [
  {id: 'chore', t: 'Give out a chore', s: 'Dishes, rubbish, laundry. Pick who and how often.', done: () => S.chores.length > 0, go: () => choreForm()},
  {id: 'reward', t: 'Add a reward', s: 'Something the kids can earn with chore points.', done: () => S.rewards.length > 0, go: () => rewardForm(), plus: 1}]},
 plan: {t: 'Get started with Plan', steps: [
  {id: 'meal', t: 'Plan a meal', s: 'Fill in one meal on the menu. The rest can wait.', done: () => S.meals.some(m => MEALS.some(([k]) => m[k])), go: () => { ui.plan = 'meals'; mealForm(today(), 'd'); }},
  {id: 'event', t: 'Add a family date', s: 'A birthday, school event or balik kampung trip.', done: () => S.events.length > 0, go: () => { ui.plan = 'calendar'; eventForm(); }},
  {id: 'list', t: 'Make a list', s: 'Packing, Raya prep, or a note like the Wi-Fi password.', done: () => S.lists.length > 0, go: () => { ui.plan = 'lists'; listForm(); }}]}
};
const KG_TABS = ['home', 'money', 'chores', 'plan'];
const kgKey = () => 'rk:guide:' + (typeof em === 'function' && em() || 'demo');
function kgLoad(){ let v = ''; try { v = localStorage.getItem(kgKey()) || ''; } catch(e) {}
 if (v === 'done' || v === 'skip') return {off: 1}; if (v === 'on') return {on: 1};
 try { return JSON.parse(v) || {}; } catch(e) { return {}; } }
let kgS = null; const kgState = () => kgS || (kgS = kgLoad());
const kgSave = () => { try { localStorage.setItem(kgKey(), JSON.stringify(kgState())); } catch(e) {} };
const kgReady = () => (mode === 'local' || (mode === 'db' && loaded)) && !kidMode() && !(typeof kitaKid === 'function' && kitaKid());
const kgIsAdmin = () => typeof KITA !== 'undefined' && KITA && hhIsAdmin();
const kgSteps = g => KG[g].steps.filter(x => (!x.admin || kgIsAdmin()) && (!x.plus || isPlus()));
// Test preview for Rumah Kita admins (Admin tab): runs the guide as if the home were new. A step ticks when you
// tap its Start; nothing is saved. Lives in this browser tab only.
let kgPv = (() => { try { return sessionStorage.getItem('rk:guidePreview') === '1'; } catch(e) { return false; } })(), kgPvDone = new Set();
function kgPreview(on){ kgPv = on; kgPvDone = new Set(); try { if (on) sessionStorage.setItem('rk:guidePreview', '1'); else sessionStorage.removeItem('rk:guidePreview'); } catch(e) {} }
let kgJump = false;
const kgDone = x => kgPv ? kgPvDone.has(x.id) : (x.done() || !!(kgState().no || {})[x.id]);
const kgLeft = g => kgSteps(g).filter(x => !kgDone(x));
// Is this tab's card showing? Home must be finished before the other tabs start their own steps.
function kgOpen(g){ if (!kgReady()) return false;
 if (kgPv) return g === 'home' || !kgLeft('home').length ? kgLeft(g).length > 0 : false;
 const st = kgState(); if (st.off || (st.done || {})[g] || (st.hide || {})[g]) return false;
 if (g !== 'home' && kgLeft('home').length) return false;
 return kgLeft(g).length > 0; }
// Called on every render: first look at an already set-up home turns the guide off; finished tabs celebrate once.
function kgCheck(){ if (!kgReady() || kgPv) return; const st = kgState(); if (st.off) return;
 if (!st.on) { if (!kgLeft('home').length) { st.off = 1; kgSave(); return; } st.on = 1; kgSave(); }
 st.done = st.done || {};
 KG_TABS.forEach(g => { if (st.done[g] || kgLeft(g).length) return; st.done[g] = 1; kgSave();
  toast(g === 'home' ? 'Your home is set up! Money, Chores and Plan each have a few steps next. 🎉' : (TITLES[g] ? TITLES[g][0] : g) + ' is all set. 🎉', {icon: 'heart'}); });
 if (KG_TABS.every(g => st.done[g] || (st.hide || {})[g])) { st.off = 1; kgSave(); } }
function kgCard(g){ const all = kgSteps(g), n = all.filter(kgDone).length, nx = all.find(x => !kgDone(x));
 return '<div class="card kguide" data-kg="' + g + '"><h3>' + esc(KG[g].t) + ' <span class="m">' + n + ' of ' + all.length + '</span></h3>' +
  '<div class="bar"><i style="width:' + (n * 100 / all.length).toFixed(0) + '%"></i></div>' +
  all.map(x => { const d = kgDone(x), on = x === nx;
   return '<div class="kstep' + (d ? ' done' : '') + (on ? ' next' : '') + '">' +
    '<span class="kck" aria-hidden="true">' + (d ? '✓' : '') + '</span><span class="kt"><b>' + esc(x.t) + '</b>' + (d ? '' : '<span>' + esc(x.s) + '</span>') +
    (!d && x.no && !kgPv ? '<button type="button" class="link kno" data-kgno="' + x.id + '">' + esc(x.no) + '</button>' : '') + '</span>' +
    (d ? '' : '<button type="button" class="kgo' + (on ? '' : ' later') + '" data-kgo="' + g + '.' + x.id + '">Start</button>') + '</div>'; }).join('') +
  (kgPv ? '<p class="note" style="margin:8px 0 0">Preview: tap Start to tick a step (the form opens as usual). Nothing is saved.</p>' : '') +
  '<div class="kfoot">' + (g === 'home' && !kgPv && S.members.length < 2 ? '<button type="button" class="link" data-act="examples">Show example data first</button>' : '<span></span>') +
  '<button type="button" class="link" data-kskip="' + g + '">' + (kgPv ? 'End preview' : g === 'home' ? 'Skip setup' : 'Hide') + '</button></div></div>'; }
// Glow: every tab that still has steps, and inside the open tab the next Start button.
function kgPulse(){ document.querySelectorAll('.kpulse').forEach(x => x.classList.remove('kpulse'));
 KG_TABS.forEach(g => { if (g !== ui.tab && kgOpen(g)) { const a = document.querySelector('nav.tabs a[data-t=' + g + ']'); if (a) a.classList.add('kpulse'); } });
 const el = document.querySelector('#main .kguide .kstep.next .kgo'); if (el) el.classList.add('kpulse'); }
const _renderG = render; render = (...a) => { try { kgCheck(); } catch(e) {} const r = _renderG(...a); try { kgPulse(); } catch(e) {} return r; };
const kgWrap = (g, fn) => (...a) => { const h = fn(...a); return kgOpen(g) ? kgCard(g) + h : h; };
const _vHomeG = vHome; vHome = (...a) => { let h = _vHomeG(...a); if (!kgOpen('home')) return h;
 // The guide replaces the old "Set up your household" card.
 h = h.replace(/<div class="card"><h3>Set up your household<\/h3>[\s\S]*?data-act="examples">Show example data<\/button><\/div><\/div>/, '');
 return kgCard('home') + h; };
vMoney = kgWrap('money', vMoney); vChores = kgWrap('chores', vChores); vPlan = kgWrap('plan', vPlan);
document.addEventListener('click', e => {
 const sk = e.target.closest('[data-kskip]'); if (sk) { e.preventDefault(); const g = sk.dataset.kskip;
  if (kgPv) { kgPreview(false); render(); return toast('Setup guide preview ended.', {icon: 'ok'}); }
  const st = kgState(); if (g === 'home') st.off = 1; else (st.hide = st.hide || {})[g] = 1; kgSave(); render();
  return toast(g === 'home' ? 'Setup guide hidden. Everything is still in its tab.' : 'Hidden. You can do these any time.', {icon: 'ok'}); }
 const no = e.target.closest('[data-kgno]'); if (no) { e.preventDefault(); const st = kgState(); (st.no = st.no || {})[no.dataset.kgno] = 1; kgSave(); render(); return; }
 const b = e.target.closest('[data-kgo]'); if (!b) return; e.preventDefault(); const [g, id] = b.dataset.kgo.split('.'); const x = KG[g] && KG[g].steps.find(y => y.id === id); if (!x) return;
 if (kgPv) kgPvDone.add(x.id);
 x.go(); if (kgPv) setTimeout(() => { try { if (KG_TABS.every(t => !kgLeft(t).length)) { kgPreview(false); toast('All set! 🎉 (preview ended)', {icon: 'heart'}); } render(); } catch(er) {} }, 0); });
