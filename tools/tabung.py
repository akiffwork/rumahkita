# Plans (calendar events) paid from a tabung: pick an existing savings goal, even a general one
# like "Travel" shared by many plans, in the event's "Paid from"; pay it out with one tap.
# Shared by the household app (applied once to app.js) and Rumah Kita (applied by sync-household.py).
P = [
 ("helpers", "function tabungBar(x, fallback){ const g = x.goalId ? byId('goals', x.goalId) : null; if (!g) return '';",
  "// Pay a plan from a tabung. The select sets the hidden paidFrom / goalId the form already saves.\n"
  "const tabPf = g => g.paidFrom || (isHome(g) ? 'home' : (g.owner || meId() || 'home'));\n"
  "const payOpt = (v, label, pf, gid, cur) => '<option value=\"'+esc(v)+'\" data-pf=\"'+esc(pf)+'\" data-g=\"'+esc(gid)+'\"'+(v === cur ? ' selected' : '')+'>'+esc(label)+'</option>';\n"
  "function payFromSel(x){ const gs = S.goals.filter(mineOrHome), g = x.goalId && gs.find(y => y.id === x.goalId), cur = g ? 't:' + g.id : (x.paidFrom || 'home');\n"
  " return field('Paid from', '<select name=\"payFrom\" onchange=\"const o=this.selectedOptions[0],f=this.form;f.goalId.value=o.dataset.g;f.paidFrom.value=o.dataset.pf\">' +\n"
  "  payOpt('home', 'Household pot', 'home', '', cur) + S.members.filter(ADULT).map(m => payOpt(m.id, m.id === meId() ? 'Me ('+m.name+')' : m.name, m.id, '', cur)).join('') +\n"
  "  '<optgroup label=\"From a tabung (savings)\">' + gs.map(y => payOpt('t:' + y.id, 'Tabung ' + y.name + ' · ' + rm(y.saved || 0) + ' saved', tabPf(y), y.id, cur)).join('') + payOpt('t:new', '+ Start a new tabung for this', 'home', 'new', cur) + '</optgroup></select>') +\n"
  "  '<input type=\"hidden\" name=\"paidFrom\" value=\"'+esc(g ? tabPf(g) : (x.paidFrom || 'home'))+'\"><input type=\"hidden\" name=\"goalId\" value=\"'+esc(g ? g.id : '')+'\">' +\n"
  "  '<p class=\"note\" style=\"margin-top:-4px\">Pick a tabung like Travel and many plans can share it. Tap Pay on the plan when the money goes out.</p>'; }\n"
  "// Open plans that will take money from this tabung.\n"
  "const tabPlans = gid => [...S.events.filter(e => e.goalId === gid && e.cost && !e.paidOut && ((e.end || e.date) >= today() || (e.repeat && e.repeat !== 'none'))).map(e => ({t: e.title, a: e.cost})), ...S.upkeep.filter(u => u.goalId === gid && !u.doneAt && u.budget).map(u => ({t: u.title, a: u.budget}))];\n"
  "function evPay(e){ const g = e && e.goalId && byId('goals', e.goalId); if (!g || !e.cost) return; const gp = strip(g), ep = strip(e), amt = e.cost;\n"
  " api.upd('goals', g.id, {saved: Math.max(0, Math.round(((g.saved||0) - amt)*100)/100), log: [...(g.log||[]), {d: today(), a: -amt, by: meId() || '', out: 1, ev: e.id}].slice(-60)});\n"
  " api.upd('events', e.id, {paidOut: today()});\n"
  " toast(rm2(amt) + ' taken from tabung ' + g.name + ' for ' + e.title + ((g.saved||0) < amt ? '. The tabung only had ' + rm2(g.saved||0) + '.' : '.'), {icon: 'ok', undo: () => { api.set('goals', g.id, gp); api.set('events', e.id, ep); }, ms: 8000}); }\n"
  "document.addEventListener('click', ev => { const b = ev.target.closest('[data-evpay]'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); evPay(byId('events', b.dataset.evpay)); }, true);\n"
  "function tabungBar(x, fallback){ const g = x.goalId ? byId('goals', x.goalId) : null; if (!g) return '';\n"
  " const tp = tabPlans(g.id); if (tp.length > 1) { const need = sum(tp, p => Number(p.a) || 0), sv = g.saved || 0, gp = need ? Math.min(100, sv / need * 100) : 0;\n"
  "  return '<div class=\"tabung\"><div class=\"m\">Tabung <b>'+esc(g.name)+'</b>: '+rm(sv)+' saved for '+tp.length+' plans ('+rm(need)+')'+(sv >= need ? ' · enough' : ' · short '+rm(need - sv))+'</div><div class=\"bar\"><i style=\"width:'+gp.toFixed(1)+'%\"></i></div></div>'; }"),
 ("event form", "'<div class=\"two\"><div>'+field('Cost (RM, optional)', inp('cost', e.cost, 'inputmode=\"decimal\" placeholder=\"e.g. 800\"'))+'</div><div>'+payerSel(e)+'</div></div>' + tabungSel(e) +",
  "field('Cost (RM, optional)', inp('cost', e.cost, 'inputmode=\"decimal\" placeholder=\"e.g. 800\"')) + payFromSel(e) +"),
 ("event row", "(e.cost ? ' · '+rm(e.cost)+(e.paidFrom ? ', '+esc(payTxt(e)) : '') : '')+'</div>'+tabungBar(e, e.cost)+'</div>'",
  "(e.cost ? ' · '+rm(e.cost)+(() => { const g = e.goalId && byId('goals', e.goalId); return g ? ', '+(e.paidOut ? 'paid from' : 'from')+' tabung '+esc(g.name) : e.paidFrom ? ', '+esc(payTxt(e)) : ''; })() : '')+'</div>'+(e.paidOut ? '' : tabungBar(e, e.cost)+(e.goalId && e.cost && byId('goals', e.goalId) && (!e.repeat || e.repeat === 'none') ? '<button type=\"button\" class=\"btn ghost\" style=\"margin-top:6px;padding:6px 12px;font-size:13px\" data-evpay=\"'+esc(e.id)+'\">Pay '+rm(e.cost)+' from tabung</button>' : ''))+'</div>'"),
]

def apply(s, sub=None):
    for label, old, new in P:
        if sub:
            s = sub(s, old, new, label='tabung ' + label)
        else:
            assert s.count(old) == 1, label
            s = s.replace(old, new)
    return s

if __name__ == '__main__':
    import sys
    p = sys.argv[1]; s = apply(open(p, encoding='utf-8').read()); open(p, 'w', encoding='utf-8').write(s)
