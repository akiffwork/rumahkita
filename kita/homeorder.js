/* ---------- Rumah Kita: arrange Home (each person) ----------
   Hold any Home card to start arranging: drag a card by its bar, or tap the small up and down buttons, hide what you
   don't need, then Save (Cancel drops the changes).
   Private: households/<h>/people/<my email>/me/home = {order: [key...], hide: [key...]}, so it follows them to every phone.
   Banners and one-off prompts (trial, setup guide, install, month closing, diet invites) are not arranged:
   they stay at the top so nothing that needs a tap gets lost. Kids view keeps the normal Home. */
let HOMEP = null, HOA = null, hoDrag = null, hoPend = false;
const HCARDS = [
 ['clock', 'Clock and greeting', c => c.classList.contains('clock')],
 ['notes', 'Notes', (c, t) => /^Notes/.test(t)],
 ['inbox', 'Payments to log', (c, t) => /^Payments to log/.test(t)],
 ['check', 'Chores to check', (c, t) => /^To check/.test(t)],
 ['wishes', 'Wishes from the kids', (c, t) => /^Wishes from/.test(t)],
 ['chores', 'Your chores today', (c, t) => /^(Your c|C)hores today/.test(t)],
 ['others', 'Everyone else\'s chores', (c, t) => /^Everyone else today/.test(t)],
 ['diet', 'Diet', (c, t) => /^Diet(?! challenge)/.test(t)],
 ['shopping', 'Shopping list', (c, t) => /^Shopping list/.test(t)],
 ['coming', 'Coming up', (c, t) => /^Coming up/.test(t)],
 ['meals', 'Today\'s meals', (c, t) => /^Today's meals/.test(t)],
 ['house', 'House', (c, t) => /^House/.test(t)],
 ['bills', 'Bill reminders', (c, t) => /^Bill reminders/.test(t)],
 ['money', 'Money this month', (c, t) => /^Money this month/.test(t)],
 ['savings', 'Savings', (c, t) => /^Savings/.test(t)]];
const HKEYS = HCARDS.map(x => x[0]), HLAB = Object.fromEntries(HCARDS.map(x => [x[0], x[1]]));
const homeDoc = () => FB.doc(fs, 'households', HH, 'people', myKey(), 'me', 'home');
// Saved order, plus any card added to the app later, slotted in after the card it follows by default.
function hoOrder(p){ const o = ((p && p.order) || []).filter(k => HKEYS.includes(k));
 HKEYS.forEach((k, i) => { if (o.includes(k)) return; const prev = HKEYS.slice(0, i).reverse().find(q => o.includes(q)); o.splice(prev ? o.indexOf(prev) + 1 : 0, 0, k); });
 return o; }
const hoCustom = () => !!(HOMEP && ((HOMEP.order || []).length || (HOMEP.hide || []).length));
const hoOK = () => !kidMode() && (mode === 'db' || mode === 'local');
function hoSave(p){ HOMEP = p; if (fs && mode === 'db' && myKey()) guard(FB.setDoc(homeDoc(), p)); else try { localStorage.setItem('rk-demo:home', JSON.stringify(p)); } catch(e) {} }
function hoKey(c){ const h = c.querySelector(':scope > h3, :scope > summary'), t = h ? h.textContent.trim() : '';
 const m = HCARDS.find(([, , f]) => f(c, t)); return m ? m[0] : null; }
function hoSplit(h){ const t = document.createElement('template'); t.innerHTML = h; const top = [], by = {};
 [...t.content.children].forEach(c => { const k = hoKey(c); if (!k) top.push(c); else (by[k] = by[k] || []).push(c); }); return {top, by}; }
const ohtml = a => (a || []).map(c => c.outerHTML).join('');
function hoApply(h){ if (!hoOK()) return h;
 if (HOA) { const {by} = hoSplit(h), ks = hoOrder(HOA).filter(k => by[k]);
  return '<div class="hobar"><div><b>Arrange Home</b><div class="m">Drag a bar, or tap ↑ ↓</div></div><div class="hobtns"><button type="button" class="btn ghost sm" data-ho="cancel">Cancel</button><button type="button" class="btn sm" data-ho="save">Save</button></div></div><div id="hoList">'
   + ks.map((k, i) => { const off = HOA.hide.includes(k);
    return '<div class="hogrp' + (off ? ' off' : '') + '" data-hk="' + k + '"><div class="hoctl"><span class="hodrag" aria-hidden="true">⠿</span><b>' + esc(HLAB[k]) + '</b>'
     + '<button type="button" class="hob" data-ho="up" aria-label="Move ' + esc(HLAB[k]) + ' up"' + (i ? '' : ' disabled') + '>↑</button>'
     + '<button type="button" class="hob" data-ho="down" aria-label="Move ' + esc(HLAB[k]) + ' down"' + (i < ks.length - 1 ? '' : ' disabled') + '>↓</button>'
     + '<button type="button" class="hos" data-ho="hide">' + (off ? 'Show' : 'Hide') + '</button></div><div class="hobody">' + ohtml(by[k]) + '</div></div>'; }).join('')
   + '</div><div class="hoarr"><button type="button" class="link" data-ho="reset">Back to the usual order</button></div>'; }
 const hint = hoCustom() ? '' : '<p class="hoarr m">Tip: hold any card to arrange your Home.</p>';
 if (!hoCustom()) return h + hint;
 const {top, by} = hoSplit(h); return ohtml(top) + hoOrder(HOMEP).filter(k => !(HOMEP.hide || []).includes(k)).map(k => ohtml(by[k])).join(''); }
const _vHomeO = vHome; vHome = (...a) => hoApply(_vHomeO(...a));
// Don't redraw Home in the middle of a drag; leaving Home drops unsaved changes.
const _renderO = render; render = (...a) => { if (hoDrag) { hoPend = true; return; } if (HOA && ui.tab !== 'home') HOA = null;
 document.body.classList.toggle('hoon', !!HOA); return _renderO(...a); };
// Write the on-screen order back into the draft: the cards showing take the slots they had, in their new order.
function hoFromDom(){ const L = $('#hoList'); if (!L || !HOA) return; const dom = [...L.querySelectorAll('.hogrp')].map(g => g.dataset.hk), full = hoOrder(HOA);
 let i = 0; HOA.order = full.map(k => dom.includes(k) ? dom[i++] : k);
 const gs = [...L.querySelectorAll('.hogrp')]; gs.forEach((g, j) => { g.querySelector('[data-ho=up]').disabled = !j; g.querySelector('[data-ho=down]').disabled = j === gs.length - 1; }); }
function hoStart(k){ HOA = {order: hoOrder(HOMEP), hide: ((HOMEP && HOMEP.hide) || []).slice()}; try { navigator.vibrate && navigator.vibrate(15); } catch(e) {}
 try { getSelection().removeAllRanges(); } catch(e) {} render(); const g = document.querySelector('.hogrp[data-hk="' + k + '"]'); if (g) g.scrollIntoView({block: 'center'}); }
// Hold to start (half a second, without moving).
{ let tm = null, x0 = 0, y0 = 0, eatUntil = 0;
 const stop = () => { clearTimeout(tm); tm = null; };
 document.addEventListener('pointerdown', e => { stop(); if (HOA || ui.tab !== 'home' || !hoOK() || e.button > 0) return;
  const c = e.target.closest('#main > .card, #main > details.card'), k = c && hoKey(c); if (!k) return;
  x0 = e.clientX; y0 = e.clientY; tm = setTimeout(() => { tm = null; eatUntil = Date.now() + 800; hoStart(k); }, 500); });
 document.addEventListener('pointermove', e => { if (tm && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
 ['pointerup', 'pointercancel', 'scroll'].forEach(n => document.addEventListener(n, stop, true));
 document.addEventListener('contextmenu', e => { if ((tm || Date.now() < eatUntil) && e.target.closest('#main')) e.preventDefault(); });
 document.addEventListener('click', e => { if (Date.now() < eatUntil) { e.preventDefault(); e.stopPropagation(); eatUntil = 0; } }, true); }
// Drag by the card's bar.
document.addEventListener('pointerdown', e => { const bar = e.target.closest('.hoctl'); if (!bar || !HOA || e.target.closest('button')) return;
 const g = bar.parentElement, r = g.getBoundingClientRect(); e.preventDefault();
 hoDrag = {g, off: e.clientY - r.top, id: e.pointerId}; g.classList.add('drag'); try { g.setPointerCapture(e.pointerId); } catch(er) {} });
document.addEventListener('pointermove', e => { const d = hoDrag; if (!d || e.pointerId !== d.id) return; e.preventDefault(); const g = d.g, y = e.clientY;
 if (y < 70) scrollBy(0, -14); else if (y > innerHeight - 110) scrollBy(0, 14);
 const prev = g.previousElementSibling, next = g.nextElementSibling, mid = el => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
 if (prev && y < mid(prev)) g.parentElement.insertBefore(g, prev); else if (next && y > mid(next)) g.parentElement.insertBefore(next, g);
 g.style.transform = ''; const nat = g.getBoundingClientRect().top; g.style.transform = 'translateY(' + (y - d.off - nat) + 'px)'; }, {passive: false});
const hoDrop = e => { const d = hoDrag; if (!d || e.pointerId !== d.id) return; d.g.style.transform = ''; d.g.classList.remove('drag'); hoDrag = null; hoFromDom(); if (hoPend) { hoPend = false; render(); } };
document.addEventListener('pointerup', hoDrop); document.addEventListener('pointercancel', hoDrop);
document.addEventListener('click', e => { const b = e.target.closest('[data-ho]'); if (!b) return; e.preventDefault(); const a = b.dataset.ho, g = b.closest('.hogrp');
 if (a === 'cancel') { HOA = null; return render(); }
 if (a === 'save') { hoSave(HOA); HOA = null; render(); return toast('Home saved. Hold any card to change it again.', {icon: 'ok'}); }
 if (a === 'reset') { HOA = {order: HKEYS.slice(), hide: []}; render(); return toast('Back to the usual order. Tap Save to keep it.', {icon: 'ok'}); }
 if (!g || !HOA) return; const k = g.dataset.hk;
 if (a === 'hide') { const i = HOA.hide.indexOf(k); if (i >= 0) HOA.hide.splice(i, 1); else HOA.hide.push(k); g.classList.toggle('off', i < 0); b.textContent = i < 0 ? 'Show' : 'Hide'; return; }
 const s = a === 'up' ? g.previousElementSibling : g.nextElementSibling; if (!s) return;
 if (a === 'up') g.parentElement.insertBefore(g, s); else g.parentElement.insertBefore(s, g);
 hoFromDom(); const f = g.querySelector('[data-ho="' + a + '"]'); if (f && !f.disabled) f.focus(); else b.blur(); g.scrollIntoView({block: 'nearest'}); });
{ const _kl = kitaListen; kitaListen = unsubs => { _kl(unsubs); if (!KITA || !HH || !fs) return; HOMEP = null;
  unsubs.push(FB.onSnapshot(homeDoc(), s => { HOMEP = s.data() || null; render(); }, e => console.warn('home', e.code))); }; }
if (DEMO) try { HOMEP = JSON.parse(localStorage.getItem('rk-demo:home') || 'null'); } catch(e) {}
