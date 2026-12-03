# Rumah Kita

The family app for chores, money, plans and groceries, for many families. Each family has its own
household; only the people it adds can sign in. Built from the family household app
([akiffwork/household](https://github.com/akiffwork/household)) so improvements flow across.

- Live site: https://akiffwork.github.io/rumahkita/ (GitHub Pages, branch `main`, root)
- Backend: Firebase project `dalamrumah` (Auth with Google, Firestore and Storage in asia-southeast1)

## Who can do what

| Role | How you get it | Can |
| --- | --- | --- |
| Rumah Kita admin | Email listed in Firestore `rumahConfig/admins` (`emails` array), set in the Firebase console | Invite families (Household sheet) |
| Owner | Invited, then starts a household | Add/remove anyone, make co-admins |
| Co-admin | Owner makes them one | Add/remove members |
| Member | Added by owner or co-admin | Use the app; cannot add anyone |

Rules live in `firestore.rules` and are checked by `tests/rules.test.mjs`:

    npx firebase emulators:exec --only firestore "node tests/rules.test.mjs"

## Keeping up with the household app

    python3 tools/sync-household.py ../household

copies the household app, renames its phone storage and caches (`rk:` / `rk-`), and inserts
`kita/families.js` (households, roles, invites) and `kita/plus.js` (Lite/Plus). `kita/BASE` records the household commit it came
from. If the household app changed a spot the script hooks into, it stops and names it.

## Not on yet

Push notifications and payment auto-log need the server functions deployed to `dalamrumah`
(`vapidKey` and `payLog` in `config.js`). Payments (ToyyibPay) come in a later step.

## Lite and Plus

Every household starts on Lite (`plan: 'lite'`). A Rumah Kita admin switches a home to Plus under
Household > Households and plans. The locks live in `kita/plus.js`: they wrap the household app's own
views and forms, so the household app needs no changes.
