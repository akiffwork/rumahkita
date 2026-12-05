/* ---------- Rumah Kita: install the app right after sign-in ----------
   Browsers never install by themselves; the person has to agree. On Android Chrome we keep the browser's
   install offer (beforeinstallprompt) and show it from one tap on a Home card. iPhone has no such offer,
   so the card shows the two Safari steps. Hidden when already installed (opened from the home screen or
   the Rumah Kita Android app), and for 7 days after "Not now". */
let kiPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); kiPrompt = e; try { render(); } catch(er) {} });
addEventListener('appinstalled', () => { kiPrompt = null; try { localStorage.setItem('rk:installed', '1'); } catch(e) {} try { render(); } catch(er) {} toast('Rumah Kita is on your home screen now. Open it from there next time.', {icon: 'party', ms: 7000}); });
const kiStandalone = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true || inApp();
const kiIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const kiAndroid = () => /Android/i.test(navigator.userAgent);
const kiHidden = () => { try { return localStorage.getItem('rk:installed') === '1' || Date.now() < +(localStorage.getItem('rk:installHide') || 0); } catch(e) { return false; } };
const kiShow = () => KITA && !DEMO && mode === 'db' && !kiStandalone() && !kiHidden() && !kidMode() && (kiPrompt || kiIOS() || kiAndroid());
const KI_SHARE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
function kiCard(){ const ios = !kiPrompt && kiIOS();
 return '<div class="card kinstall"><h3>Put Rumah Kita on your home screen</h3>'
  + (kiPrompt ? '<p class="note" style="margin:0 0 10px">It opens like a normal app, full screen, and works offline.</p><button type="button" class="btn" data-ki="go">Install the app</button>'
   : ios ? '<p class="note" style="margin:0 0 6px">It opens like a normal app, full screen, and works offline. In Safari:</p><ol class="kisteps"><li>Tap <b>Share</b> ' + KI_SHARE + ' at the bottom of the screen.</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>'
   : '<p class="note" style="margin:0 0 6px">It opens like a normal app, full screen, and works offline. In Chrome:</p><ol class="kisteps"><li>Tap the menu <b>⋮</b> at the top right.</li><li>Tap <b>Install app</b> (or <b>Add to Home screen</b>), then <b>Install</b>.</li></ol>')
  + '<div class="kfoot"><span></span><button type="button" class="link" data-ki="later">Not now</button></div></div>'; }
const _vHomeI = vHome; vHome = (...a) => { const h = _vHomeI(...a); return kiShow() ? kiCard() + h : h; };
document.addEventListener('click', async e => { const b = e.target.closest('[data-ki]'); if (!b) return; e.preventDefault();
 if (b.dataset.ki === 'later') { try { localStorage.setItem('rk:installHide', String(Date.now() + 7 * 864e5)); } catch(er) {} render(); return toast('OK. You can install it later from the browser menu.', {icon: 'ok'}); }
 if (!kiPrompt) return; const p = kiPrompt; kiPrompt = null; try { await p.prompt(); const r = await p.userChoice; if (r && r.outcome !== 'accepted') toast('No problem. You can install it later from the Chrome menu.', {icon: 'ok'}); } catch(er) {} render(); });
