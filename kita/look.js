/* ---------- Rumah Kita: colour scheme (per phone) ----------
   Three schemes on top of Day/Night. Saved as rk:scheme; index.html applies it before the page paints.
   Only function declarations here: applyTheme() calls kitaHeadColor() before this part of app.js runs. */
function schemes(){ return [['bata', 'Terracotta', '#c97a5b', '#7f4a37'], ['pandan', 'Pandan', '#5e8f6f', '#3d5e4a'], ['laut', 'Laut', '#5b84a8', '#3b5873']]; }
function schemePref(){ try { const s = localStorage.getItem('rk:scheme'); return schemes().some(x => x[0] === s) ? s : 'bata'; } catch(e) { return 'bata'; } }
function kitaHeadColor(dark){ const s = schemes().find(x => x[0] === schemePref()) || schemes()[0]; return dark ? s[3] : s[2]; }
function kitaSchemeRow(){ const cur = schemePref();
 return '<label>Colour</label><div class="chips" style="margin-bottom:0">' + schemes().map(([v, l, c]) => '<button type="button" class="chip' + (cur === v ? ' on' : '') + '" data-scheme="' + v + '"><span class="swatch" style="background:' + c + '"></span>' + l + '</button>').join('') + '</div><p class="note">Saved on this phone only.</p>'; }
// Only the colour buttons: <html data-scheme> holds the current scheme, so a bare [data-scheme] would match every tap.
document.addEventListener('click', e => { const b = e.target.closest('button[data-scheme]'); if (!b) return; e.preventDefault(); const v = b.dataset.scheme;
 try { localStorage.setItem('rk:scheme', v); } catch(er) {}
 if (v === 'bata') delete document.documentElement.dataset.scheme; else document.documentElement.dataset.scheme = v;
 document.querySelectorAll('button[data-scheme]').forEach(x => x.classList.toggle('on', x.dataset.scheme === v)); applyTheme(); render(); });


// Some phones (seen on a Nothing Phone 2, in Chrome and installed) never switch page on same-page links like
// href="#chores". Handle those links ourselves so the tabs and "All" links work everywhere.
document.addEventListener('click', e => { if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey) return;
 const a = e.target.closest('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href'); if (h.length < 2) return;
 e.preventDefault(); if (location.hash !== h) { try { history.pushState(null, '', h); } catch(er) { location.hash = h; return; } } route(); });
