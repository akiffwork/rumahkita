/* ---------- Rumah Kita: Admin tab ----------
   Everything only Rumah Kita admins (rumahConfig/admins) can see lives here, in its own bottom tab:
   testing switches for their own home, families invited, and every household's plan.
   The Household sheet keeps only what the family's own owner and co-admins manage. */
TITLES.admin = ['Admin', 'Rumah Kita settings. Only you see this tab.'];
const kitaAdminOn = () => KITA && kitaSuper && !kidMode();
function kitaAdminView(){ if (!kitaAdminOn()) return '';
 kitaHouseholds_();
 const plus = hhDoc && hhDoc.plan === 'plus';
 let h = '<div class="card"><h3>Test on your own home</h3><p class="note" style="margin-top:0">Switches ' + esc(settings().name || 'this home') + ' between plans for real (no payment), so you can see what each family gets.</p>'
  + '<div class="chips" style="margin-bottom:10px"><button type="button" class="chip' + (plus ? '' : ' on') + '" data-ktest="lite">Lite</button><button type="button" class="chip' + (plus ? ' on' : '') + '" data-ktest="plus">Plus</button></div>'
  + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost" data-ktest="kids">Preview kids view</button><button type="button" class="btn ghost" data-ktest="guide">Preview setup guide</button></div>'
  + '<p class="note">The kids preview opens without the PIN; Exit brings you straight back. The setup guide preview runs the new-family steps for the plan above as if this home were empty, and saves nothing.</p></div>';
 h += '<div class="card"><h3>Families invited <span class="m">' + kitaInvites.length + '</span></h3><p class="note" style="margin-top:0">Each invited Google email can start one household and becomes its owner. Invites go out on WhatsApp.</p>'
  + kitaInvites.map(i => '<div class="row"><div class="main"><div class="t">' + esc(i.id) + '</div><div class="m">' + esc(i.note || 'Invited') + (i.at ? ' · ' + esc(new Date(i.at).toLocaleString('en-MY', {timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'})) : '') + (i.by ? ' · by ' + esc(i.by === em() ? 'you' : i.by) : '') + (kitaHHs.some(h => h.id === i.id) ? ' · home started' : ' · not started yet') + '</div></div>' + (i.phone ? '<button type="button" class="link" data-kwa="' + esc(i.id) + '">WhatsApp</button>' : '') + '<button type="button" class="link" data-kinv="' + esc(i.id) + '">Remove</button></div>').join('')
  + '<div class="kinvrow">' + inp('kinvite', '', 'type="email" placeholder="Family\'s Google email" autocomplete="off"') + '</div><div class="kinvrow">' + inp('kinvphone', '', 'type="tel" placeholder="Their WhatsApp number" autocomplete="off"') + '<button type="button" class="btn" data-kact="invite">Invite</button></div><p class="note">Invite saves the email and opens WhatsApp with a ready message to send.</p></div>';
 h += '<div class="card"><h3>Households and plans <span class="m">' + kitaHHs.length + '</span></h3><p class="note" style="margin-top:0">Tap the chip to switch a home between Lite and Plus.</p>'
  + kitaHHs.map(x => '<div class="row"><div class="main"><div class="t">' + esc(x.name || x.id) + (x.id === HH ? ' <span class="m">(yours)</span>' : '') + '</div><div class="m">' + esc(x.owner) + ' · ' + (x.members || []).length + ' signed in' + (x.plan === 'plus' && x.plusUntil ? ' · Plus until ' + esc(String(x.plusUntil).slice(0, 10)) : '') + '</div></div><button type="button" class="chip' + (x.plan === 'plus' ? ' on' : '') + '" data-kplan="' + esc(x.id) + '">' + (x.plan === 'plus' ? 'Plus' : 'Lite') + '</button></div>').join('') + '</div>';
 return h; }
// After an admin change: redraw the Admin tab, or reopen the Household sheet if that is where it came from.
const kitaAfter = () => ui.tab === 'admin' ? render() : settingsForm();
function kitaAdminNav(){ const w = document.querySelector('nav.tabs .wrap'); if (!w) return;
 if (!w.querySelector('[data-t=admin]')) w.insertAdjacentHTML('beforeend', '<a href="#admin" data-t="admin" class="kadminonly"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>Admin</a>');
 document.body.classList.toggle('kadmin', kitaAdminOn()); document.body.classList.toggle('onadmin', ui.tab === 'admin'); }
const _renderA = render; render = (...a) => { if (ui.tab === 'admin' && !kitaAdminOn() && (mode === 'db' || mode === 'local')) ui.tab = 'home';
 const r = _renderA(...a); try { kitaAdminNav(); document.querySelectorAll('nav.tabs a[data-t=admin]').forEach(x => x.classList.toggle('on', ui.tab === 'admin')); } catch(e) {} return r; };
document.addEventListener('click', e => { if (!e.target.closest('[data-kgoadmin]')) return; e.preventDefault(); closeSheet(); location.hash = 'admin'; });
document.addEventListener('click', e => { const b = e.target.closest('[data-kwa]'); if (!b || !kitaSuper) return; e.preventDefault(); const i = kitaInvites.find(x => x.id === b.dataset.kwa); if (i) kwWaOpen(i.phone, i.name, i.id); });
