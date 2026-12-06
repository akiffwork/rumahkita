
/* ---------- Rumah Kita: when a home goes from Plus back to Lite ----------
   Lite is for 2 grown-ups. With more people (added during Plus or the free month), the owner and one other
   adult (households.keep, chosen by the owner; set by functions planKeep if missing) keep using the home.
   Everyone else, and children on their own sign-in, see a "paused" screen. Nothing is deleted, and they
   come back as soon as the home is on Plus again. firestore.rules active(h) enforces the same thing.
   A shared phone left in the kids view shows a paused note; a parent exits with the PIN. */
const kpActive = () => !KITA || !hhDoc || !user || hhDoc.plan === 'plus' || em() === hhDoc.owner
 || (!(hhDoc.kids || []).includes(em()) && ((hhDoc.members || []).length <= LITE_ADULTS || em() === hhDoc.keep));
let kpWas = false;
function kpCard(){ const kid = (hhDoc.kids || []).includes(em());
 return '<div class="card" style="margin-top:8px">' + empty(kid ? 'Your sign-in is paused' : 'Your sign-in is paused for now',
  esc(hhDoc.name || 'This home') + ' is on Rumah Kita Lite, which is for 2 grown-ups' + (kid ? '. Your own sign-in is part of Plus.' : ', so ' + esc(em()) + ' is paused.') + ' Nothing is lost: your chores, notes and points are all kept, and you are back in as soon as ' + esc(kitaOwnerName()) + ' gets Plus.',
  'Use another account', 'signout') + '</div>'; }
function kpKidCard(){ return '<div class="card"><h3>The kids view is resting</h3><p class="note" style="margin:0">This home is on Rumah Kita Lite now, and the kids view is part of Plus. Your points and wishes are all kept. Ask Mama or Papa to tap 🔒 Exit.</p></div>'; }
const _renderKP = render; render = (...a) => { const r = _renderKP(...a);
 try { if (KITA && hhDoc && user && !kpActive()) { kpWas = true; document.body.setAttribute('data-gate', ''); const m = $('#main'); if (m) m.innerHTML = kpCard(); }
  else if (kpWas && hhDoc && kpActive()) { kpWas = false; location.reload(); }
  else if (KITA && mode === 'db' && kidMode() && !isPlus() && !kitaPreview && ui.tab === 'home') { const m = $('#main'); if (m) m.insertAdjacentHTML('afterbegin', kpKidCard()); } } catch(e) {}
 return r; };
// Owner on Lite with more than 2 grown-ups: pick who keeps using the home.
function kpPick(){ if (!KITA || !hhDoc || isPlus() || !hhIsOwner()) return '';
 const others = (hhDoc.members || []).filter(e => e !== hhDoc.owner && !(hhDoc.kids || []).includes(e)); if ((hhDoc.members || []).length <= LITE_ADULTS) return '';
 const nm = e => { const m = S.members.find(x => (x.email || '').toLowerCase() === e); return m ? esc(m.name) + ' · ' + esc(e) : esc(e); };
 return '<label>On Lite: who uses Rumah Kita with you?</label><p class="note" style="margin-top:0">Lite is for 2 grown-ups. The others are paused, not removed, and come back when you get Plus.</p>'
  + others.map(e => '<div class="row" style="border:0;padding:4px 0"><div class="main"><div class="t" style="font-size:15px">' + nm(e) + '</div><div class="m">' + (e === hhDoc.keep ? 'Uses Rumah Kita with you' : 'Paused') + '</div></div>' + (e === hhDoc.keep ? '' : '<button type="button" class="btn ghost sm" data-kkeep="' + esc(e) + '">Choose</button>') + '</div>').join('')
  + ((hhDoc.kids || []).length ? '<p class="note">Children\'s own sign-ins are paused on Lite.</p>' : ''); }
const _kitaPlanRowKP = kitaPlanRow; kitaPlanRow = (...a) => _kitaPlanRowKP(...a) + kpPick();
document.addEventListener('click', async e => { const b = e.target.closest('[data-kkeep]'); if (!b) return; e.preventDefault();
 try { await FB.updateDoc(FB.doc(fs, 'households', HH), {keep: b.dataset.kkeep}); toast('Done. The others are paused until you get Plus.', {icon: 'ok'}); }
 catch(er) { toast('Could not change it (' + (er.code || 'error') + ')', {icon: 'err'}); } });
