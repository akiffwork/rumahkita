/* ---------- Rumah Kita: auto-log payments (Plus) ----------
   Same as the household app: a phone sends each bank or e-wallet payment to the payIn function, which puts it
   in that person's private "Payments to log". Each person's private link is ?k=<key>; the server finds the home
   through paykeys/<key> {h, email}, written here next to the household's own paykeys/<key>, so no email is in the link.
   The household's Rumah Android app (com.akiffwork.rumah) is not Rumah Kita's, so its Connect button and download
   banner are taken out. No MacroDroid (Akeep's call): Android gets it from the Rumah Kita app's own reader (to come),
   iPhone uses a Shortcuts automation. Lite sees the Plus sheet. */
PLUS.autolog = ['Auto-log payments', 'Pay by bank QR or card and the amount lands in Payments to log by itself. You just pick the category.'];
const _makePayKeyA = makePayKey; makePayKey = async (...a) => { const old = myMoney.payKey, k = await _makePayKeyA(...a);
 if (KITA && fs && k) { try { await FB.setDoc(FB.doc(fs, 'paykeys', k), {h: HH, email: em()}); } catch(e) { toast('Could not save the link (' + (e.code || 'error') + ')', {icon: 'err'}); }
  if (old && old !== k) FB.deleteDoc(FB.doc(fs, 'paykeys', old)).catch(() => {}); }
 return k; };
const _payAlertsFormA = payAlertsForm; payAlertsForm = (...a) => { if (KITA && !isPlus()) return plusSheet('autolog');
 const r = _payAlertsFormA(...a);
 try { const b = $('#sheetBody'); if (b) {
  b.querySelectorAll('a[href^="intent://"]').forEach(x => { const n = x.nextElementSibling; if (n && n.matches('p.note')) n.remove(); x.remove(); });
  b.querySelectorAll('.banner').forEach(x => { if (x.querySelector('a[href*="Rumah.apk"]')) x.remove(); });
  b.querySelectorAll('details').forEach(d => { if (/MacroDroid/.test(d.querySelector('summary')?.textContent || '')) d.remove(); });
  const link = [...b.querySelectorAll('b')].find(x => x.textContent === 'Your private link');
  if (link && /Android/i.test(navigator.userAgent)) link.insertAdjacentHTML('beforebegin', '<div class="banner" style="font-size:13px"><b>Android:</b> the Rumah Kita app will read your bank notifications by itself, with one tap on Connect. It is on its way. Until then, the link below works for a test.</div>');
  b.querySelectorAll('p.note, .m').forEach(p => { p.innerHTML = p.innerHTML.replace(/\bRumah(?! Kita)\b/g, 'Rumah Kita'); });
 } } catch(e) {}
 return r; };
