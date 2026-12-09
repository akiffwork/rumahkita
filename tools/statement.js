/* ---------- statements: a month or a year of money in and out, as a PDF or a CSV for Excel ---------- */
// Follows the money the way Budget does: the Household pot, or Me (my own money). Money put into a tabung is
// "saved"; a plan later paid from that tabung is a tabung movement, not spending, so nothing is counted twice.
const stR = n => Math.round((Number(n) || 0) * 100) / 100;
const stRM = n => (stR(n) < 0 ? '-' : '') + 'RM ' + Math.abs(stR(n)).toLocaleString('en-MY', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const stF = view => view === 'me' ? fromMe : fromPot;
const stSrc = view => view === 'me' ? meId() : 'home';
const stMon = k => mLabel(k).split(' ')[0];
// First month worth showing: where carry starts, or the first spending, whichever is earlier.
function stFirst(view){ const ks = S.spend.filter(stF(view)).map(x => ym(x.date)).filter(Boolean).sort(); const o = opening(view).k; return ks[0] && ks[0] < o ? ks[0] : o; }
function stMonths(view){ const out = [], last = ym(today()); for (let k = stFirst(view); k <= last && out.length < 240; k = addMonths(k, 1)) out.push(k); return out.length ? out : [last]; }
function stMonth(k, view){ const F = stF(view), src = stSrc(view), o = opening(view), pk = addMonths(k, -1), carry = carryIn(k, view);
 const carryNote = k < o.k ? '' : k === o.k ? (o.amt ? 'balance at start' : '') : carryOk(view)[pk] ? (carryOk(view)[pk].t === 'fresh' ? 'started fresh' : 'confirmed') : 'not confirmed yet, counted as 0';
 const inc = [];
 if (view === 'me') { if (Number(myMoney.income)) inc.push({t: 'Take-home income', a: Number(myMoney.income)}); nafPayers().filter(m => m.nafkahTo === meId() && nafPaid(m, k)).forEach(m => inc.push({t: 'Nafkah from ' + m.name, a: Number(m.nafkah) || 0})); }
 else { S.members.filter(m => m.chip).forEach(m => inc.push({t: m.name + '\'s chip-in', a: Number(m.chip) || 0, note: m.chipDay ? (chipDone(m, k) ? 'transferred' : 'not ticked yet') : ''})); extrasOf(k).forEach(e => inc.push({t: 'Extra from ' + mName(e.who), a: Number(e.amt) || 0, note: e.note || ''}));
  if (!inc.some(x => x.a) && Number(settings().income)) inc.splice(0, inc.length, {t: 'Household income', a: Number(settings().income)}); }
 const com = activeBills(k, F).slice().sort((a, b) => (a.day||0) - (b.day||0)).map(b => { const g = b.goalId && byId('goals', b.goalId); return {d: billDue(b, k), t: b.name || 'Commitment', kind: (b.kind || 'Bill') + (g ? ' to tabung ' + g.name : ''), a: Number(b.amt) || 0, paid: !!(b.paid && b.paid[k])}; });
 if (view === 'me' && me()) { const m = me(); if (myChip(k)) com.unshift({d: m.chipDay ? chipDue(m, k) : '', t: 'Chip-in to the household pot', kind: 'Chip-in', a: myChip(k), paid: chipDone(m, k)});
  if (nafOut(k)) com.push({d: nafDue(m, k), t: 'Nafkah to ' + mName(m.nafkahTo), kind: 'Nafkah', a: nafOut(k), paid: nafPaid(m, k)});
  if (zakatOut(k)) com.push({d: '', t: 'Zakat pendapatan', kind: 'Zakat', a: zakatOut(k), paid: !!(myMoney.zakatPaid || {})[k]}); }
 const sp = monthSpend(k, F).slice().sort((a, b) => spKey(a).localeCompare(spKey(b))).map(x => ({d: x.date, tm: spTime(x), t: x.note || catName(x.cat) || 'Spending', cat: catName(x.cat) || 'No category', who: x.who ? mName(x.who) : '', a: Number(x.amt) || 0}));
 const gv = S.pocket.filter(x => x.from === src && !['spent', 'repay'].includes(x.kind) && ym(x.date) === k).map(x => ({d: x.date, t: (PK[x.kind] || 'Given') + ' to ' + mName(x.to) + (x.note ? ' (' + x.note + ')' : ''), a: Number(x.amt) || 0}));
 const rp = S.pocket.filter(x => x.to === src && x.kind === 'repay' && ym(x.date) === k).map(x => ({d: x.date, t: 'Repaid by ' + mName(x.from) + (x.note ? ' (' + x.note + ')' : ''), a: Number(x.amt) || 0}));
 const tab = S.goals.filter(g => view === 'me' ? fromMe(g) : fromPot(g)).map(g => { const L = (g.log || []).filter(l => l.d && ym(l.d) === k), A = l => Number(l.a) || 0;
  return {name: g.name || 'Tabung', put: sum(L.filter(l => !l.bill && !l.out && A(l) > 0), A), bill: sum(L.filter(l => l.bill), A), took: -sum(L.filter(l => !l.bill && !l.out && A(l) < 0), A),
   plans: L.filter(l => l.out).map(l => ({d: l.d, t: (byId('events', l.ev) || {}).title || 'A plan', a: -A(l)})), moves: L, bal: Number(g.saved) || 0}; }).filter(t => t.put || t.bill || t.took || t.plans.length);
 const tIn = sum(inc, x => x.a), tCom = sum(com, x => x.a), tSp = sum(sp, x => x.a), given = Math.max(0, sum(gv, x => x.a) - sum(rp, x => x.a)), saved = savedIn(k, view);
 const cats = {}; sp.forEach(x => { const c = cats[x.cat] || (cats[x.cat] = {n: 0, a: 0}); c.n++; c.a += x.a; });
 return {k, view, carry, carryNote, inc, com, sp, gv, rp, tab, cats, tIn, tCom, tSp, given, saved, out: tCom + tSp + given, left: stR(tIn + carry - tCom - tSp - given - saved), now: k === ym(today())}; }
function stYear(y, view){ const ms = stMonths(view).filter(k => k.startsWith(y + '-')).map(k => stMonth(k, view)); const all = f => ms.flatMap(f);
 const cats = {}; ms.forEach(m => Object.entries(m.cats).forEach(([c, v]) => { const t = cats[c] || (cats[c] = {n: 0, a: 0}); t.n += v.n; t.a += v.a; }));
 const coms = {}; ms.forEach(m => m.com.forEach(c => { const t = coms[c.t] || (coms[c.t] = {kind: c.kind, n: 0, a: 0, unpaid: 0}); t.n++; t.a += c.a; if (!c.paid) t.unpaid++; }));
 const tabs = {}; ms.forEach(m => m.tab.forEach(g => { const t = tabs[g.name] || (tabs[g.name] = {name: g.name, put: 0, bill: 0, took: 0, plans: [], bal: g.bal}); t.put += g.put; t.bill += g.bill; t.took += g.took; t.plans.push(...g.plans); }));
 const T = f => sum(ms, f);
 const o = {y, view, ms, cats, coms, tabs: Object.values(tabs), big: all(m => m.sp).sort((a, b) => b.a - a.a).slice(0, 10), carry: ms.length ? ms[0].carry : 0, tIn: T(m => m.tIn), tCom: T(m => m.tCom), tSp: T(m => m.tSp), given: T(m => m.given), saved: T(m => m.saved), out: T(m => m.out), left: ms.length ? ms[ms.length - 1].left : 0, n: all(m => m.sp).length};
 // Leftovers only carry once confirmed (or as corrected), so the months may not add up on their own: show the gap.
 o.adj = stR(o.left - (o.carry + o.tIn - o.out - o.saved)); return o; }
const stWho = view => view === 'me' ? 'My own money' + (me() ? ' (' + me().name + ')' : '') : 'Household pot';
const stName = (p, view) => 'Statement ' + (view === 'me' ? (me() ? me().name : 'Me') : (settings().name || 'Household')) + ' ' + (p.length === 4 ? p : mLabel(p));

// ----- on screen -----
let stUI = null;
function stmtCard(k, sc){ if (sc && sc !== 'home' && sc !== 'mine') return '';
 return '<div class="card"><h3>Statement <span class="m">PDF or Excel</span></h3><div class="m" style="color:var(--muted);margin-bottom:10px">Money in and out, with spending by category and tabung, to keep or share.</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost" data-stmt="'+esc(k)+'" data-stv="'+(sc === 'mine' ? 'me' : 'home')+'">'+esc(mLabel(k))+'</button><button type="button" class="btn ghost" data-stmt="'+esc(k.slice(0, 4))+'" data-stv="'+(sc === 'mine' ? 'me' : 'home')+'">Year '+esc(k.slice(0, 4))+'</button></div></div>'; }
function stmtForm(p, view){ stUI = {p: p || ym(today()), view: view === 'me' && me() ? 'me' : 'home'}; openSheet({title: 'Statement', body: '<div id="stBox"></div>'}); stDraw(); }
function stDraw(){ const box = $('#stBox'); if (!box || !stUI) return; const {p, view} = stUI, yr = p.length === 4, ks = stMonths(view);
 const years = [...new Set([...ks.map(k => k.slice(0, 4)), p.slice(0, 4)])].sort().reverse();
 const s = yr ? stYear(p, view) : stMonth(p, view); const line = (l, v, cls) => '<div class="fl'+(cls ? ' '+cls : '')+'"><span>'+l+'</span><b>'+v+'</b></div>';
 const leftL = yr ? 'Left at end of ' + (s.ms.length ? stMon(s.ms[s.ms.length - 1].k) : p) : s.now ? 'Left so far' : 'Left at end of month';
 box.innerHTML = (me() ? '<div class="chips">'+[['home', 'Household pot'], ['me', 'My own money']].map(([v, l]) => '<button type="button" class="chip'+(view === v ? ' on' : '')+'" data-stv2="'+v+'">'+l+'</button>').join('')+'</div>' : '') +
  '<div class="two"><div>'+field('Statement for', '<select id="stKind"><option value="m"'+(yr ? '' : ' selected')+'>A month</option><option value="y"'+(yr ? ' selected' : '')+'>A whole year</option></select>')+'</div><div>'+field(yr ? 'Year' : 'Month', '<select id="stPick">'+(yr ? years.map(y => opt(y, y, p)).join('') : (ks.includes(p) ? ks : [...ks, p].sort()).slice().reverse().map(k => opt(k, mLabel(k), p)).join(''))+'</select>')+'</div></div>' +
  '<div class="card flow" style="background:var(--bg);margin:6px 0 12px">' +
  (s.carry ? line(s.carry > 0 ? 'Brought forward' : 'Short from before', stRM(Math.abs(s.carry))) : '') + line('+ Money in', stRM(s.tIn)) + line('− Commitments', stRM(s.tCom)) + line('− Spending' + (yr ? '' : ' (' + s.sp.length + ')'), stRM(s.tSp)) + (s.given ? line('− Given to family', stRM(s.given)) : '') + line('− Put into tabung', stRM(s.saved)) + (yr && s.adj ? line((s.adj > 0 ? '+' : '−') + ' Leftovers not carried or corrected', stRM(Math.abs(s.adj))) : '') +
  line(s.left < 0 ? 'Overspent by' : leftL, stRM(Math.abs(s.left)), s.left < 0 ? 'tot bad' : 'tot good') + '</div>' +
  (!yr && s.carryNote === 'not confirmed yet, counted as 0' ? '<p class="note" style="margin-top:0">'+esc(stMon(addMonths(p, -1)))+'\'s leftover is not confirmed yet, so nothing is brought forward. Confirm it on Budget to include it.</p>' : '') +
  '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" data-stdl="pdf">Download PDF</button><button type="button" class="btn ghost" data-stdl="csv">Excel (CSV)</button>'+(navigator.canShare ? '<button type="button" class="btn ghost" data-stdl="share">Share PDF</button>' : '')+'</div>' +
  '<p class="note">'+(view === 'me' ? 'Covers money paid from your own pocket. Only you can make this one.' : 'Covers money paid from the household pot.')+' Plans paid from a tabung show under Tabung, not as spending, because the money was already counted when it went into the tabung.'+(view === 'me' ? '' : ' Spending paid from someone\'s own money is in their own statement.')+'</p>';
 const kd = $('#stKind'), pk = $('#stPick');
 kd.onchange = () => { stUI.p = kd.value === 'y' ? stUI.p.slice(0, 4) : (stUI.p.length === 4 ? (ks.filter(k => k.startsWith(stUI.p)).pop() || stUI.p + '-12') : stUI.p); stDraw(); };
 pk.onchange = () => { stUI.p = pk.value; stDraw(); }; }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-stmt],[data-stv2],[data-stdl]'); if (!b) return; ev.preventDefault(); ev.stopPropagation();
 if (b.dataset.stmt) return stmtForm(b.dataset.stmt, b.dataset.stv);
 if (b.dataset.stv2) { stUI.view = b.dataset.stv2; return stDraw(); }
 stOut(b.dataset.stdl, b); }, true);

// ----- files -----
async function stOut(kind, b){ const {p, view} = stUI, s = p.length === 4 ? stYear(p, view) : stMonth(p, view), name = stName(p, view);
 if (kind === 'csv') return stSave(new Blob(['﻿' + stCsv(s)], {type: 'text/csv'}), name + '.csv');
 const t0 = b.textContent; b.disabled = true; b.textContent = 'Making PDF…';
 try { const J = await stLib(), blob = stPdf(J, s).output('blob'), file = name + '.pdf';
  if (kind === 'share') { const f = new File([blob], file, {type: 'application/pdf'}); if (navigator.canShare && navigator.canShare({files: [f]})) { try { await navigator.share({files: [f], title: name}); } catch(e) {} return; } }
  stSave(blob, file); }
 catch(e) { toast(e && e.message && /^Could not/.test(e.message) ? e.message : 'Could not make the PDF. Try again.', {icon: 'err'}); }
 finally { b.disabled = false; b.textContent = t0; } }
function stSave(blob, file){ const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); toast('Saved ' + file + ' to your downloads.', {icon: 'ok'}); }
let stJ = null;
const stLib = () => stJ || (stJ = new Promise((ok, no) => { if (window.jspdf) return ok(window.jspdf.jsPDF); const s = document.createElement('script'); s.src = 'lib/jspdf.umd.min.js';
 s.onload = () => window.jspdf ? ok(window.jspdf.jsPDF) : no(new Error('x')); s.onerror = () => { stJ = null; no(new Error('Could not load the PDF maker. Check your internet and try again.')); }; document.head.appendChild(s); }));

function stCsv(s){ const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"', n = v => v ? stR(v).toFixed(2) : '', L = [];
 const yr = !!s.ms, ms = yr ? s.ms : [s];
 L.push(q(stName(yr ? String(s.y) : s.k, s.view)), q(stWho(s.view)), q('Made ' + today() + (me() ? ' by ' + me().name : '')), '');
 L.push(['', 'Amount (RM)'].map(q).join(','));
 [['Brought forward', s.carry], ['Money in', s.tIn], ['Commitments', -s.tCom], ['Spending', -s.tSp], ['Given to family', -s.given], ['Put into tabung', -s.saved], ...(s.adj ? [['Leftovers not carried between months, or corrected', s.adj]] : []), [s.left < 0 ? 'Overspent' : 'Left', s.left]].forEach(([l, v]) => L.push([q(l), stR(v).toFixed(2)].join(',')));
 L.push('', ['Date', 'Time', 'Month', 'Type', 'Description', 'Category', 'By', 'In (RM)', 'Out (RM)', 'Note'].map(q).join(','));
 ms.forEach(m => { const M = mLabel(m.k), R = (d, tm, ty, t, c, by, i, o, nt) => L.push([d, tm, M, ty, t, c, by, n(i), n(o), nt].map(q).join(','));
  if (m.carry) R(m.k + '-01', '', 'Brought forward', m.carry > 0 ? 'Left from before' : 'Short from before', '', '', m.carry > 0 ? m.carry : 0, m.carry < 0 ? -m.carry : 0, m.carryNote);
  m.inc.forEach(x => R(m.k + '-01', '', 'Money in', x.t, '', '', x.a, 0, x.note || ''));
  m.com.forEach(x => R(x.d || m.k + '-01', '', 'Commitment', x.t, x.kind, '', 0, x.a, x.paid ? 'paid' : 'not ticked paid'));
  m.sp.forEach(x => R(x.d, x.tm || '', 'Spending', x.t, x.cat, x.who, 0, x.a, ''));
  m.gv.forEach(x => R(x.d, '', 'Given to family', x.t, '', '', 0, x.a, ''));
  m.rp.forEach(x => R(x.d, '', 'Repaid to you', x.t, '', '', x.a, 0, ''));
  m.tab.forEach(g => g.moves.forEach(l => { const a = Number(l.a) || 0; if (l.out) R(l.d, '', 'Paid from tabung', ((byId('events', l.ev) || {}).title || 'A plan') + ' (tabung ' + g.name + ')', '', l.by ? mName(l.by) : '', 0, 0, stRM(-a) + ' from the tabung, not counted as spending');
   else if (l.bill) R(l.d, '', 'Tabung (from commitment)', 'Tabung ' + g.name, '', l.by ? mName(l.by) : '', 0, 0, stRM(a) + ' put in, already counted under Commitments');
   else R(l.d, '', a >= 0 ? 'Put into tabung' : 'Taken out of tabung', 'Tabung ' + g.name, '', l.by ? mName(l.by) : '', a < 0 ? -a : 0, a > 0 ? a : 0, ''); })); });
 return L.join('\r\n'); }

// PDF: A4, paper cut-out look. Standard PDF fonts only know Western letters, so other characters are dropped.
const stTxt = s => String(s ?? '').replace(/[−–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/·/g, '-').normalize('NFC').replace(/[^\x20-\x7e\xa0-\xff]/g, '').replace(/\s+/g, ' ').trim();
function stPdf(J, s){ const doc = new J({unit: 'mm', format: 'a4'}), W = 210, H = 297, M = 15, CW = W - 2 * M, yr = !!s.ms, per = yr ? String(s.y) : mLabel(s.k);
 const C = {band: [201, 122, 91], deep: [125, 58, 38], ink: [58, 46, 40], mut: [134, 115, 106], line: [234, 220, 205], card: [255, 250, 244], layer: [236, 220, 202], good: [79, 129, 74], bad: [190, 78, 60], butter: [246, 211, 127]};
 const fill = c => doc.setFillColor(c[0], c[1], c[2]), ink = c => doc.setTextColor(c[0], c[1], c[2]), font = (sz, b) => { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(sz); };
 const fit = (t, w) => { t = stTxt(t); if (doc.getTextWidth(t) <= w) return t; while (t.length > 1 && doc.getTextWidth(t + '...') > w) t = t.slice(0, -1); return t + '...'; };
 const tx = (t, x, y, o) => doc.text(stTxt(t), x, y, o || {});
 let y = 0;
 const head = first => { if (first) { fill(C.band); doc.rect(0, 0, W, 34, 'F'); for (let x = 0, i = 0; x < W; x += 4, i++) doc.triangle(x, 34, x + 4, 34, x + 2, 34 + [1.6, 2.6, 1.1, 2.2, 1.8][i % 5], 'F');
   font(10, 1); ink([255, 241, 226]); tx(settings().name || 'Rumah', M, 11); font(20, 1); doc.setTextColor(255, 255, 255); tx('Statement, ' + per, M, 21); font(10); doc.setTextColor(255, 241, 226); tx(stWho(s.view) + ' - made ' + dShort(today()) + ' ' + today().slice(0, 4) + (me() ? ' by ' + me().name : ''), M, 28); y = 46; }
  else { font(9); ink(C.mut); tx((settings().name || 'Rumah') + ' - statement, ' + per + ' - ' + stWho(s.view), M, 12); doc.setDrawColor(...C.line); doc.setLineWidth(.3); doc.line(M, 15, W - M, 15); y = 23; } };
 const room = h => { if (y + h > H - 16) { doc.addPage(); head(false); return true; } return false; };
 const tile = (x, w, l, v, c) => { fill(C.layer); doc.roundedRect(x + 1.3, y + 1.3, w, 19, 3, 3, 'F'); fill(C.card); doc.setDrawColor(...C.line); doc.setLineWidth(.25); doc.roundedRect(x, y, w, 19, 3, 3, 'FD'); font(8.5); ink(C.mut); tx(fit(l, w - 6), x + 3.5, y + 6.5); font(13, 1); ink(c || C.ink); tx(fit(v, w - 6), x + 3.5, y + 14.5); };
 const tiles = a => { const g = 4, w = (CW - g * (a.length - 1)) / a.length; room(24); a.forEach((t, i) => tile(M + i * (w + g), w, t[0], t[1], t[2])); y += 28; };
 const sec = (t, sub) => { room(30); fill(C.band); doc.roundedRect(M, y - 4.2, 2.2, 5.6, 1, 1, 'F'); font(12.5, 1); ink(C.deep); tx(t, M + 5, y); if (sub) { font(8.5); ink(C.mut); tx(fit(sub, CW - 70), W - M, y, {align: 'right'}); } y += 6; };
 // cols: [label, width, align]; rows: arrays of cells; opts: {bold: row index set, tot: last row is a total}
 const table = (cols, rows, o) => { o = o || {}; const hdr = () => { font(8, 1); ink(C.mut); let x = M; cols.forEach(c => { tx(c[0], c[2] === 'r' ? x + c[1] - 1.5 : x + 1.5, y + 3.5, c[2] === 'r' ? {align: 'right'} : {}); x += c[1]; }); y += 5.5; doc.setDrawColor(...C.line); doc.setLineWidth(.35); doc.line(M, y - 1, W - M, y - 1); };
  if (room(16)) {} hdr();
  rows.forEach((r, i) => { const tot = o.tot && i === rows.length - 1; if (room(7)) hdr(); if (tot) { doc.setDrawColor(...C.mut); doc.setLineWidth(.3); doc.line(M, y, W - M, y); } else if (i % 2) { fill([251, 245, 238]); doc.rect(M, y, CW, 6, 'F'); }
   let x = M; cols.forEach((c, j) => { const v = r[j]; const col = v && v.c; font(9, tot || (v && v.b)); ink(col || (j === 0 && !tot ? C.ink : tot ? C.ink : C.ink)); const t = fit(v && typeof v === 'object' ? v.t : v, c[1] - 3); tx(t, c[2] === 'r' ? x + c[1] - 1.5 : x + 1.5, y + 4.2, c[2] === 'r' ? {align: 'right'} : {}); x += c[1]; }); y += 6; });
  if (!rows.length) { font(9); ink(C.mut); tx(o.empty || 'Nothing here.', M + 1.5, y + 4); y += 6; } y += 6; };
 const note = t => { font(8.5); ink(C.mut); doc.splitTextToSize(stTxt(t), CW).forEach(l => { room(5); tx(l, M, y); y += 4.2; }); y += 3; };
 const P = v => v ? stRM(v) : '-', pct = (a, t) => t ? Math.round(a / t * 100) + '%' : '';
 const leftC = s.left < 0 ? C.bad : C.good;
 head(true);
 tiles([['Money in', stRM(s.tIn)], ['Money out', stRM(s.out)], ['Put into tabung', stRM(s.saved)], [s.left < 0 ? 'Overspent by' : yr ? 'Left at end' : s.now ? 'Left so far' : 'Left at end', stRM(Math.abs(s.left)), leftC]]);
 // How it adds up
 sec(yr ? 'How the year adds up' : 'How the month adds up');
 const fl = [];
 if (s.carry || (!yr && s.carryNote)) fl.push([yr ? 'Brought forward into ' + stMon(s.ms[0].k) : 'Brought forward' + (s.carryNote ? ' (' + s.carryNote + ')' : ''), stRM(s.carry)]);
 if (yr) fl.push(['+ Money in', stRM(s.tIn)]); else s.inc.forEach(x => fl.push(['+ ' + x.t + (x.note ? ' (' + x.note + ')' : ''), stRM(x.a)]));
 fl.push(['- Commitments (bills, loans' + (s.view === 'me' ? ', chip-in' : '') + ')', stRM(-s.tCom)], ['- Spending', stRM(-s.tSp)]);
 if (s.given) fl.push(['- Given to family (after repayments)', stRM(-s.given)]);
 fl.push(['- Put into tabung (savings)', stRM(-s.saved)]);
 if (yr && s.adj) fl.push([(s.adj > 0 ? '+' : '-') + ' Leftovers not carried between months, or corrected', stRM(s.adj)]);
 fl.push([{t: s.left < 0 ? '= Overspent' : yr ? '= Left at the end of ' + (s.ms.length ? mLabel(s.ms[s.ms.length - 1].k) : per) : s.now ? '= Left so far' : '= Left at the end of the month', b: 1}, {t: stRM(s.left), b: 1, c: leftC}]);
 table([['', CW - 40, 'l'], ['Amount', 40, 'r']], fl, {tot: true});
 if (!yr && s.carryNote === 'not confirmed yet, counted as 0') note('The leftover from ' + mLabel(addMonths(s.k, -1)) + ' is not confirmed yet in the app, so nothing is brought forward. Confirm it on Money > Budget and make the statement again.');
 if (yr) { sec('Month by month');
  const rows = s.ms.map(m => [mLabel(m.k), P(m.tIn), P(m.tCom), P(m.tSp), P(m.given), P(m.saved), {t: stRM(m.left), c: m.left < 0 ? C.bad : null}]);
  rows.push(['Year', stRM(s.tIn), stRM(s.tCom), stRM(s.tSp), stRM(s.given), stRM(s.saved), '']);
  table([['Month', 38, 'l'], ['In', 24, 'r'], ['Commitments', 26, 'r'], ['Spent', 24, 'r'], ['Given', 20, 'r'], ['Tabung', 22, 'r'], ['Left', CW - 154, 'r']], rows, {tot: true});
  note('Left is what remained at the end of each month, after anything brought forward. A month\'s leftover only carries into the next month once someone confirms it on Money > Budget.'); }
 // Spending by category
 const cats = Object.entries(s.cats).sort((a, b) => b[1].a - a[1].a), nm = yr ? s.ms.length || 1 : 1;
 sec('Spending by category', (yr ? s.n : s.sp.length) + ' items, ' + stRM(s.tSp));
 table(yr ? [['Category', CW - 96, 'l'], ['Items', 18, 'r'], ['Total', 30, 'r'], ['A month', 28, 'r'], ['Share', 20, 'r']] : [['Category', CW - 68, 'l'], ['Items', 18, 'r'], ['Amount', 30, 'r'], ['Share', 20, 'r']],
  cats.map(([c, v]) => yr ? [c, String(v.n), stRM(v.a), stRM(v.a / nm), pct(v.a, s.tSp)] : [c, String(v.n), stRM(v.a), pct(v.a, s.tSp)]), {empty: 'No spending logged.'});
 // Commitments
 if (yr) { const cs = Object.entries(s.coms).sort((a, b) => b[1].a - a[1].a); sec('Commitments', stRM(s.tCom));
  table([['Commitment', CW - 92, 'l'], ['Type', 36, 'l'], ['Months', 20, 'r'], ['Total', 36, 'r']], cs.map(([t, v]) => [t + (v.unpaid ? ' (' + v.unpaid + ' not ticked paid)' : ''), v.kind, String(v.n), stRM(v.a)]), {empty: 'No commitments.'}); }
 else { sec('Commitments', stRM(s.tCom)); table([['Due', 22, 'l'], ['Commitment', CW - 100, 'l'], ['Type', 30, 'l'], ['Paid', 18, 'l'], ['Amount', 30, 'r']], s.com.map(c => [c.d ? dShort(c.d) : '', c.t, c.kind, c.paid ? {t: 'Paid', c: C.good} : {t: 'Not yet', c: C.bad}, stRM(c.a)]), {empty: 'No commitments.'}); }
 // Tabung
 const tabs = yr ? s.tabs : s.tab;
 sec('Tabung (savings)', 'Put in ' + stRM(s.saved));
 table([['Tabung', CW - 118, 'l'], ['Put in', 26, 'r'], ['By commitment', 28, 'r'], ['Taken out', 24, 'r'], ['Balance now', 40, 'r']], tabs.map(t => [t.name, P(t.put), P(t.bill), P(t.took), stRM(t.bal)]), {empty: 'No tabung movements.'});
 const plans = tabs.flatMap(t => t.plans.map(p => ({...p, g: t.name})));
 if (plans.length) { sec('Plans paid from a tabung', 'not counted as spending'); table([['Date', 24, 'l'], ['Plan', CW - 94, 'l'], ['From tabung', 40, 'l'], ['Amount', 30, 'r']], plans.sort((a, b) => a.d.localeCompare(b.d)).map(p => [dShort(p.d), p.t, p.g, stRM(p.a)])); }
 note('"Put in" counts toward this statement as savings. Money that goes into a tabung through a commitment is counted under Commitments. Plans paid from a tabung use money that was already set aside, so they are not counted as spending again.');
 // Given to family
 const gv = yr ? s.ms.flatMap(m => m.gv) : s.gv, rp = yr ? s.ms.flatMap(m => m.rp) : s.rp;
 if (gv.length || rp.length) { sec('Given to family', stRM(s.given)); table([['Date', 24, 'l'], ['What', CW - 54, 'l'], ['Amount', 30, 'r']], [...gv.map(x => [dShort(x.d), x.t, stRM(x.a)]), ...rp.map(x => [dShort(x.d), x.t, {t: stRM(-x.a), c: C.good}])]); }
 // Spending list
 if (yr) { if (s.big.length) { sec('Biggest spending'); table([['Date', 24, 'l'], ['What', CW - 114, 'l'], ['Category', 36, 'l'], ['By', 24, 'l'], ['Amount', 30, 'r']], s.big.map(x => [dShort(x.d), x.t, x.cat, x.who, stRM(x.a)])); }
  note('Every item for the year is in the Excel (CSV) statement.'); }
 else { sec('All spending', s.sp.length + ' items'); table([['Date', 32, 'l'], ['What', CW - 122, 'l'], ['Category', 36, 'l'], ['By', 24, 'l'], ['Amount', 30, 'r']], s.sp.map(x => [dShort(x.d) + (x.tm ? ' ' + fmtTime(x.tm) : ''), x.t, x.cat, x.who, stRM(x.a)]), {empty: 'No spending logged.'}); }
 const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); font(8); ink(C.mut); tx('From what was logged in the app. Amounts in Malaysian ringgit (RM).', M, H - 8); tx('Page ' + i + ' of ' + n, W - M, H - 8, {align: 'right'}); }
 doc.setProperties({title: stName(yr ? String(s.y) : s.k, s.view)}); return doc; }
