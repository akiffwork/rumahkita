# Statements: a month or a year of money in and out (Household pot or Me), as a PDF or a CSV for Excel.
# The code is tools/statement.js; this inserts it and adds a Statement card under Money > Budget.
# Shared by the household app (applied once to app.js) and Rumah Kita (applied by sync-household.py).
# Both apps also need lib/jspdf.umd.min.js (jsPDF 4.2.1, MIT), loaded only when a PDF is made.
import os
JS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'statement.js'), encoding='utf-8').read()
P = [
 ("code", "/* ---------- \"Tolong\" requests ---------- */", JS + "\n/* ---------- \"Tolong\" requests ---------- */"),
 ("budget card", "'<div class=\"m\" style=\"color:var(--muted)\">Nothing logged this month. Tap + to add.</div>') + '</div>';",
  "'<div class=\"m\" style=\"color:var(--muted)\">Nothing logged this month. Tap + to add.</div>') + '</div>' + stmtCard(k, me() ? sc : 'home');"),
]

def apply(s, sub=None):
    for label, old, new in P:
        if sub:
            s = sub(s, old, new, label='statement ' + label)
        else:
            assert s.count(old) == 1, label
            s = s.replace(old, new)
    return s

if __name__ == '__main__':
    import sys
    p = sys.argv[1]; s = apply(open(p, encoding='utf-8').read()); open(p, 'w', encoding='utf-8').write(s)
