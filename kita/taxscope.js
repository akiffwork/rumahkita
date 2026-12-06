
/* ---------- Rumah Kita: Tax split into Household and Mine, like Money ----------
   Akeep: tax receipts can be the household's (both adults see them, as before) or one person's own,
   private unless they choose to let their spouse see it. Private receipts live under people/<email>/tax
   (PRIV), their photos go to that person's private Drive folder. "Mine" shows everything I claim:
   my own receipts plus household receipts with Claimed by = me, so the relief caps are mine alone
   (LHDN caps are per person). A spending entry kept as a tax receipt takes the spending's For. */
PRIV.push('tax'); SS.tax = []; SPv.tax = [];
let kTaxPend = null;
const ktxMine = x => isMine(x) || (isHome(x) && !!meId() && x.who === meId());
const _vTaxS = vTax; vTax = (...a) => { if (!KITA || !me() || kidMode()) return _vTaxS(...a);
 const sp = spouse(), spShared = sp && S.tax.some(x => !isHome(x) && x.owner === sp.id), sc = ui.tscope || 'home';
 const chips = '<div class="chips">' + [['home', 'Household'], ['mine', 'Mine'], ...(spShared ? [[sp.id, sp.name + '\'s (shared)']] : [])].map(([v, l]) => '<button class="chip' + (sc === v ? ' on' : '') + '" data-tscope="' + esc(v) + '">' + esc(l) + '</button>').join('') + '</div>'
  + (sc === 'mine' ? '<p class="note" style="margin:-4px 0 10px">Everything you claim: your own receipts and household ones where Claimed by is you. Relief caps here are yours alone.</p>' : sc === 'home' ? '' : '<p class="note" style="margin:-4px 0 10px">Receipts ' + esc(sp.name) + ' chose to share with you.</p>');
 const all = S.tax; S.tax = all.filter(x => sc === 'home' ? isHome(x) : sc === 'mine' ? ktxMine(x) : (!isHome(x) && x.owner === sc));
 try { return chips + _vTaxS(...a); } finally { S.tax = all; } };
document.addEventListener('click', e => { const b = e.target.closest('[data-tscope]'); if (!b) return; e.preventDefault(); ui.tscope = b.dataset.tscope; render(); });
// The receipt form: "For" (Household or Just me, with "Let <spouse> see this"), like spending.
const _receiptFormS = receiptForm; receiptForm = (r, ...a) => { kTaxPend = null; const x = r || {}; const keep = ui.scopeNew; ui.scopeNew = ui.tscope === 'mine' ? 'mine' : 'home';
 const res = _receiptFormS(r, ...a); ui.scopeNew = keep;
 try { if (KITA && meId()) { const w = $('#sheetForm [name=who]');
  const box = document.createElement('div'); box.id = 'ktxScope'; box.innerHTML = scopeFields(x.id ? x : {...x, scope: ui.tscope === 'mine' ? 'mine' : 'home'});
  const pf = box.querySelector('[name=paidFrom]'); if (pf) { const l = pf.previousElementSibling; if (l && l.tagName === 'LABEL') l.remove(); pf.remove(); }
  const sel = box.querySelector('#scopeSel'); if (sel) sel.options[0].textContent = 'Household (both of us see it)';
  const sh = box.querySelector('[name=share]'); if (sh && !x.id) sh.checked = false;
  if (w) w.insertAdjacentElement('afterend', box); wireScope();
  if (!x.id && ui.tscope === 'mine' && w) w.value = meId(); } } catch(e) {}
 return res; };
document.addEventListener('submit', e => { const f = e.target; if (!f || f.id !== 'sheetForm' || !f.querySelector('#ktxScope')) return;
 const sc = f.scope ? f.scope.value : 'home'; kTaxPend = sc === 'home' ? {scope: 'home', owner: '', priv: false} : {scope: 'mine', owner: meId(), priv: !(f.share && f.share.checked)}; }, true);
// Private receipt photos stay private (people/<me>/files and my private Drive folder).
const _putFileS = putFile; putFile = (blob, type, name, thumb, priv) => _putFileS(blob, type, name, thumb, priv || !!(kTaxPend && kTaxPend.priv));
const _apiSetS = api.set, _apiUpdS = api.upd;
api.set = (c, id, d) => { if (c === 'tax' && kTaxPend) { d = {...d, ...kTaxPend}; kTaxPend = null; } return _apiSetS(c, id, d); };
api.upd = (c, id, d) => { if (c === 'tax' && kTaxPend) { const p = kTaxPend; kTaxPend = null; const x = byId('tax', id);
  if (x && !!x.priv !== !!p.priv) { const full = {...strip(x), ...d, ...p}; api.del('tax', id); return _apiSetS('tax', id, full); }
  d = {...d, ...p}; } return _apiUpdS(c, id, d); };
