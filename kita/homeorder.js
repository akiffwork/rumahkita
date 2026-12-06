/* ---------- Rumah Kita: arrange Home (each person) ----------
   Each person can move the Home cards up or down and hide the ones they don't need.
   Private: households/<h>/people/<my email>/me/home = {order: [key...], hide: [key...]}, so it follows them to every phone.
   Banners and one-off prompts (trial, setup guide, install, month closing, diet invites) are not in the list:
   they stay at the top so nothing that needs a tap gets lost. Kids view keeps the normal Home. */
let HOMEP = null;
const HCARDS = [
 ['clock', 'Clock and greeting', c => c.classList.contains('clock')],
 ['notes', 'Notes for each other', (c, t) => /^Notes/.test(t)],
 ['inbox', 'Payments to log', (c, t) => /^Payments to log/.test(t), 'When a payment comes in'],
 ['check', 'Chores to check', (c, t) => /^To check/.test(t), 'When a chore needs checking'],
 ['wishes', 'Wishes from the kids', (c, t) => /^Wishes from/.test(t), 'When a kid asks'],
 ['chores', 'Your chores today', (c, t) => /^(Your c|C)hores today/.test(t)],
 ['others', 'Everyone else\'s chores', (c, t) => /^Everyone else today/.test(t), 'When others have chores'],
 ['diet', 'Diet', (c, t) => /^Diet(?! challenge)/.test(t), 'When your diet is on'],
 ['shopping', 'Shopping list', (c, t) => /^Shopping list/.test(t)],
 ['coming', 'Coming up', (c, t) => /^Coming up/.test(t)],
 ['meals', 'Today\'s meals', (c, t) => /^Today's meals/.test(t)],
 ['house', 'House', (c, t) => /^House/.test(t), 'When a repair or service is due'],
 ['bills', 'Bill reminders', (c, t) => /^Bill reminders/.test(t)],
 ['money', 'Money this month', (c, t) => /^Money this month/.test(t), 'When income is set'],
 ['savings', 'Savings', (c, t) => /^Savings/.test(t)]];
const hcList = () => HCARDS.filter(([k]) => (k !== 'diet' && k !== 'wishes') || isPlus());
const homeDoc = () => FB.doc(fs, 'households', HH, 'people', myKey(), 'me', 'home');
// Saved order, plus any card added to the app later, slotted in after the card it follows by default.
function hoOrder(){ const keys = HCARDS.map(x => x[0]), o = ((HOMEP && HOMEP.order) || []).filter(k => keys.includes(k));
 keys.forEach((k, i) => { if (o.includes(k)) return; const prev = keys.slice(0, i).reverse().find(p => o.includes(p)); o.splice(prev ? o.indexOf(prev) + 1 : 0, 0, k); });
 return o; }
const hoHidden = k => !!(HOMEP && (HOMEP.hide || []).includes(k));
const hoCustom = () => !!(HOMEP && ((HOMEP.order || []).length || (HOMEP.hide || []).length));
function hoSave(p){ HOMEP = p; if (fs && mode === 'db' && myKey()) guard(FB.setDoc(homeDoc(), p)); else try { localStorage.setItem('rk-demo:home', JSON.stringify(p)); } catch(e) {} render(); }
function hoKey(c){ const h = c.querySelector(':scope > h3, :scope > summary'), t = h ? h.textContent.trim() : '';
 const m = HCARDS.find(([, , f]) => f(c, t)); return m ? m[0] : null; }
function hoApply(h){ if (!hoCustom() || kidMode()) return h;
 const t = document.createElement('template'); t.innerHTML = h;
 const top = [], by = {}; [...t.content.children].forEach(c => { const k = hoKey(c); if (!k) top.push(c); else (by[k] = by[k] || []).push(c); });
 return top.map(c => c.outerHTML).join('') + hoOrder().filter(k => !hoHidden(k)).map(k => (by[k] || []).map(c => c.outerHTML).join('')).join(''); }
const _vHomeO = vHome; vHome = (...a) => { const h = hoApply(_vHomeO(...a)); return kidMode() || (mode !== 'db' && !DEMO) ? h : h + '<div class="hoarr"><button type="button" class="link" data-ho="open">' + (hoCustom() ? 'Arrange Home' : 'Arrange your Home') + '</button></div>'; };
function hoRows(){ const o = hoOrder().filter(k => hcList().some(x => x[0] === k)), L = Object.fromEntries(HCARDS.map(x => [x[0], x]));
 return o.map((k, i) => { const [, l, , when] = L[k], off = hoHidden(k);
  return '<div class="row hor' + (off ? ' off' : '') + '"><div class="main"><div class="t">' + esc(l) + '</div>' + (off ? '<div class="m">Hidden</div>' : when ? '<div class="m">' + esc(when) + '</div>' : '') + '</div>'
   + '<button type="button" class="hob" data-ho="up" data-k="' + k + '" aria-label="Move ' + esc(l) + ' up"' + (i ? '' : ' disabled') + '>↑</button>'
   + '<button type="button" class="hob" data-ho="down" data-k="' + k + '" aria-label="Move ' + esc(l) + ' down"' + (i < o.length - 1 ? '' : ' disabled') + '>↓</button>'
   + '<button type="button" class="hos' + (off ? '' : ' on') + '" data-ho="show" data-k="' + k + '" aria-pressed="' + !off + '">' + (off ? 'Show' : 'Hide') + '</button></div>'; }).join(''); }
function hoBody(){ return '<p class="note" style="margin-top:0">Move cards up or down, or hide the ones you don\'t need. Only your Home changes, on every phone you sign in on. Reminders and things waiting for you still show at the top.</p><div id="hoList">' + hoRows() + '</div>'
 + (hoCustom() ? '<button type="button" class="link" data-ho="reset" style="margin-top:12px">Back to the usual order</button>' : ''); }
function hoOpen(){ openSheet({title: 'Arrange Home', body: hoBody(), submit: 'Done', onSubmit: () => {}}); }
document.addEventListener('click', e => { const b = e.target.closest('[data-ho]'); if (!b) return; e.preventDefault(); const a = b.dataset.ho, k = b.dataset.k;
 if (a === 'open') return hoOpen();
 if (a === 'reset') { hoSave({order: [], hide: []}); $('#sheetBody').innerHTML = hoBody(); return toast('Home is back to the usual order.', {icon: 'ok'}); }
 const vis = hcList().map(x => x[0]), o = hoOrder(), hide = ((HOMEP && HOMEP.hide) || []).slice();
 if (a === 'show') { const i = hide.indexOf(k); if (i >= 0) hide.splice(i, 1); else hide.push(k); }
 else { // Move past the next card this person can see, so cards that are Plus-only don't eat a tap.
  const seen = o.filter(x => vis.includes(x)), j = seen.indexOf(k), to = seen[a === 'up' ? j - 1 : j + 1]; if (!to) return;
  o.splice(o.indexOf(k), 1); o.splice(o.indexOf(to) + (a === 'up' ? 0 : 1), 0, k); }
 hoSave({order: a === 'show' ? hoOrder() : o, hide});
 const L = $('#hoList'); if (L) { L.innerHTML = hoRows(); const f = L.querySelector('[data-ho="' + a + '"][data-k="' + k + '"]:not([disabled])'); if (f) f.focus(); } });
{ const _kl = kitaListen; kitaListen = unsubs => { _kl(unsubs); if (!KITA || !HH || !fs) return; HOMEP = null;
  unsubs.push(FB.onSnapshot(homeDoc(), s => { HOMEP = s.data() || null; render(); }, e => console.warn('home', e.code))); }; }
if (DEMO) try { HOMEP = JSON.parse(localStorage.getItem('rk-demo:home') || 'null'); } catch(e) {}
