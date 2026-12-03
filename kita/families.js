/* ---------- Rumah Kita: families, roles and invites ----------
   Inserted into app.js by tools/sync-household.py. Only active when config.js has no HOUSEHOLD (KITA mode).
   households/{id}: {name, owner, admins:[emails], members:[emails], plan, at}. id = the owner's email.
   owner    = the family who was invited (the payer). Can add/remove anyone and make co-admins.
   admins   = owner + co-admins. Can add/remove members (not other admins).
   members  = everyone who can sign in. Members cannot invite.
   kids     = members who are children signing in on their own phone (Plus). They only get the kids view.
   invites/{email}: written by Rumah Kita admins (rumahConfig/admins.emails) so that email can start a household. */
const KITA = !HOUSEHOLD;
let hhDoc = null, kitaSuper = false, kitaInvited = false, kitaInvites = [], kitaStart = () => location.reload(), kitaUnsubs = null, kitaInvL = false;
const em = () => user ? user.email.toLowerCase() : '';
const hhIsOwner = () => !!(hhDoc && hhDoc.owner === em());
const hhIsAdmin = () => !KITA || !!(hhDoc && (hhDoc.admins || []).includes(em()));
const emailOk = v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
function kitaKeep(id){ try { if (id) localStorage.setItem('rk:hh', id); else localStorage.removeItem('rk:hh'); } catch(e) {} }

// Which household is mine? 'ok' (HH set), 'none' (not in any), or 'ok' from the phone's memory when offline.
async function kitaFind(){ hhDoc = null; kitaSuper = false; kitaInvited = false;
 kitaInvL = false; FB.getDoc(FB.doc(fs, 'rumahConfig', 'admins')).then(a => { kitaSuper = a.exists() && (a.data().emails || []).includes(em()); kitaInvites_(); render(); }).catch(() => {});
 let last = ''; try { last = localStorage.getItem('rk:hh') || ''; } catch(e) {}
 try { const q = await FB.getDocs(FB.query(FB.collection(fs, 'households'), FB.where('members', 'array-contains', em())));
  if (!q.empty) { const d = q.docs.find(x => x.id === last) || q.docs[0]; HH = d.id; hhDoc = d.data(); kitaKeep(HH); return 'ok'; }
  kitaKeep('');
  try { kitaInvited = (await FB.getDoc(FB.doc(fs, 'invites', em()))).exists(); } catch(e) {}
  try { kitaSuper = (await FB.getDoc(FB.doc(fs, 'rumahConfig', 'admins'))).data().emails.includes(em()); } catch(e) {}
  return 'none'; }
 catch(e) { if (last) { HH = last; return 'ok'; } return 'none'; } }

// Live copy of my household's access list; if I am removed, show the closed door.
function kitaListen(unsubs){ if (!KITA || !HH) return;
 unsubs.push(FB.onSnapshot(FB.doc(fs, 'households', HH), s => { if (!s.exists()) return; hhDoc = s.data(); if (!(hhDoc.members || []).includes(em())) { kitaKeep(''); mode = 'denied'; } render(); }, e => { if (e.code === 'permission-denied') { kitaKeep(''); mode = 'denied'; render(); } }));
 kitaUnsubs = unsubs; kitaInvites_(); kitaReturn(); }
// Rumah Kita admins only: live list of invited families.
function kitaInvites_(){ if (!kitaSuper || !kitaUnsubs || kitaInvL) return; kitaInvL = true;
 kitaUnsubs.push(FB.onSnapshot(FB.collection(fs, 'invites'), s => { kitaInvites = s.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => String(b.at).localeCompare(String(a.at))); render(); }, () => { kitaInvites = []; })); }

async function kitaCreate(f){ const name = f.hname.value.trim() || 'Rumah Kita', mine = f.myname.value.trim() || (user.displayName || '').split(' ')[0] || 'Me';
 const id = em(), at = new Date().toISOString(), t = toast('Setting up ' + name + '…', {icon: 'busy', ms: 0});
 try { await FB.setDoc(FB.doc(fs, 'households', id), {name, owner: id, admins: [id], members: [id], plan: 'lite', at});
  HH = id; hhDoc = {name, owner: id, admins: [id], members: [id], plan: 'lite'}; kitaKeep(id);
  await FB.setDoc(FB.doc(fs, 'households', id, 'settings', 'home'), {name});
  await FB.setDoc(FB.doc(fs, 'households', id, 'members', rid()), {name: mine, color: COLORS[0], role: f.myrole.value, email: id, ex: false});
  t.update('Welcome home! Add your husband or wife under Household.', {icon: 'party', ms: 7000}); kitaStart(); }
 catch(e) { t.update('Could not set up the household (' + (e.code || 'error') + '). Try again.', {icon: 'err', ms: 6000}); } }

function kitaNoHome(){ const can = kitaInvited || kitaSuper;
 return '<div class="card" style="margin-top:8px">' + (can
  ? '<h3>Start your household</h3><p class="note" style="margin:0 0 12px">You\'re invited to Rumah Kita. Set up your home, then add your husband or wife with their Google email so they can join.</p><form id="kitaNew" class="stack">'
    + field('Household name', inp('hname', '', 'placeholder="e.g. Rumah Kita"'))
    + '<div class="two"><div>' + field('Your name', inp('myname', (user.displayName || '').split(' ')[0])) + '</div><div>' + field('You are', '<select name="myrole">' + ROLES.filter(r => r !== 'Child').map(r => opt(r, r, 'Husband')).join('') + '</select>') + '</div></div>'
    + '<button class="btn" type="submit" style="margin-top:12px">Start our household</button></form><p class="note">Signed in as ' + esc(em()) + '. <button type="button" class="link" data-act="signout">Use another account</button></p>'
  : empty('Not part of a household yet', esc(em()) + ' isn\'t in a Rumah Kita household. If your husband or wife already uses it, ask them to add this email under Household. To start your own, ask the person who shared Rumah Kita with you to invite you.', 'Use another account', 'signout')) + '</div>'; }

// Household sheet: who can sign in, and (for Rumah Kita admins) which families are invited.
function kitaSection(){ if (!KITA || !hhDoc) return ''; const owner = hhIsOwner(), admin = hhIsAdmin(), admins = hhDoc.admins || [];
 const who = e => { const m = S.members.find(x => (x.email || '').toLowerCase() === e); return m ? esc(m.name) + ' · ' : ''; };
 const badge = e => e === hhDoc.owner ? 'Owner' : admins.includes(e) ? 'Co-admin' : (hhDoc.kids || []).includes(e) ? 'Child · kids view only' : 'Member';
 let h = '<label>Who can sign in</label><p class="note" style="margin-top:0">' + (admin ? 'Add the Google email each person signs in with. Co-admins can add and remove people too.' : 'Only ' + esc(hhDoc.owner) + ' or a co-admin can add people.') + '</p>'
  + (hhDoc.members || []).map(e => '<div class="row" style="border:0;padding:4px 0;flex-wrap:wrap;gap:6px"><div class="main"><div class="t" style="font-size:15px">' + who(e) + esc(e) + '</div><div class="m">' + badge(e) + '</div></div>'
   + (owner && e !== hhDoc.owner ? '<button type="button" class="link" data-kadm="' + esc(e) + '">' + (admins.includes(e) ? 'Remove co-admin' : 'Make co-admin') + '</button>' : '')
   + (admin && e !== em() && e !== hhDoc.owner && (owner || !admins.includes(e)) ? '<button type="button" class="link" data-krm="' + esc(e) + '" style="color:var(--chili)">Remove</button>' : '') + '</div>').join('');
 if (admin) h += '<div class="two" style="grid-template-columns:minmax(0,1fr) auto;margin-top:6px">' + inp('kadd', '', 'type="email" placeholder="Their Google email" autocomplete="off"') + '<button type="button" class="btn" data-kact="add">Add</button></div>';
 if (kitaSuper) h += '<label>Families invited to Rumah Kita</label><p class="note" style="margin-top:0">Only Rumah Kita admins see this. Each invited email can start one household and becomes its owner.</p>'
  + kitaInvites.map(i => '<div class="row" style="border:0;padding:4px 0"><div class="main"><div class="t" style="font-size:15px">' + esc(i.id) + '</div><div class="m">' + esc(i.note || 'Invited') + '</div></div><button type="button" class="link" data-kinv="' + esc(i.id) + '">Remove</button></div>').join('')
  + '<div class="two" style="grid-template-columns:minmax(0,1fr) auto;margin-top:6px">' + inp('kinvite', '', 'type="email" placeholder="Family\'s Google email" autocomplete="off"') + '<button type="button" class="btn" data-kact="invite">Invite</button></div>';
 return h; }

async function kitaHH(patch, ok){ try { await FB.updateDoc(FB.doc(fs, 'households', HH), patch); if (ok) toast(ok, {icon: 'ok'}); setTimeout(settingsForm, 60); return true; }
 catch(e) { toast('Could not save (' + (e.code || 'error') + ')', {icon: 'err'}); return false; } }
document.addEventListener('click', e => { const b = e.target.closest('[data-kact],[data-krm],[data-kadm],[data-kinv]'); if (!b || !KITA) return; e.preventDefault(); const d = b.dataset, f = $('#sheetForm') && $('#sheetForm').elements;
 if (d.kact === 'add') { const v = (f.kadd.value || '').trim().toLowerCase(); if (!emailOk(v)) return f.kadd.focus(); if ((hhDoc.members || []).includes(v)) return toast(v + ' is already in', {icon: 'info'});
  if (!isPlus() && (hhDoc.members || []).length >= LITE_ADULTS) return plusSheet('adults');
  return kitaHH({members: FB.arrayUnion(v)}, v + ' can now sign in. Send them ' + location.origin + location.pathname); }
 if (d.krm) { if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Tap to confirm'; return; } return kitaHH({members: FB.arrayRemove(d.krm), admins: FB.arrayRemove(d.krm), kids: FB.arrayRemove(d.krm)}, d.krm + ' removed'); }
 if (d.kadm) { const on = (hhDoc.admins || []).includes(d.kadm); return kitaHH({admins: on ? FB.arrayRemove(d.kadm) : FB.arrayUnion(d.kadm)}, on ? d.kadm + ' is a member now' : d.kadm + ' is a co-admin now'); }
 if (d.kact === 'invite') { const v = (f.kinvite.value || '').trim().toLowerCase(); if (!emailOk(v)) return f.kinvite.focus();
  return FB.setDoc(FB.doc(fs, 'invites', v), {by: em(), at: new Date().toISOString()}).then(() => { toast(v + ' can start a household. Send them ' + location.origin + location.pathname, {icon: 'ok', ms: 8000}); setTimeout(settingsForm, 60); }).catch(er => toast('Could not invite (' + (er.code || 'error') + ')', {icon: 'err'})); }
 if (d.kinv) { if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Tap to confirm'; return; } return FB.deleteDoc(FB.doc(fs, 'invites', d.kinv)).then(() => setTimeout(settingsForm, 60)).catch(er => toast('Could not remove (' + (er.code || 'error') + ')', {icon: 'err'})); }
});
document.addEventListener('submit', e => { if (e.target.id !== 'kitaNew') return; e.preventDefault(); kitaCreate(e.target.elements); });


// Children with their own Google account (Plus): their email is on their member card and in hhDoc.kids.
// Signed in as a child = always the kids view, no PIN, and "Exit" becomes "Sign out".
// What a child's own account may read (firestore.rules says the same).
const KID_COLS = ['members','chores','settings','notes','rewards','redeems','wishes','events','meals','lists'];
const kitaCol = c => !kitaKid() || KID_COLS.includes(c);
const kitaKid = () => KITA && !!hhDoc && (hhDoc.kids || []).includes(em());
const _kitaRender = render;
render = (...a) => { if (kitaKid()) { const m = S.members.find(x => (x.email || '').toLowerCase() === em()); kidId = m ? m.id : ''; }
 try { return _kitaRender(...a); } catch(e) { kitaOops(e, 'page ' + ((typeof ui !== 'undefined' && ui.tab) || '')); } };
// If something breaks, say so on screen (once per message) so families can send us a screenshot.
const kitaOopsSeen = new Set();
function kitaOops(e, where){ const msg = String((e && (e.message || e.reason && e.reason.message || e.reason)) || e || 'error').slice(0, 140); console.error('Rumah Kita', where, e);
 if (kitaOopsSeen.has(msg)) return; kitaOopsSeen.add(msg);
 try { toast('Something went wrong (' + where + '): ' + msg + '. Please send a screenshot to Rumah Kita.', {icon: 'err', ms: 15000}); } catch(x) {} }
window.addEventListener('error', e => { if (e && e.message && !/ResizeObserver|Script error/.test(e.message)) kitaOops(e.error || e.message, (e.filename || '').split('/').pop() + ':' + (e.lineno || '')); });
const _exitKidForm = exitKidForm;
exitKidForm = (...a) => kitaKid() ? openSheet({title: 'Sign out?', submit: 'Sign out', body: '<p class="note">You are signed in as ' + esc(em()) + '. Sign out to give this phone to someone else.</p>', onSubmit: () => { signOut(); }}) : _exitKidForm(...a);
// Admins keep hhDoc.kids (and members) in step with the children's emails on their member cards.
let kitaKidT = 0;
function kitaSyncKids(){ clearTimeout(kitaKidT); kitaKidT = setTimeout(() => { if (!KITA || !hhDoc || !hhIsAdmin()) return;
 const want = [...new Set(S.members.filter(m => m.role === 'Child' && !m.ex && emailOk((m.email || '').toLowerCase())).map(m => m.email.toLowerCase()))].filter(e => !(hhDoc.admins || []).includes(e)).sort();
 const have = (hhDoc.kids || []).slice().sort(); if (want.join() === have.join()) return;
 if (!isPlus() && want.length > have.length) return;
 const gone = have.filter(e => !want.includes(e)), add = want.filter(e => !have.includes(e));
 const members = [...(hhDoc.members || []).filter(e => !gone.includes(e)), ...add.filter(e => !(hhDoc.members || []).includes(e))];
 if (members.length > (isPlus() ? PLUS_SIGNINS : LITE_ADULTS)) return toast('That is more than ' + PLUS_SIGNINS + ' sign-ins for one home.', {icon: 'info'});
 FB.updateDoc(FB.doc(fs, 'households', HH), {kids: want, members}).then(() => { if (add.length) toast(add.join(', ') + ' can now sign in to the kids view. Send them ' + location.origin + location.pathname, {icon: 'ok', ms: 8000}); })
  .catch(e => toast('Could not update kids\' sign-in (' + (e.code || 'error') + ')', {icon: 'err'})); }, 700); }
