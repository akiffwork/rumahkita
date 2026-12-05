/* ---------- Rumah Kita: "Want to try?" sign-up on the sign-in page ----------
   For people who are not invited yet. They leave their name, email and phone; it lands in interest/{email}
   (one entry per email, no sign-in needed, nobody but Rumah Kita admins can read it). Admins see the count
   and the newest few in the Admin tab, and download the whole list as a CSV file (opens in Excel or Sheets). */
const KW_SPOTS = 10;
const kwShow = () => KITA && !DEMO && fs && (mode === 'signin' || (mode === 'nohome' && !kitaInvited && !kitaSuper));
let kwSent = (() => { try { return localStorage.getItem('rk:wish') || ''; } catch(e) { return ''; } })();
const kwEmailOk = v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) && v.length < 120;
const kwPhone = v => String(v || '').replace(/[^\d+]/g, '');
const kwPhoneOk = v => /^\+?\d{9,15}$/.test(kwPhone(v));
function kwCard(){ const e = mode === 'nohome' && user ? em() : '';
 if (kwSent) return '<div class="card kwish" id="kwish"><h3>You\'re on the list 🎉</h3><p class="note" style="margin:0">Thank you! We\'ll contact you at ' + esc(kwSent) + ' when there\'s a spot for your family.</p></div>';
 return '<div class="card kwish" id="kwish"><h3>Want to try Rumah Kita?</h3>'
  + '<p class="note" style="margin:0 0 4px">We\'re opening <b>Rumah Kita Lite</b> to the first <b>' + KW_SPOTS + ' families</b> to try. It\'s free. Leave your details and we\'ll send an invite to your Google email when your spot is ready.</p>'
  + '<form id="kwForm" class="stack" novalidate>'
  + field('Your name', inp('kwn', user && user.displayName || '', 'autocomplete="name" maxlength="60" placeholder="e.g. Aisyah"'))
  + field('Google email', inp('kwe', e, 'type="email" autocomplete="email" maxlength="119" placeholder="name@gmail.com"' + (e ? ' readonly' : '')))
  + field('Phone (WhatsApp)', inp('kwp', '', 'type="tel" autocomplete="tel" maxlength="20" placeholder="e.g. 012-345 6789"'))
  + field('Who is at home? (optional)', inp('kwh', '', 'maxlength="80" placeholder="e.g. husband, wife and 2 kids"'))
  + '<div id="kwMsg" class="note" style="color:var(--chili)"></div>'
  + '<button class="btn" type="submit" style="margin-top:6px">I want to try</button></form>'
  + '<p class="note">We only use these details to contact you about trying Rumah Kita.</p></div>'; }
const _renderW = render; render = (...a) => { const r = _renderW(...a); try { if (kwShow() && !$('#kwish')) { const m = $('#main'); if (m) m.insertAdjacentHTML('beforeend', kwCard()); } } catch(e) {} return r; };
document.addEventListener('submit', async e => { if (e.target.id !== 'kwForm') return; e.preventDefault(); const f = e.target, msg = $('#kwMsg'), b = f.querySelector('button[type=submit]');
 const name = f.kwn.value.trim(), email = f.kwe.value.trim().toLowerCase(), phone = kwPhone(f.kwp.value), home = f.kwh.value.trim();
 const bad = !name ? 'Please write your name.' : !kwEmailOk(email) ? 'Please check your email.' : !kwPhoneOk(phone) ? 'Please check your phone number (numbers only, like 0123456789).' : '';
 if (bad) { msg.textContent = bad; return; } msg.textContent = ''; b.disabled = true;
 try { await FB.setDoc(FB.doc(fs, 'interest', email), {name, email, phone, ...(home ? {home} : {}), at: FB.serverTimestamp()}); }
 catch(er) { b.disabled = false; if (er && er.code === 'permission-denied') { /* this email already left its details */ } else { msg.textContent = 'Could not send. Check your internet and try again.'; return; } }
 kwSent = email; try { localStorage.setItem('rk:wish', email); } catch(er) {} const c = $('#kwish'); if (c) c.outerHTML = kwCard(); toast('Thank you! You\'re on the list.', {icon: 'heart'}); });

/* Admin tab: the count, the newest three, and the full list as a download. */
let kwList = [], kwL = false;
function kwLoad(){ if (!kitaSuper || !kitaUnsubs || kwL) return; kwL = true;
 kitaUnsubs.push(FB.onSnapshot(FB.collection(fs, 'interest'), s => { kwList = s.docs.map(d => ({id: d.id, ...d.data()})).map(x => ({...x, t: x.at && x.at.toDate ? x.at.toDate() : null})).sort((a, b) => (b.t || 0) - (a.t || 0)); render(); }, () => { kwList = []; })); }
const kwWhen = t => t ? t.toLocaleString('en-MY', {timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) : '';
const kwInvited = x => kitaInvites.some(i => i.id === x.id) || kitaHHs.some(h => h.id === x.id || (h.members || []).includes(x.id));
function kwAdminCard(){ kwLoad(); const n = kwList.length, inv = kitaInvites.length;
 return '<div class="card"><h3>Want to try <span class="m">' + n + '</span></h3><p class="note" style="margin-top:0">People who left their details on the sign-in page. ' + inv + ' of ' + KW_SPOTS + ' Lite spots invited so far.</p>'
  + (n ? kwList.slice(0, 3).map(x => '<div class="row"><div class="main"><div class="t">' + esc(x.name || x.id) + '</div><div class="m">' + esc(x.id) + ' · ' + esc(kwWhen(x.t)) + (kwInvited(x) ? ' · invited' : '') + '</div></div>' + (kwInvited(x) ? '' : '<button type="button" class="link" data-kwinv="' + esc(x.id) + '">Invite</button>') + '</div>').join('')
     + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn" data-kwdl>Download list (' + n + ')</button></div><p class="note">A CSV file with name, email, phone, who is at home, date and whether invited. Opens in Excel or Google Sheets.</p>'
     : '<p class="note">Nobody yet. The form shows on the sign-in page for anyone who isn\'t invited.</p>') + '</div>'; }
const _kitaAdminViewW = kitaAdminView; kitaAdminView = (...a) => { const h = _kitaAdminViewW(...a); if (!h) return h; const i = h.indexOf('<div class="card"><h3>Families invited'); return i < 0 ? h + kwAdminCard() : h.slice(0, i) + kwAdminCard() + h.slice(i); };
function kwCsv(){ const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
 const rows = [['Name', 'Email', 'Phone', 'Who is at home', 'Date (Malaysia)', 'Invited'], ...kwList.map(x => [x.name, x.id, x.phone ? '="' + x.phone + '"' : '', x.home, x.t ? x.t.toLocaleString('en-CA', {timeZone: 'Asia/Kuala_Lumpur', hourCycle: 'h23'}).replace(',', '') : '', kwInvited(x) ? 'Yes' : 'No'])];
 const blob = new Blob(['﻿' + rows.map(r => r.map((v, i) => i === 2 && v ? v : q(v)).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'});
 const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'rumahkita-want-to-try-' + today() + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
document.addEventListener('click', e => { if (e.target.closest('[data-kwdl]')) { e.preventDefault(); kwCsv(); return; }
 const b = e.target.closest('[data-kwinv]'); if (!b || !kitaSuper) return; e.preventDefault(); const id = b.dataset.kwinv;
 FB.setDoc(FB.doc(fs, 'invites', id), {by: em(), at: new Date().toISOString(), note: 'From Want to try'}).then(() => toast(id + ' can start a household. Send them ' + location.origin + location.pathname, {icon: 'ok', ms: 8000})).catch(er => toast('Could not invite (' + (er.code || 'error') + ')', {icon: 'err'})); });
