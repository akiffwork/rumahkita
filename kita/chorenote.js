
/* ---------- chore notifications stay until the chore is done (Rumah Kita) ----------
   Akeep wants chore pushes to keep nagging, so the count on the phone only goes away when the work is done.
   sw.js shows chore pushes (tag chore-<id>) with requireInteraction + renotify, and tapping one opens Chores
   without clearing it. Here, each render clears the chore notifications whose chore is finished: done since
   the notification came, a one-off chore ticked, the chore deleted (after a 2-minute grace, in case this phone has not synced it yet), or given to someone else.
   Other notifications (notes, payments) are unchanged. choreNudge (functions) repeats open chores at 1 pm and 8 pm. */
function kcnSweep(){ if (!('serviceWorker' in navigator) || !loaded || kcnSweep.busy) return; kcnSweep.busy = true;
 navigator.serviceWorker.getRegistration().then(r => r ? r.getNotifications() : []).then(ns => { const me = meId();
  ns.filter(n => /^chore-/.test(n.tag || '')).forEach(n => { const c = S.chores.find(x => x.id === n.tag.slice(6));
   const t = new Date(n.timestamp || Date.now()), since = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
   if ((!c && Date.now() - (n.timestamp || 0) > 120000) || (c && !choreOpen(c)) || (c && me && c.who && c.who !== me) || (c && (c.done || []).some(e => !e.missed && e.d >= since))) n.close(); }); })
  .catch(() => {}).finally(() => { kcnSweep.busy = false; }); }
const _renderCN = render; render = (...a) => { const r = _renderCN(...a); try { kcnSweep(); } catch(e) {} return r; };
