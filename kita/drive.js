/* ---------- Rumah Kita: photos in the family's own Google Drive ----------
   Keeps Firebase small. The original photo or PDF goes to a "Rumah Kita" folder in the owner's Google Drive,
   shared with the family. Firebase keeps the small thumbnail (in the entry) and a readable preview (about
   1000 px, ~80 KB) in the files chunks, so everyone sees the photo in the app. Private "My money" receipts
   go to each person's own "Rumah Kita (private)" folder, which is never shared.
   Permission is drive.file: the app only sees folders and files it made, plus the folder the spouse picks
   once. So the spouse's app can open full originals it uploaded; for the rest it shows the preview, and
   "Open original in Drive" opens Google Drive.
   Settings: settings/home.kdrive = {id, url, name, by, shared:[emails]}; myMoney.kdPriv = private folder id.
   Any other adult may instead keep their photos in their own Drive (Akeep): myMoney.kdOwn = {id, url, name,
   shared:[emails], sel, mem}, a "Rumah Kita (name)" folder in their Drive that the app shares (view only) with the family.
   When Drive cannot be reached (offline, permission expired), the original waits on this phone (IndexedDB
   rk-drive) and goes up on the next tap of "Send now" or the next upload. Off until config.driveClientId is set. */
const KD = CFG.driveClientId || '', KD_KEY = CFG.driveApiKey || firebaseConfig.apiKey;
const KD_API = 'https://www.googleapis.com/drive/v3/files', KD_UP = 'https://www.googleapis.com/upload/drive/v3/files';
let kdTok = null, kdExp = 0, kdTC = null, kdQn = 0, kdBusy = false;
const kdOn = () => KITA && !!KD && !!user && mode === 'db' && !kitaKid();
const kdCfg = () => settings().kdrive || {};
const kdPickKey = () => 'rk:kdPicked:' + em();
const kdPicked = () => { try { return !!kdCfg().id && localStorage.getItem(kdPickKey()) === kdCfg().id; } catch(e) { return false; } };
const kdOwn = () => (myMoney && myMoney.kdOwn && myMoney.kdOwn.id) ? myMoney.kdOwn : null;
const kdUsable = () => kdOn() && (!!kdOwn() || (!!kdCfg().id && (kdCfg().by === em() || kdPicked())));
const kdFresh = () => !!kdTok && Date.now() < kdExp;
const kdAsked = () => { try { return localStorage.getItem('rk:kdOk:' + em()) === '1'; } catch(e) { return false; } };
// Google's permission window. Only from a tap; after the first yes it flashes and closes by itself.
function kdToken(){ if (kdFresh()) return Promise.resolve(kdTok);
 return loadGoogle().then(() => new Promise((ok, no) => {
  if (!kdTC) kdTC = google.accounts.oauth2.initTokenClient({client_id: KD, scope: DRIVE_SCOPE, callback: () => {}});
  kdTC.callback = r => { if (r.error) return no({code: r.error}); kdTok = r.access_token; kdExp = Date.now() + (Number(r.expires_in || 3600) - 120) * 1000; try { localStorage.setItem('rk:kdOk:' + em(), '1'); } catch(e) {} ok(kdTok); };
  kdTC.error_callback = e => no({code: e && e.type || 'popup'});
  kdTC.requestAccessToken({prompt: kdAsked() ? '' : 'consent', login_hint: em()}); })); }
async function kdReq(url, opt){ const r = await fetch(url, {...opt, headers: {Authorization: 'Bearer ' + kdTok, ...((opt || {}).headers || {})}});
 if (r.status === 401) { kdTok = null; throw {code: 'expired'}; } if (!r.ok) throw {code: 'http_' + r.status}; return r; }
const kdFolder = async (name, parent) => (await (await kdReq(KD_API + '?fields=id,webViewLink', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name, mimeType: 'application/vnd.google-apps.folder', ...(parent ? {parents: [parent]} : {})})})).json());
async function kdUpload(parent, blob, type, name){ const fd = new FormData();
 fd.append('metadata', new Blob([JSON.stringify({name, parents: [parent], mimeType: type})], {type: 'application/json'})); fd.append('file', blob);
 const j = await (await kdReq(KD_UP + '?uploadType=multipart&fields=id,webViewLink', {method: 'POST', body: fd})).json();
 return {drive: j.id, link: safeUrl(j.webViewLink) || 'https://drive.google.com/file/d/' + j.id + '/view'}; }
// The folder each kind of file goes to. Private: this person's own folder, made the first time it is needed.
async function kdParent(priv){ if (!priv) { if (kdOwn()) return kdOwn().id; if (!kdUsable()) throw {code: 'nofolder'}; return kdCfg().id; }
 if (myMoney.kdPriv) return myMoney.kdPriv; const f = await kdFolder('Rumah Kita (private)'); saveMyMoney({kdPriv: f.id}); return f.id; }
// Owner: share the family folder with everyone who can sign in (not the kids' view accounts).
async function kdShare(){ kdShareOwn(); const c = kdCfg(); if (!c.id || c.by !== em() || !kdFresh() || !hhDoc) return;
 const want = (hhDoc.members || []).filter(e => e !== em() && !(hhDoc.kids || []).includes(e) && !(c.shared || []).includes(e)); if (!want.length) return;
 const done = []; for (const e of want) { try { await kdReq(KD_API + '/' + c.id + '/permissions?sendNotificationEmail=false', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({type: 'user', role: 'writer', emailAddress: e})}); done.push(e); } catch(er) {} }
 if (done.length) api.set('settings', 'home', {...strip(settings()), kdrive: {...c, shared: [...(c.shared || []), ...done]}}); }
// My own folder: everyone else in the home may open the originals (view only).
async function kdShareOwn(){ const o = kdOwn(); if (!o || !kdFresh() || !hhDoc) return;
 const want = (hhDoc.members || []).filter(e => e !== em() && !(hhDoc.kids || []).includes(e) && !(o.shared || []).includes(e)); if (!want.length) return;
 const done = []; for (const e of want) { try { await kdReq(KD_API + '/' + o.id + '/permissions?sendNotificationEmail=false', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({type: 'user', role: 'reader', emailAddress: e})}); done.push(e); } catch(er) {} }
 if (done.length) saveMyMoney({kdOwn: {...kdOwn(), shared: [...(o.shared || []), ...done]}}); }
async function kdOwnOn(){ try { await kdToken(); const nm = 'Rumah Kita (' + ((me() && me().name) || em().split('@')[0]) + ')'; const f = await kdFolder(nm);
  saveMyMoney({kdOwn: {id: f.id, url: safeUrl(f.webViewLink) || 'https://drive.google.com/drive/folders/' + f.id, name: nm, shared: []}});
  toast('Made "' + nm + '" in your own Google Drive. Your photos go there now, and your family can view them.', {icon: 'ok', ms: 7000}); setTimeout(() => { kdShareOwn(); kdFlush(); }, 400); closeSheet(); setTimeout(settingsForm, 80); }
 catch(e) { toast(kdErr(e)); } }
function kdOwnOff(){ saveMyMoney({kdOwn: null}); toast(kdCfg().id ? 'New photos go to the family folder again. Photos already in your folder stay there.' : 'Your own Drive folder is off. Photos already there stay.', {icon: 'ok', ms: 6000}); closeSheet(); setTimeout(settingsForm, 80); }
async function kdConnect(){ try { await kdToken();
  if (!kdCfg().id) { const f = await kdFolder('Rumah Kita'); try { localStorage.setItem(kdPickKey(), f.id); } catch(e) {}
   await api.set('settings', 'home', {...strip(settings()), kdrive: {id: f.id, url: safeUrl(f.webViewLink) || 'https://drive.google.com/drive/folders/' + f.id, name: 'Rumah Kita', by: em(), shared: []}});
   toast('Made a "Rumah Kita" folder in your Google Drive. New photos go there.', {icon: 'ok', ms: 6000}); }
  else if (kdCfg().by !== em() && !kdPicked()) return kdPick();
  setTimeout(() => { kdShare(); kdFlush(); }, 400); render(); }
 catch(e) { toast(kdErr(e)); } }
// Spouse and others: find the shared "Rumah Kita" folder once, so this phone may add photos to it.
async function kdPick(){ try { const tok = await kdToken(); const c = kdCfg();
  const id = await new Promise((ok, no) => gapi.load('picker', {callback: () => { const P = google.picker;
   const v = new P.DocsView(P.ViewId.FOLDERS).setSelectFolderEnabled(true).setIncludeFolders(true).setMimeTypes('application/vnd.google-apps.folder').setOwnedByMe(false).setQuery('Rumah Kita');
   new P.PickerBuilder().setTitle('Tap the "Rumah Kita" folder shared with you').addView(v).setOAuthToken(tok).setDeveloperKey(KD_KEY).setAppId(firebaseConfig.messagingSenderId)
    .setCallback(d => { if (d.action === P.Action.PICKED) ok(d.docs[0].id); else if (d.action === P.Action.CANCEL) no({code: 'cancel'}); }).build().setVisible(true); }, onerror: () => no({code: 'not_loaded'})}));
  if (id !== c.id) return toast('That is a different folder. Pick the "Rumah Kita" folder from ' + (c.by || 'the owner') + '.', {icon: 'info'});
  try { localStorage.setItem(kdPickKey(), id); } catch(e) {} toast('Connected. Your photos go to the family folder now.', {icon: 'ok'}); render(); kdFlush(); }
 catch(e) { if (e.code !== 'cancel') toast(kdErr(e)); } }
const kdErr = e => { const c = e && e.code; return c === 'nofolder' ? 'Connect Google Drive first (Household).' : c === 'http_403' || c === 'http_404' ? 'Google Drive said no. Ask the owner to share the "Rumah Kita" folder with you.' : driveErr(e); };

/* Waiting originals, kept on this phone until Drive can be reached. */
const kdDb = () => new Promise((ok, no) => { const r = indexedDB.open('rk-drive', 1); r.onupgradeneeded = () => r.result.createObjectStore('q', {keyPath: 'id'}); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function kdQ(mode, fn){ const db = await kdDb(); return new Promise((ok, no) => { const t = db.transaction('q', mode), req = fn(t.objectStore('q')); t.oncomplete = () => ok(req && req.result); t.onerror = () => no(t.error); }); }
const kdQAll = async () => { try { return ((await kdQ('readonly', s => s.getAll())) || []).filter(x => x.hh === HH && x.by === em()); } catch(e) { return []; } };
const kdQCount = async () => { const n = (await kdQAll()).length; if (n !== kdQn) { kdQn = n; render(); } return n; };
// Put the Drive fields on every entry that holds this file (receipts, commitments, chore photos...).
function kdPatch(fid, extra){ COLS.forEach(c => (S[c] || []).forEach(doc => Object.keys(doc).forEach(k => { const v = doc[k]; if (k === 'id' || !v || typeof v !== 'object') return; let hit = false;
 const nv = JSON.parse(JSON.stringify(v), (kk, x) => x && typeof x === 'object' && !Array.isArray(x) && x.id === fid && 'n' in x ? (hit = true, {...x, ...extra}) : x); if (hit) api.upd(c, doc.id, {[k]: nv}); }))); }
const kdDelChunks = (f, n) => { for (let i = 0; i < n; i++) guard(FB.deleteDoc(f.priv ? DP('files', f.id + '_' + i) : D('files', f.id + '_' + i))); };
async function kdFlush(){ if (kdBusy || !kdOn() || !navigator.onLine) return; const list = await kdQAll(); if (!list.length) return kdQCount();
 kdBusy = true; let n = 0;
 try { await kdToken(); for (const x of list) { try { if (x.kind) { if (await kdNoteUp(x)) { await kdQ('readwrite', s => s.delete(x.id)); n++; } continue; }
   const up = await kdUpload(await kdParent(x.priv), x.blob, x.type, x.name);
   // A PDF waited in Firebase whole; once it is in Drive only the link is kept.
   if (x.pdf) { kdPatch(x.id, {...up, n: 0}); kdDelChunks({id: x.id, priv: x.priv}, x.n || 0); } else kdPatch(x.id, up);
   await kdQ('readwrite', s => s.delete(x.id)); n++; } catch(e) { if (e.code === 'expired' || e.code === 'nofolder') throw e; } }
  if (n) toast(n + ' photo' + (n === 1 ? '' : 's') + ' sent to Google Drive', {icon: 'ok'}); kdShare(); }
 catch(e) { toast(kdErr(e)); } finally { kdBusy = false; kdQCount(); } }

/* Saving: preview in Firebase, original to Drive (or waiting on this phone). */
const _putFileD = putFile; putFile = async (blob, type, name, thumb, priv) => { if (!kdOn() || (!priv && !kdCfg().id && !kdOwn())) return _putFileD(blob, type, name, thumb, priv);
 const pdf = type === 'application/pdf'; let up = null;
 if (kdFresh() || kdAsked()) { try { await kdToken(); up = await kdUpload(await kdParent(priv), blob, type, name); } catch(e) {} }
 if (pdf && up) return {id: rid(), type, name, n: 0, thumb, pv: 1, ...up, ...(priv ? {priv: true} : {})};
 let prev = blob; if (!pdf) { try { prev = await shrink(await loadImg(blob), 1000, .68); } catch(e) {} }
 const f = {...await _putFileD(prev, type, name, thumb, priv), pv: 1, ...(up || {})}; fileUrls.set(f.id, URL.createObjectURL(blob));
 if (!up) { try { await kdQ('readwrite', s => s.put({id: f.id, hh: HH, by: em(), blob, type, name, priv: !!priv, pdf, n: f.n})); } catch(e) {} kdQCount(); }
 else setTimeout(kdShare, 500);
 return f; };
// Opening: the original from Drive when this phone may read it, else the preview, else the Drive link.
const _getFileUrlD = getFileUrl; getFileUrl = async f => { if (!f || !f.id) return ''; if (fileUrls.has(f.id)) return fileUrls.get(f.id);
 if (f.drive && kdOn() && kdFresh()) { try { const b = await (await kdReq(KD_API + '/' + f.drive + '?alt=media')).blob(); const u = URL.createObjectURL(b); fileUrls.set(f.id, u); return u; } catch(e) {} }
 if (!f.n && f.link) return f.link; return _getFileUrlD(f); };
const _delFileD = delFile; delFile = f => { if (f && f.drive && kdFresh() && !fileRefs(f)) kdReq(KD_API + '/' + f.drive, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({trashed: true})}).catch(() => {});
 if (f && f.id) kdQ('readwrite', s => s.delete(f.id)).then(kdQCount, () => {}); return _delFileD(f); };
// The receipt box: a link to the original in Drive under the picture.
const _wireAttachD = wireAttach; wireAttach = f => { const r = _wireAttachD(f); try { const o = $('#attOpen'); if (f && f.link && o && !$('#attDrive')) o.insertAdjacentHTML('afterend', '<a id="attDrive" class="link" href="' + esc(f.link) + '" target="_blank" rel="noopener">Open original in Drive</a>'); } catch(e) {} return r; };

/* Moving photos that are already in Firebase (from before Drive was connected). */
const kdOld = () => { const out = new Map(); COLS.forEach(c => (S[c] || []).forEach(doc => JSON.stringify(doc, (k, x) => { if (x && typeof x === 'object' && !Array.isArray(x) && x.id && x.n > 0 && !x.drive && !x.pv && x.type && !doc.ex) out.set(x.id, x); return x; }))); return [...out.values()]; };
async function kdMoveOld(){ const list = kdOld(); if (!list.length) return kdMoveNotes(); let n = 0; const t = toast('Moving ' + list.length + ' photo' + (list.length === 1 ? '' : 's') + ' to Google Drive...', {icon: 'busy', ms: 60000});
 try { await kdToken(); for (const f of list) { try { const blob = await (await fetch(await _getFileUrlD(f))).blob(); const up = await kdUpload(await kdParent(f.priv), blob, f.type, f.name || 'photo');
   if (f.type === 'application/pdf') { kdPatch(f.id, {...up, n: 0, pv: 1}); kdDelChunks(f, f.n); }
   else { const p = await _putFileD(await shrink(await loadImg(blob), 1000, .68), f.type, f.name, f.thumb, f.priv); kdPatch(f.id, {...up, id: p.id, n: p.n, pv: 1}); kdDelChunks(f, f.n); }
   n++; } catch(e) { if (e.code === 'expired' || e.code === 'nofolder') throw e; } }
  t.update(n + ' photo' + (n === 1 ? '' : 's') + ' moved. Firebase now keeps only small previews.', {icon: 'ok'}); kdShare(); kdMoveNotes(); }
 catch(e) { t.update(kdErr(e), {icon: 'err'}); } }

/* Household sheet: the Drive row. Home: a banner while originals wait on this phone. */
function kdRow(){ if (!kdOn()) return ''; const c = kdCfg(), admin = hhIsAdmin(), old = admin ? kdOld().length + kdOldNotes().length : 0, o = kdOwn();
 let h = '<label>Photos in Google Drive</label>';
 const ownOpt = c.by !== em() ? '<p class="note" style="margin:4px 0 0">' + (c.id ? 'Rather keep your photos in your own Google Drive? ' : 'Or keep your own photos in your own Google Drive now. ') + '<button type="button" class="link" data-kd="own">Use my own Drive</button></p>' : '';
 if (o) return h + '<div class="row" style="border:0;padding-top:0"><div class="main"><div class="t">' + esc(o.name || 'Rumah Kita') + ' · in your own Drive</div><div class="m">Your new photos go there, and your family can view them. The app keeps small previews.' + (kdQn ? ' ' + kdQn + ' waiting on this phone.' : '') + '</div></div><a class="btn ghost" href="' + esc(o.url) + '" target="_blank" rel="noopener">Open</a></div>'
  + (kdQn ? '<button type="button" class="btn" data-kd="flush">Send ' + kdQn + ' now</button> ' : '') + '<p class="note" style="margin:4px 0 0"><button type="button" class="link" data-kd="ownoff">' + (c.id ? 'Use the family folder instead' : 'Stop using my own Drive') + '</button></p>';
 if (!c.id) return h + '<div class="row" style="border:0;padding-top:0"><div class="main"><div class="m">' + (admin ? 'Keep receipts, chore photos, selfies and Memories in your own Google Drive. The app makes a "Rumah Kita" folder and shares it with your family. The app keeps small previews.' : 'The owner of this home can connect Google Drive for photos.') + '</div></div>' + (admin ? '<button type="button" class="btn" data-kd="connect">Connect</button>' : '') + '</div>' + (admin ? '' : ownOpt);
 if (!kdUsable()) return h + '<div class="row" style="border:0;padding-top:0"><div class="main"><div class="m">' + esc(c.by || 'The owner') + ' shared a "Rumah Kita" folder with you. Pick it once on this phone so your photos go there too.</div></div><button type="button" class="btn" data-kd="pick">Pick folder</button></div>' + ownOpt;
 return h + '<div class="row" style="border:0;padding-top:0"><div class="main"><div class="t">' + esc(c.name || 'Rumah Kita') + (c.by === em() ? ' · in your Drive' : ' · shared by ' + esc(c.by)) + '</div><div class="m">New photos go there. The app keeps small previews.' + (kdQn ? ' ' + kdQn + ' waiting on this phone.' : '') + '</div></div><a class="btn ghost" href="' + esc(c.url) + '" target="_blank" rel="noopener">Open</a></div>'
  + (kdQn ? '<button type="button" class="btn" data-kd="flush">Send ' + kdQn + ' now</button> ' : '') + (old ? '<button type="button" class="btn ghost" data-kd="move">Move ' + old + ' older photo' + (old === 1 ? '' : 's') + ' to Drive</button>' : '') + ownOpt; }
const _settingsFormD = settingsForm; settingsForm = (...a) => { const r = _settingsFormD(...a); try { const t = [...document.querySelectorAll('#sheetBody label')].find(l => l.textContent === 'Try it out'); const h = kdRow(); if (t && h && !$('#kdRow')) t.insertAdjacentHTML('beforebegin', '<div id="kdRow">' + h + '</div>'); } catch(e) {} return r; };
const _vHomeD = vHome; vHome = (...a) => { const h = _vHomeD(...a); return kdOn() && kdQn && kdUsable() ? '<div class="banner">' + kdQn + ' photo' + (kdQn === 1 ? '' : 's') + ' waiting to go to Google Drive. <button class="link" data-kd="flush">Send now</button></div>' + h : h; };
document.addEventListener('click', e => { const b = e.target.closest('[data-kd]'); if (!b) return; e.preventDefault(); const v = b.dataset.kd;
 if (v === 'connect') kdConnect(); else if (v === 'own') kdOwnOn(); else if (v === 'ownoff') kdOwnOff(); else if (v === 'pick') kdPick(); else if (v === 'flush') kdFlush(); else if (v === 'move') { closeSheet(); kdMoveOld(); } });
// Count what is waiting once the household has loaded, and share with anyone new while we may.
let kdBoot = false; const _renderD = render; render = (...a) => { const r = _renderD(...a); if (!kdBoot && kdOn() && loaded) { kdBoot = true; kdQCount(); } return r; };

/* Selfies and Memories. Notes keep their 640 px selfie in the app (it shows on every phone straight away).
   The full-size selfie also goes to "Rumah Kita/Selfies", and every note saved to Memories goes to
   "Rumah Kita/Memories" as a picture: the polaroid or sticky note with its words, who sent it and when.
   The note remembers them in sdrive / mdrive = {drive, link}. A phone that cannot reach Drive keeps them
   waiting with the other photos. Only phones that may add to the family folder send them, so nothing is sent twice. */
let kdSelfie = null;
document.addEventListener('change', e => { const i = e.target; if (i && i.matches && i.matches('#sheetForm .nsel input[type=file]') && i.files && i.files[0]) kdSelfie = i.files[0]; }, true);
const _noteFormD = noteForm; noteForm = (...a) => { kdSelfie = null; return _noteFormD(...a); };
const kdSubKey = {sel: 'sel', mem: 'mem'}, kdSubName = {sel: 'Selfies', mem: 'Memories'};
// The Selfies / Memories folder inside the family folder, made the first time it is needed.
async function kdSub(kind){ const c = kdCfg(), k = kdSubKey[kind], o = kdOwn();
 if (o) { if (o[k]) return o[k]; try { const f = await kdFolder(kdSubName[kind], o.id); saveMyMoney({kdOwn: {...kdOwn(), [k]: f.id}}); return f.id; } catch(e) { if (e.code === 'expired') throw e; return o.id; } }
 if (c[k]) return c[k]; if (!kdUsable()) throw {code: 'nofolder'};
 try { const f = await kdFolder(kdSubName[kind], c.id); await api.set('settings', 'home', {...strip(settings()), kdrive: {...kdCfg(), [k]: f.id}}); return f.id; } catch(e) { if (e.code === 'expired') throw e; return c.id; } }
const kdNoteOf = x => (S.notes || []).find(n => x.nid ? n.id === x.nid : n.dk === x.dk);
// Upload one waiting selfie or memory. Returns true when it is in Drive (or the note is gone).
async function kdNoteUp(x){ if (!kdNoteOf(x) && x.dk && !x.tries) { x.tries = 1; await new Promise(r => setTimeout(r, 4000)); }
 const n0 = kdNoteOf(x); if (!n0 && (x.nid || x.tries)) return true;
 let up; try { up = await kdUpload(await kdSub(x.kind), x.blob, 'image/jpeg', x.name); }
 catch(e) { if (e.code === 'expired' || e.code === 'nofolder') throw e; up = await kdUpload(kdOwn() ? kdOwn().id : kdCfg().id, x.blob, 'image/jpeg', x.name); }
 const n = kdNoteOf(x); if (n) api.upd('notes', n.id, {[x.kind === 'sel' ? 'sdrive' : 'mdrive']: up}); return true; }
async function kdNoteSend(x){ x = {id: 'note:' + x.kind + ':' + (x.nid || x.dk), hh: HH, by: em(), ...x};
 if (kdFresh() || kdAsked()) { try { await kdToken(); if (await kdNoteUp(x)) return; } catch(e) {} }
 try { await kdQ('readwrite', s => s.put(x)); } catch(e) {} kdQCount(); }
const kdStamp = at => { const d = at ? new Date(at) : new Date(), p = k => d.toLocaleString('en-CA', {timeZone: 'Asia/Kuala_Lumpur', ...k});
 return p({year: 'numeric', month: '2-digit', day: '2-digit'}) + ' ' + p({hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).replace(':', ''); };
const kdFile = (what, n) => (what + ' ' + kdStamp(n.at) + ' ' + (mName(n.from) || '')).replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.jpg';
const kdBlob = url => fetch(url).then(r => r.blob());
const _apiAddDN = api.add; api.add = (c, d, ...a) => {
 if (c === 'notes' && d && d.photo && kdOn() && kdUsable() && !d.ex) { const dk = rid(), orig = kdSelfie; kdSelfie = null; d = {...d, dk};
  const r = _apiAddDN.call(api, c, d, ...a);
  (async () => { let b = null; try { b = orig ? await shrink(await loadImg(orig), 2048, .86) : null; } catch(e) {} if (!b) b = await kdBlob(d.photo);
   kdNoteSend({kind: 'sel', dk, blob: b, name: kdFile('Selfie', d)}); })().catch(() => {});
  return r; }
 return _apiAddDN.call(api, c, d, ...a); };
// A Memory as a picture: a polaroid for a selfie, a sticky note for words only.
function kdWrap(g, text, w){ const out = []; String(text || '').split('\n').forEach(par => { let line = ''; par.split(/\s+/).forEach(wd => { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w && line) { out.push(line); line = wd; } else line = t; }); out.push(line); }); return out; }
async function kdCard(n){ const W = 1080, P = 64, ff = getComputedStyle(document.body).fontFamily || 'sans-serif', ph = okNotePhoto(n.photo);
 let img = null; if (ph) { try { img = await loadImg(await kdBlob(n.photo)); } catch(e) {} }
 const c = document.createElement('canvas'), g = c.getContext('2d'), tw = W - P * 2, fs = img ? 44 : 60;
 g.font = '500 ' + fs + 'px ' + ff; const lines = kdWrap(g, n.text, tw).slice(0, img ? 6 : 14);
 const top = img ? P + tw : P + 40, H = Math.max(img ? 0 : W, top + (lines.filter(Boolean).length ? 40 + lines.length * fs * 1.35 : 0) + 150);
 c.width = W; c.height = Math.round(H);
 g.fillStyle = img ? '#fffdf8' : NOTE_COL[(n.color || 0) % NOTE_COL.length]; g.fillRect(0, 0, W, c.height);
 if (img) { const k = Math.min(img.naturalWidth, img.naturalHeight); g.drawImage(img, (img.naturalWidth - k) / 2, (img.naturalHeight - k) / 3, k, k, P, P, tw, tw); }
 g.fillStyle = '#3b2a22'; g.font = '500 ' + fs + 'px ' + ff; g.textBaseline = 'top';
 let y = top + (img ? 44 : 40); lines.forEach(l => { g.fillText(l, P, y); y += fs * 1.35; });
 const when = n.at ? new Date(n.at).toLocaleDateString('en-MY', {timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', year: 'numeric'}) : '';
 const foot = [(mName(n.from) || '') + ' → ' + (n.to ? mName(n.to) : 'Everyone'), when, n.geo && n.geo.place].filter(Boolean).join(' · ');
 g.font = '400 30px ' + ff; g.fillStyle = 'rgba(59,42,34,.62)'; g.fillText(foot, P, c.height - P - 34);
 g.font = '700 30px ' + ff; g.textAlign = 'right'; g.fillStyle = 'rgba(59,42,34,.45)'; g.fillText((settings().name || 'Rumah Kita').trim(), W - P, c.height - P - 34);
 return new Promise(ok => c.toBlob(ok, 'image/jpeg', .9)); }
const _noteSaveD = noteSave; noteSave = (n, on, ...a) => { const r = _noteSaveD(n, on, ...a);
 if (on && n && !n.mdrive && !n.ex && kdOn() && kdUsable()) kdCard(n).then(b => b && kdNoteSend({kind: 'mem', nid: n.id, blob: b, name: kdFile('Memory', n)})).catch(() => {});
 return r; };
// Older selfies and Memories, from before Drive was connected (the 640 px selfie is the best copy left).
const kdOldNotes = () => (S.notes || []).filter(n => !n.ex && ((okNotePhoto(n.photo) && !n.sdrive) || (n.saved && !n.mdrive && !(n.replyTo && byId('notes', n.replyTo)))));
async function kdMoveNotes(){ const list = kdOldNotes(); if (!list.length || !kdUsable()) return; let k = 0; const t = toast('Sending selfies and Memories to Google Drive...', {icon: 'busy', ms: 60000});
 try { await kdToken(); for (const n of list) { try {
   if (okNotePhoto(n.photo) && !n.sdrive) { await kdNoteUp({kind: 'sel', nid: n.id, blob: await kdBlob(n.photo), name: kdFile('Selfie', n)}); k++; }
   if (n.saved && !n.mdrive && !(n.replyTo && byId('notes', n.replyTo))) { const b = await kdCard(n); if (b) { await kdNoteUp({kind: 'mem', nid: n.id, blob: b, name: kdFile('Memory', n)}); k++; } }
  } catch(e) { if (e.code === 'expired' || e.code === 'nofolder') throw e; } }
  t.update(k + ' selfie' + (k === 1 ? '' : 's') + ' and Memories sent to Google Drive.', {icon: 'ok'}); }
 catch(e) { t.update(kdErr(e), {icon: 'err'}); } }
// Memories sheet: a link to the Drive folder.
const _memoriesFormD = memoriesForm; memoriesForm = (...a) => { const r = _memoriesFormD(...a); try { const c = kdCfg(); if (kdOn() && c.mem && !$('#kdMem')) $('#sheetBody').insertAdjacentHTML('beforeend', '<p class="note" id="kdMem">Also kept in Google Drive. <a class="link" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/' + esc(c.mem) + '">Open Memories folder</a></p>'); } catch(e) {} return r; };
