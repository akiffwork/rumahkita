# Rumah Kita

A family app for chores, money, plans, groceries, house upkeep and tax receipts. It works offline on the phone and keeps each family's data in **their own Google Drive**. There is no server and no shared database.

- Live: https://akiffwork.github.io/rumahkita/
- Demo (stays in your browser): https://akiffwork.github.io/rumahkita/?demo

## How the data is kept

| What | Where |
|---|---|
| Everything both husband and wife see | `rumah-data.json` in the "Rumah Kita" folder of whoever started the home, shared with the spouse |
| Photos and receipts | the `Photos` folder next to it |
| Private income, private spending, private goals | `rumahkita.json` in each person's hidden app folder in Drive |
| A working copy | the phone itself, so it opens offline |

The app syncs every 20 seconds while it is open, and whenever it comes back to the screen. Each entry carries its last change time, and the newest change wins. A deleted entry stays deleted unless someone restores it from the Bin.

The app asks only for `drive.file` (files it made or you picked) and `drive.appdata` (its hidden folder). It cannot see anything else in your Drive.

## One-time Google Cloud setup (owner of this copy)

1. In https://console.cloud.google.com create a new project (e.g. "Rumah Kita").
2. APIs & Services > Library: enable **Google Drive API** and **Google Picker API**.
3. OAuth consent screen: External, app name "Rumah Kita", your email. Add the scopes `drive.file` and `drive.appdata`. While it is in Testing, add each family's Gmail under Test users (up to 100).
4. Credentials > Create credentials > OAuth client ID > Web application. Authorised JavaScript origins: `https://akiffwork.github.io`. Copy the client ID.
5. Credentials > Create credentials > API key. Restrict it to the Google Picker API and the website `https://akiffwork.github.io/*`.
6. IAM & Admin > Settings: copy the project number.
7. Put the three values in `config.js`.

Not done here: push reminders and automatic payment logging. They need a server, so they are only in the full household version.
