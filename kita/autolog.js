/* ---------- Rumah Kita: auto-log payments (Plus) ----------
   Same as the household app: a phone sends each bank or e-wallet payment to the payIn function, which puts it
   in that person's private "Payments to log". Each person's private link is ?k=<key>; the server finds the home
   through paykeys/<key> {h, email}, written here next to the household's own paykeys/<key>, so no email is in the link.
   The household's Rumah Android app (com.akiffwork.rumah) is not Rumah Kita's, so its Connect button and download
   banner are taken out. No MacroDroid (Akeep's call): on Android the Rumah Kita app (android/, PayListener) reads bank notifications;
   iPhone uses a Shortcuts automation. Lite sees the Plus sheet. */
PLUS.autolog = ['Auto-log payments', 'Pay by bank QR or card and the amount lands in Payments to log by itself. You just pick the category.'];
const KA_APK = 'https://github.com/akiffwork/rumahkita/releases/latest/download/RumahKita.apk';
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
  const link = [...b.querySelectorAll('b')].find(x => x.textContent === 'Your private link'), k = myMoney.payKey;
  if (link && k && inApp()) link.insertAdjacentHTML('beforebegin', '<a class="btn" style="display:block;width:100%;text-decoration:none;text-align:center;margin:8px 0 6px" href="intent://link?k=' + encodeURIComponent(k) + '&u=' + encodeURIComponent(PAY_URL) + '#Intent;scheme=rumahkitapay;package=com.akiffwork.rumahkita;end">Connect this app</a><p class="note">The Rumah Kita app reads your bank notifications by itself. Tap Connect, then allow notification access.</p>');
  else if (link && k && /Android/i.test(navigator.userAgent)) link.insertAdjacentHTML('beforebegin', '<div class="banner" style="font-size:13px"><b>On Android:</b> install the Rumah Kita app. It reads your bank notifications by itself. <a class="link" href="' + KA_APK + '">Download RumahKita.apk</a>, open it, sign in, then come back here inside the app and tap <b>Connect this app</b>.</div>');
  b.querySelectorAll('p.note, .m').forEach(p => { p.innerHTML = p.innerHTML.replace(/\bRumah(?! Kita)\b/g, 'Rumah Kita'); });
 } } catch(e) {}
 return r; };
