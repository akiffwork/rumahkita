/* ---------- Rumah Kita: first-run setup guide ----------
   A "Get started" card on Home lists the first things to set up, in order. Each step ticks itself
   once its first entry exists. Only the next step glows: its tab in the bottom bar, then the right
   section, then the button to press. Shown, done or skipped is remembered per account on this phone
   (rk:guide:<email>). A home that already has everything never sees the card or the celebration. */
const KG_STEPS = [
 {id: 'family', t: 'Add your family', s: 'Who lives here, so jobs and money can be shared.', done: () => S.members.length >= 2, top: 1},
 {id: 'budget', t: 'Set your monthly budget', s: 'Categories like groceries and petrol, each with a limit.', done: () => S.cats.length > 0, tab: 'money', sub: ['money', 'budget'], btn: '[data-act=cats]'},
 {id: 'bill', t: 'Add a commitment', s: 'A bill, loan or subscription you pay each month.', done: () => S.bills.length > 0, tab: 'money', sub: ['money', 'bills'], btn: '[data-act=bill]'},
 {id: 'chore', t: 'Give out a chore', s: 'Dishes, rubbish, laundry. Pick who and how often.', done: () => S.chores.length > 0, tab: 'chores', btn: '[data-act=chore]'},
 {id: 'kids', t: 'Set up the kids\' view', s: 'Add your child so they get their own chores, points and wishes.', done: () => S.members.some(m => m.role === 'Child'), top: 1, plus: 1},
 {id: 'meal', t: 'Plan a meal', s: 'Fill in one meal on the menu. The rest can wait.', done: () => S.meals.some(m => MEALS.some(([k]) => m[k])), tab: 'plan', sub: ['plan', 'meals'], btn: '.slot[data-meal]'},
 {id: 'invite', t: 'Invite your spouse', s: 'Add their Google email so they can sign in too.', done: () => !hhDoc || (hhDoc.members || []).length >= 2, top: 1, admin: 1}
];
const kgKey = () => 'rk:guide:' + (typeof em === 'function' && em() || 'demo');
const kgGet = () => { try { return localStorage.getItem(kgKey()) || ''; } catch(e) { return ''; } };
const kgSet = v => { try { localStorage.setItem(kgKey(), v); } catch(e) {} };
// Ready = the household's data has arrived, and this is an adult on their own view.
const kgReady = () => (mode === 'local' || (mode === 'db' && loaded)) && !kidMode() && !(typeof kitaKid === 'function' && kitaKid());
const kgSteps = () => KG_STEPS.filter(x => (!x.admin || (typeof KITA !== 'undefined' && KITA && hhIsAdmin())) && (!x.plus || isPlus()));
// Test preview for Rumah Kita admins (Household > Testing): runs the guide on any home as if it were new.
// A step ticks when you tap its glowing button; nothing is saved. Lives in this tab only.
let kgPv = (() => { try { return sessionStorage.getItem('rk:guidePreview') === '1'; } catch(e) { return false; } })(), kgPvDone = new Set();
const kgDone = x => kgPv ? kgPvDone.has(x.id) : x.done();
function kgPreview(on){ kgPv = on; kgPvDone = new Set(); try { if (on) sessionStorage.setItem('rk:guidePreview', '1'); else sessionStorage.removeItem('rk:guidePreview'); } catch(e) {} }
// The guide shows only while some step is open. A home that is complete the first time we look is marked done quietly.
// 'on' is saved once the card has been shown, so finishing later (even after a reload) still celebrates.
function kgOn(){ if (!kgReady()) return false;
 if (kgPv) { if (kgSteps().every(kgDone)) { kgPreview(false); toast('All set! Your home is ready. 🎉 (preview ended)', {icon: 'heart'}); return false; } return true; }
 const st = kgGet(); if (st === 'done' || st === 'skip') return false;
 const left = kgSteps().filter(x => !kgDone(x));
 if (!left.length) { kgSet('done'); if (st === 'on') toast('All set! Your home is ready. 🎉', {icon: 'heart'}); return false; }
 if (st !== 'on') kgSet('on'); return true; }
let kgJump = false;
const kgNext = () => kgSteps().find(x => !kgDone(x));
function kgCard(){ const all = kgSteps(), n = all.filter(x => kgDone(x)).length, nx = kgNext();
 return '<div class="card kguide"><h3>Get started <span class="m">' + n + ' of ' + all.length + '</span></h3>' +
  '<div class="bar"><i style="width:' + (n * 100 / all.length).toFixed(0) + '%"></i></div>' +
  all.map(x => { const d = kgDone(x), on = x === nx;
   return '<button type="button" class="kstep' + (d ? ' done' : '') + (on ? ' next' : '') + '" data-kgo="' + x.id + '"' + (d ? ' disabled' : '') + '>' +
    '<span class="kck" aria-hidden="true">' + (d ? '✓' : '') + '</span><span class="kt"><b>' + esc(x.t) + '</b>' + (d ? '' : '<span>' + esc(x.s) + '</span>') + '</span>' +
    (on ? '<span class="kgo">Start</span>' : '') + '</button>'; }).join('') +
  (kgPv ? '<p class="note" style="margin:8px 0 0">Preview: tap each glowing button to tick its step. Nothing is saved.</p>' : '') +
  '<div class="kfoot">' + (!kgPv && S.members.length < 2 ? '<button type="button" class="link" data-act="examples">Show example data first</button>' : '<span></span>') +
  '<button type="button" class="link" data-kskip="1">' + (kgPv ? 'End preview' : 'Skip setup') + '</button></div></div>'; }
// Make the next step glow: tab first, then the right section inside it, then the button itself.
function kgPulse(){ document.querySelectorAll('.kpulse').forEach(x => x.classList.remove('kpulse'));
 if (!kgOn()) return; const x = kgNext(); if (!x) return; let el = null;
 if (x.top) el = document.querySelector('#top .hname[data-act=settings]');
 else if (ui.tab !== x.tab) el = document.querySelector('nav.tabs a[data-t=' + x.tab + ']');
 else if (x.sub && ui[x.sub[0]] !== x.sub[1]) el = document.querySelector('#main .seg [data-' + x.sub[0] + '=' + x.sub[1] + ']');
 else el = document.querySelector('#main ' + x.btn);
 if (!el) return; el.classList.add('kpulse');
 // After a Start tap, bring the glowing button into view (empty pages often put it below the fold).
 if (kgJump && el.closest('#main')) { if (el.matches(x.btn)) kgJump = false; setTimeout(() => el.scrollIntoView({block: 'center', behavior: 'smooth'}), 80); } }
const _renderG = render; render = (...a) => { const r = _renderG(...a); try { kgPulse(); } catch(e) {} return r; };
const _vHomeG = vHome; vHome = (...a) => { let h = _vHomeG(...a); if (!kgOn()) return h;
 // The guide replaces the old "Set up your household" card.
 h = h.replace(/<div class="card"><h3>Set up your household<\/h3>[\s\S]*?data-act="examples">Show example data<\/button><\/div><\/div>/, '');
 return kgCard() + h; };
document.addEventListener('click', e => {
 const sk = e.target.closest('[data-kskip]'); if (sk && kgPv) { e.preventDefault(); kgPreview(false); render(); toast('Setup guide preview ended.', {icon: 'ok'}); return; }
 if (sk) { e.preventDefault(); kgSet('skip'); render(); toast('Setup guide hidden. Everything is still in its tab.', {icon: 'ok'}); return; }
 const b = e.target.closest('[data-kgo]'); if (!b) return; e.preventDefault(); const x = KG_STEPS.find(y => y.id === b.dataset.kgo); if (!x) return;
 if (x.top) return settingsForm();
 if (x.sub) ui[x.sub[0]] = x.sub[1]; kgJump = true;
 if (ui.tab === x.tab) render(); else location.hash = x.tab;
 });
// Preview: tapping the glowing final button ticks that step (its form still opens as usual, so you can see it).
document.addEventListener('click', e => { if (!kgPv) return; const el = e.target.closest('.kpulse'); if (!el) return; const x = kgNext(); if (!x) return;
 if (x.top || el.matches('#main ' + x.btn) || el.matches(x.btn)) { kgPvDone.add(x.id); kgJump = false; setTimeout(() => { try { kgPulse(); if (ui.tab === 'home') render(); } catch(er) {} }, 0); } }, true);
