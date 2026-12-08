# Multi-day events ("period"): an event has date (first day) and optional end (last day).
P = [
 ("occurs", "function occurs(e, d){ if (!e.date || d < e.date || (e.until && d > e.until)) return false; if (d === e.date) return true;",
  "// Events that last more than one day: date = first day, end = last day. A repeating one repeats the whole period.\n"
  "const evDays = e => e.end && e.date && e.end > e.date ? Math.min(dd(e.date, e.end), 366) + 1 : 1;\n"
  "function evDayOf(e, d){ for (let k = 0, n = evDays(e); k < n; k++) if (occurs1(e, addDays(d, -k))) return k + 1; return 0; }\n"
  "function occurs(e, d){ return evDays(e) > 1 ? evDayOf(e, d) > 0 : occurs1(e, d); }\n"
  "function occurs1(e, d){ if (!e.date || d < e.date || (e.until && d > e.until)) return false; if (d === e.date) return true;"),
 ("agenda", "function agenda(from, n){ const out = []; for (let i = 0; i < n; i++) out.push(...dayItems(addDays(from,i))); return out; }",
  "function agenda(from, n){ const out = [], seen = new Set(); for (let i = 0; i < n; i++) out.push(...dayItems(addDays(from,i)).filter(x => { if (x.kind !== 'ev' || evDays(x.e) < 2) return true; const s = addDays(x.d, 1 - evDayOf(x.e, x.d)); if (seen.has(x.e.id + s)) return false; seen.add(x.e.id + s); return true; })); return out; }"),
 ("row meta", "<div class=\"m\">'+(byTime ? '' : esc(fmtTime(e.time))+' · ')+esc(e.who ? mName(e.who) : 'Whole family')",
  "<div class=\"m\">'+(evDays(e) > 1 ? (() => { const n = evDays(e), k = evDayOf(e, x.d), s = addDays(x.d, 1 - k); return esc(dShort(s) + ' to ' + dShort(addDays(s, n - 1))) + ' · Day ' + k + ' of ' + n + ' · '; })() : '')+(byTime ? '' : esc(fmtTime(e.time))+' · ')+esc(e.who ? mName(e.who) : 'Whole family')"),
 ("form dates", "'<div class=\"two\"><div>'+field('Date', inp('date', e.date, 'type=\"date\"'))+'</div><div>'+field('Time (optional)', inp('time', e.time, 'type=\"time\"'))+'</div></div>' +",
  "'<div class=\"two\"><div>'+field('From', inp('date', e.date, 'type=\"date\" oninput=\"const t=this.form.end; t.min=this.value; if (t.value && t.value < this.value) t.value=this.value\"'))+'</div><div>'+field('To (if more than a day)', inp('end', e.end || '', 'type=\"date\" min=\"'+esc(e.date||'')+'\"'))+'</div></div>' +\n"
  " field('Time (optional)', inp('time', e.time, 'type=\"time\"')) +"),
 ("form save", "const d = {title, date: f.date.value || today(), time: f.time.value,",
  "const d = {title, date: f.date.value || today(), end: '', time: f.time.value,"),
 ("form save end", "if (d.goalId === 'new') d.goalId = newGoalFor(title, d.cost, d.paidFrom, ym(d.date)); ui.day = d.date; if (e.id) api.upd('events'",
  "if (f.end.value > d.date) d.end = f.end.value; if (d.goalId === 'new') d.goalId = newGoalFor(title, d.cost, d.paidFrom, ym(d.date)); ui.day = d.date; if (e.id) api.upd('events'"),
 ("goal event", "S.events.filter(v => v.goalId === g.id && (v.date >= today()",
  "S.events.filter(v => v.goalId === g.id && ((v.end || v.date) >= today()"),
]

def apply(s, sub=None):
    for label, old, new in P:
        if sub:
            s = sub(s, old, new, label='period ' + label)
        else:
            assert s.count(old) == 1, label
            s = s.replace(old, new)
    return s

