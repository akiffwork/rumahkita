
/* ---------- Rumah Kita: one free month of Plus for every new home ----------
   Akeep: a newly joined family gets Plus free for a month, with a countdown; if they don't buy, back to Lite.
   functions trialStart turns a new household to {plan: 'plus', plusUntil: +30 days, trial: true}; plusExpire
   moves it back to Lite when plusUntil passes (trial stays true, so we can say the trial ended); paying
   clears trial and adds the paid months after the trial's last day. */
const ktUntil = () => hhDoc && hhDoc.plusUntil && hhDoc.plusUntil.toMillis ? hhDoc.plusUntil.toMillis() : 0;
const ktOn = () => KITA && !!hhDoc && hhDoc.trial === true && hhDoc.plan === 'plus' && ktUntil() > Date.now();
const ktLeft = () => Math.max(1, Math.ceil((ktUntil() - Date.now()) / 864e5));
const ktEnded = () => KITA && !!hhDoc && hhDoc.trial === true && hhDoc.plan !== 'plus';
const ktEndSeen = () => { try { return localStorage.getItem('rk:trialEnd:' + HH) === '1'; } catch(e) { return false; } };
function ktCard(){ const n = ktLeft(), pct = Math.round(Math.min(30, n) / 30 * 100), soon = n <= 7;
 return '<div class="card ktrial' + (soon ? ' soon' : '') + '"><div class="kthead"><span class="plustag">' + PLUS_I + 'Plus</span><b>Free trial: ' + n + ' day' + (n === 1 ? '' : 's') + ' left</b></div>'
  + '<div class="ktbar"><i style="width:' + pct + '%"></i></div>'
  + '<p class="note" style="margin:6px 0 0">' + (soon ? 'On ' + esc(plusUntilTxt()) + ' your home goes back to Lite. Keep kids, your own money, House and Tax by staying on Plus.' : 'Everything in Plus is on for your whole home until ' + esc(plusUntilTxt()) + '. Try the kids view, House and Tax.') + '</p>'
  + '<div class="kfoot"><span></span>' + (hhIsAdmin() ? '<button type="button" class="btn sm" data-plus="trial">Keep Plus</button>' : '<span class="m">Ask ' + esc(kitaOwnerName()) + ' to keep Plus</span>') + '</div></div>'; }
function ktEndCard(){ return '<div class="card ktrial"><div class="kthead"><span class="plustag">' + PLUS_I + 'Plus</span><b>Your free month of Plus has ended</b></div>'
  + '<p class="note" style="margin:6px 0 0">Your home is on Lite now. Nothing you saved is lost: it comes back when you get Plus.</p>'
  + '<div class="kfoot"><button type="button" class="link" data-kt="ok">OK</button>' + (hhIsAdmin() ? '<button type="button" class="btn sm" data-plus="trial">Get Plus</button>' : '') + '</div></div>'; }
const _vHomeT = vHome; vHome = (...a) => { const h = _vHomeT(...a); if (mode !== 'db' || kidMode()) return h;
 return ktOn() ? ktCard() + h : ktEnded() && !ktEndSeen() ? ktEndCard() + h : h; };
document.addEventListener('click', e => { const b = e.target.closest('[data-kt]'); if (!b) return; e.preventDefault(); try { localStorage.setItem('rk:trialEnd:' + HH, '1'); } catch(er) {} render(); });
