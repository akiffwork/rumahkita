#!/usr/bin/env python3
"""Rebuild Rumah Kita's app from the family household app (github.com/akiffwork/household).

Usage: python3 tools/sync-household.py <path to household checkout>

Copies app.js, avatars.js, style.css, index.html and sw.js, renames storage keys and caches so the
two apps never clash on one phone, adds small hooks, and inserts kita/families.js (households, roles,
invites). Every replacement must match: if the household app changed a spot, the script stops and
says which one, so it can be fixed by hand. Records the household commit in kita/BASE.
"""
import os, re, subprocess, sys

src = sys.argv[1] if len(sys.argv) > 1 else '../household'
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(src, p), encoding='utf-8').read()
wr = lambda p, s: open(os.path.join(here, p), 'w', encoding='utf-8').write(s)


def sub(s, old, new, count=1, label=''):
    n = s.count(old)
    if (count == 'all' and n == 0) or (count != 'all' and n != count):
        sys.exit(f'sync: expected {count} of [{label or old[:60]}], found {n}')
    return s.replace(old, new)


# ---------- app.js ----------
a = rd('app.js')
a = sub(a, "import { firebaseConfig, HOUSEHOLD, googleClientId, vapidKey } from './config.js';",
        "import * as CFG from './config.js';\nconst { firebaseConfig, HOUSEHOLD, googleClientId, vapidKey } = CFG;\nconst PAYLOG = CFG.payLog !== false;", label='import')
a = sub(a, "'households', HOUSEHOLD", "'households', HH", 'all')
a = sub(a, "const P = c =>", "let HH = HOUSEHOLD; // Rumah Kita: set to the signed-in family's household\nconst P = c =>")
# storage keys and pin salt: rumah: -> rk:, rumah-demo: -> rk-demo:
a = re.sub(r"(['\"])rumah:", r"\1rk:", a)
a = re.sub(r"(['\"])rumah-demo:", r"\1rk-demo:", a)
a = a.replace("'rumah-pin:", "'rk-pin:")
a = sub(a, "https://asia-southeast1-snagwise.cloudfunctions.net/payIn", "https://asia-southeast1-' + firebaseConfig.projectId + '.cloudfunctions.net/payIn", label='payIn url')
# Auto-log needs the server functions; hide it until they are deployed (config payLog).
a = sub(a, "<button class=\"link\" data-act=\"payalerts\">Auto-log</button>", "'+(PAYLOG ? '<button class=\"link\" data-act=\"payalerts\">Auto-log</button>' : '')+'", label='autolog link')
a = sub(a, " '<label>Auto-log payments</label>", " (PAYLOG ? '<label>Auto-log payments</label>", label='autolog me')
a = sub(a, "(myMoney.payKey ? 'Open' : 'Set up')+'</button></div>' +", "(myMoney.payKey ? 'Open' : 'Set up')+'</button></div>' : '') +", label='autolog me end')
# Household sheet: who can sign in + invites
a = sub(a, " '<label>Try it out</label>", " kitaPlanRow() + kitaSection() +\n '<label>Try it out</label>", label='settings hook')
a = sub(a, "Date.now() - 30*864e5", "Date.now() - binDays()*864e5", label='bin days')
# Screens
a = sub(a, "wishes:vWishes})[", "wishes:vWishes, admin:kitaAdminView})[", label='admin tab view')
a = sub(a, " else if (mode === 'denied')", " else if (mode === 'nohome') body = kitaNoHome();\n else if (mode === 'denied')", label='render hook')
# Boot: find the family's household first, then listen to it
a = sub(a, "  mode = 'loading'; render(); timer = setTimeout(() => { slow = true; render(); }, 8000);\n",
        "  mode = 'loading'; render(); timer = setTimeout(() => { slow = true; render(); }, 8000);\n"
        "  if (KITA) { kitaFind().then(r => { if (user !== u) return; if (r !== 'ok') { clearTimeout(timer); mode = 'nohome'; return render(); } listen(u); }); return; }\n"
        "  listen(u);\n });\n function listen(u){\n", label='boot split')
a = sub(a, "  unsubs.push(...COLS.map(c => FB.onSnapshot(P(c),", "  unsubs.push(...COLS.filter(kitaCol).map(c => FB.onSnapshot(P(c),", label='kid collections')
a = sub(a, "   denied)));\n });\n})();", "   denied)));\n  kitaListen(unsubs);\n }\n kitaStart = () => { mode = 'loading'; render(); listen(user); };\n})();", label='boot end')
# Sign-in card: Rumah Kita families are invited on WhatsApp and sign in with the Google email they gave.
a = sub(a, "Sign in with your Google account to see and edit the household. Only family accounts are let in.", "Sign in with the Google account your family uses. Invited? Use the Google email you gave us on WhatsApp.", label='signin text')
# Tax can be private (kita/taxscope.js): a private spending entry may keep its tax receipt, which takes its For.
a = sub(a, "const tOn = f.tx && f.tx.checked; if (tOn && d.priv) { $('#txMsg').textContent = 'Tax receipts are seen by both of you. Choose \"Just me, shared\" or Household to keep this as a tax receipt.'; return false; }", "const tOn = f.tx && f.tx.checked;", label='private tax ok')
a = sub(a, "who: f.twho.value, spendId: sid, file:", "who: f.twho.value, spendId: sid, ...(KITA ? {scope: d.scope || 'home', owner: d.owner || '', priv: !!d.priv} : {}), file:", label='tax takes spend scope')
a = sub(a, "   if (cur) api.upd('tax', cur.id, td); else {", "   if (cur && KITA && !!cur.priv !== !!td.priv) saveItem('tax', cur, td); else if (cur) api.upd('tax', cur.id, td); else {", label='tax moves with spend')
fam = ''.join(open(os.path.join(here, 'kita', f), encoding='utf-8').read() for f in ('families.js', 'plus.js', 'look.js', 'geo.js', 'guide.js', 'admin.js', 'drive.js', 'wish.js', 'install.js', 'autolog.js', 'chorenote.js', 'trial.js', 'pause.js', 'diet.js', 'homeorder.js', 'taxscope.js'))
a = sub(a, "/* ---------- boot ---------- */", fam + "\n/* ---------- boot ---------- */", label='families insert')
a = sub(a, "rumah-chores", "rk-chores", 'all')
a = sub(a, 'placeholder="e.g. Rumah Akeep"', 'placeholder="e.g. Rumah Ali"', label='name placeholder')
a = sub(a, "if (m) m.content = dark ? '#7f4a37' : '#c97a5b'; }", "if (m) m.content = kitaHeadColor(dark); }", label='scheme head colour')
a = sub(a, "Saved on this phone only.</p>' +", "Saved on this phone only.</p>' + kitaSchemeRow() +", label='scheme chips')
# With nobody else in the home there is one "to" radio, and f.to is then that input, not a list.
a = sub(a, "[...f.to]", "[...document.querySelectorAll('#sheetForm [name=to]')]", label='note to radios')
# Events can span several days (From/To). Shared with the household app.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import period, tabung, statement
a = period.apply(a, sub)
a = tabung.apply(a, sub)
a = statement.apply(a, sub)
wr('app.js', a)

# ---------- other files ----------
wr('avatars.js', rd('avatars.js'))
wr('style.css', rd('style.css') + '\n' + open(os.path.join(here, 'kita', 'kita.css'), encoding='utf-8').read())

i = rd('index.html')
i = re.sub(r'<title>.*?</title>', '<title>Rumah Kita</title>', i)
i = re.sub(r'<meta name="description" content=".*?">', '<meta name="description" content="Chores, money, plans and groceries for your whole family, on every phone.">', i)
i = sub(i, "localStorage.getItem('rumah:theme')", "localStorage.getItem('rk:theme')")
i = sub(i, "document.documentElement.dataset.theme=t}catch(e){}", "document.documentElement.dataset.theme=t;var c=localStorage.getItem('rk:scheme');if(c==='pandan'||c==='laut')document.documentElement.dataset.scheme=c}catch(e){}", label='scheme boot')
i = sub(i, 'content="Rumah">', 'content="Rumah Kita">', label='apple title')
wr('index.html', i)

w = rd('sw.js')
# The cache name also changes when anything in kita/ changes, so phones pick up Rumah Kita-only updates.
import hashlib
kh = hashlib.sha1(''.join(open(os.path.join(here, 'kita', f), encoding='utf-8').read() for f in sorted(os.listdir(os.path.join(here, 'kita')))).encode() + open(os.path.join(here, 'tools', 'period.py'), 'rb').read() + open(os.path.join(here, 'tools', 'tabung.py'), 'rb').read() + open(os.path.join(here, 'tools', 'statement.py'), 'rb').read() + open(os.path.join(here, 'tools', 'statement.js'), 'rb').read() + open(os.path.abspath(__file__), 'rb').read()).hexdigest()[:6]
w = re.sub(r"const V = 'rumah-v(\d+)';", lambda m: f"const V = 'rk-v{m.group(1)}-{kh}';", w)
w = sub(w, "k.startsWith('rumah-')", "k.startsWith('rk-')")
# GitHub Pages lets browsers keep files for 10 minutes; ask the server each time (a cheap 304 when unchanged)
# so a fix reaches phones on the next open, not 10 minutes later.
w = sub(w, "e.respondWith(fetch(req).then(r =>", "e.respondWith(fetch(req, {cache: 'no-cache'}).then(r =>", label='sw no-cache')
# Chore pushes stay on the phone until the chore is done (kita/chorenote.js clears them): they need a tap
# to go away, buzz again when repeated, and tapping one opens Chores without clearing it.
w = sub(w, "  e.notification.close();\n", "  if (!/^chore-/.test(e.notification.tag || '')) e.notification.close();\n", label='sw chore click')
w = sub(w, "tag: d.tag || 'rumah', data: {url: d.url || './#chores'}});", "tag: d.tag || 'rumah', data: {url: d.url || './#chores'}, ...(/^chore-/.test(d.tag || '') ? {requireInteraction: true, renotify: true} : {})});", label='sw chore sticky')
wr('sw.js', w)

base = subprocess.run(['git', '-C', src, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
wr('kita/BASE', base + '\n')
print('synced from household', base)
