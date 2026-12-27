# SteamSnag

Get a push alert the moment a paid game on Steam, Epic or GOG becomes **free to keep**.
No account, no ads, no tracking.

```
GitHub Actions (every 30 min)          Your phone
┌──────────────────────────┐          ┌──────────────────────────┐
│ checker/  (Node)         │  push    │ app/  (Expo, Android)    │
│  • asks Steam, Epic, GOG │ ───────▶ │  • joins topics like     │
│  • writes feed/us.json   │  (FCM    │    free-us-steam         │
│  • alerts new games      │  topics) │  • reads feed/us.json    │
└──────────────────────────┘          │  • "ending soon" reminder│
                                      └──────────────────────────┘
```

| Folder | What it is |
|---|---|
| `checker/` | Node script that finds 100%-off games and sends alerts |
| `feed/` | The checker's output: one JSON file per region, read by the app |
| `.github/workflows/` | Runs the checker every 30 minutes and saves the feed |
| `app/` | The Expo (React Native) app, "Obsidian glass" design |
| `store/` | Google Play text, pictures, form answers and launch steps |
| `site/` | The download page and privacy policy, plain HTML, live at https://steamsnag.app |

## Try it right now (no setup)

```powershell
cd app
npm install
npx expo start
```

Press `w` for the browser, or scan the QR code with **Expo Go** on your phone.
With no feed configured, the app shows bundled sample games. Push alerts and
home screen widgets don't work in Expo Go or the browser; everything else does.

Run the checker on your PC (it writes `feed/`, and only logs alerts without a Firebase key):

```powershell
cd checker
npm install
npm run check
```

## Going live

You need a free **GitHub** account and a free **Firebase** project. About 20 minutes.

### 1. Put the project on GitHub

Create a repository (public is simplest: the app reads the feed from it), then push this folder to it.
In the repository: **Settings → Actions → General → Workflow permissions → Read and write**.

### 2. Create the Firebase project

1. Go to the Firebase console and add a project (Analytics not needed).
2. **Add app → Android**, package name `com.steamsnag.app`. Download `google-services.json`
   and put it in `app/`. (It's client config, not a secret, so it can be committed.)
3. **Project settings → Service accounts → Generate new private key.** This file *is* secret:
   don't commit it.
4. In GitHub: **Settings → Secrets and variables → Actions → New repository secret**,
   name `FIREBASE_SERVICE_ACCOUNT`, value: the whole contents of that key file.

### 3. Point the app at your feed

In `app/eas.json`, replace `whitetiger47/steamsnag` in both places.
For local runs, set the same URL instead:

```powershell
$env:EXPO_PUBLIC_FEED_BASE_URL = "https://raw.githubusercontent.com/YOUR_GITHUB_NAME/YOUR_REPO/main/feed"
```

### 4. Start the checker

GitHub's own schedule can run hours late, so each check starts the next one after a wait. Set the wait up once:
**Settings → Environments → New environment**, name `check-timer`, tick **Wait timer**, enter `30`, save.

Then GitHub → **Actions → Check free games → Run workflow**. The first run saves today's
free games without alerting (so you aren't flooded); after that, every new free game sends
one alert. It then runs every 30 minutes by itself.

All six regions in `checker/src/regions.js` are checked by default. To check fewer, add a repository
**variable** `REGIONS` such as `us,gb,eu`. The app asks for a region during setup.

### 5. Install the real app on your Android phone

```powershell
cd app
npx eas-cli@latest login
npx eas-cli@latest build --profile preview --platform android
```

EAS builds an APK in the cloud and gives you a link to install it on your phone.
Open SteamSnag, tap **Turn on alerts**, and you're subscribed.

To test an alert without waiting for a real giveaway: in the Firebase console use
**Messaging → New campaign → Notifications**, target the topic `free-us-steam`.

### 6. Publish the download page

`site/` is live at https://steamsnag.app, hosted on Vercel (project root directory `site`, no build step). Every change to
`site/` on `main` goes live by itself; `site/vercel.json` skips the checker's feed commits.
Its Download button opens the newest GitHub release.

### 7. Build and release the app

1. Raise `version` in `app/app.config.js` and push.
2. Run **Actions → Build app**. It builds on GitHub (about half an hour) and publishes a pre-release to try on a phone.
   It needs the `EXPO_TOKEN` repository secret, an access token from expo.dev.
3. Run **Actions → Release app** with the version and what's new. The Download button then serves it, and `feed/app.json`
   makes copies from 1.2.0 on show "SteamSnag X is out" with an Update button (`app/src/lib/update.ts`).

### 8. Google Play

**Actions → Build for Google Play** makes the `.aab` file Play wants, from the `play` profile in `app/eas.json`. That profile
sets `PLAY_STORE=1`, which removes the Update button because Play only allows updates through Play. The store text, pictures,
form answers and launch steps are in `store/`. Raise `version` before every upload: Play refuses a version number twice.

## How it works

**Finding free games** (`checker/src/stores/`)
- **Steam:** store search filtered to free specials, keeping only 100%-off items. Each one's
  details come from Steam's `appdetails` API, and the end time is read from the store page
  ("Free to keep when you get it before…"), requested in UTC.
- **Epic:** Epic's public free-games promotions feed, which includes exact end dates.
- **GOG:** GOG's catalog filtered to games discounted to 0. GOG doesn't publish end times,
  so these show "Limited time".
- **Epic prices:** Epic lists giveaways as costing 0, so the checker uses the Steam price of a game with
  exactly the same title. No match means no price, never a guess.
- **GOG giveaways:** the "Get it free" banner on GOG's front page keeps its normal price in the catalog, so the checker
  reads it separately. GOG charges dollars in some countries, such as India; there we use Steam's price or show none.
- **Extra Epic games:** Epic's own list leaves out smaller free games. They come from
  [GamerPower](https://www.gamerpower.com/api-read) and go in the feed's `extra` list, which sends no alerts and only the
  website shows. GamerPower asks for a visible link wherever its games are shown.

**More ways to play** (all off by default in the app) comes from its own `temporary` list in the feed, so it never
mixes with free-to-keep games or savings:

- **Steam free weekends:** Steam's "temporarily free" flag, plus a way to play on the store page, because the
  flag alone gives false alarms. Watch the checker's log for `weekend: skipped` during a real free weekend.
- **Game Pass** (PC, Essential, Premium, Ultimate): the newest entries in Xbox's public "Recently added" list for each
  plan. A game is listed once with all its `plans`. Its `store` is `gamepass` when PC Game Pass has it and `xbox` when
  not, because app versions before 1.3 only know `gamepass`.
- **Amazon Luna:** games Prime members can claim. Amazon has no public list, so this reads the feed published by the
  open-source [LootScraper](https://github.com/eikowagenknecht/lootscraper) project. If that feed stops, the games we
  have run out on their end dates and nothing else breaks.

Their alerts use separate topics (`temp-us-steam`, `temp-us-gamepass`, `temp-us-ultimate`, `temp-us-luna`…). `sources` in
the feed lists the ones that have run before; a new source's first run alerts nobody.

**False alerts.** `checker/src/verify.js` checks every new free game a second time before publishing it. If it's gone, if
Steam shows no end date, or if more than 5 appear in one store at once, it waits in `feed/held.json` and goes out at the
next check, about 30 minutes later, if it's still free. More than 5 real ones go out as one alert.

**Languages.** The app's texts are in `app/src/lib/i18n/`, one file per language, and the alert texts are in
`checker/src/messages.js`. The app follows the phone unless a language is picked in Settings. To add one, add it in both
places.

**Discord.** Put an invite link in `discordUrl` in `app/app.config.js` and Settings shows a "Join us on Discord" row.

**Add-ons** have their own section under the full games, never take the big card, and come after full games in
the widgets. `liveGames()` in `app/src/lib/live.ts` sets that order.

**Home screen widgets** (Android) are "Ending soon", "Free right now" and "Game count", in `app/src/widgets/`. Android wakes them
about once an hour to read the feed, even when the app is closed, and the app redraws them whenever its games or
your claims change. They follow your store and region settings and leave out games you've claimed.
Changing their names or sizes in `app.config.js` needs a new build.
`app/patches/` fixes the widget library so taps still open the app on Android 17; npm applies it on every install.

**Alerts.** Each phone subscribes to one Firebase topic per store, region and language
(`free-us-steam`, `free-us-epic-fr`…; English has no ending), matching its settings. Add-ons use their own topics
(`addon-us-steam`…), which phones only join when "Free add-ons" is on in Settings; it's off by default. The checker sends one message per
new game and language, so it needs no database and stores nothing about users.
A game that drops out briefly and comes back within a day isn't alerted twice.

**Ending-soon reminders** are scheduled on the phone itself, 3 hours before each unclaimed
offer ends, and cancelled when you mark the game claimed.

**Claimed games and settings** are stored only on the phone.

**"Here today"** is how many phones opened the app in the last 24 hours. A phone adds one timestamp, with no ID, to
`seen` in Firebase Realtime Database at most once a day. The checker totals them into `today` and deletes old ones
(`checker/src/crowd.js`). The app shows "Live" instead when the total is under 25 or over 3 hours old
(`app/src/lib/crowd.ts`). `database.rules.json` is a copy of the rules published in the Firebase console, which only
let phones add a visit and read the total. For your own Firebase project, change the database address in both files.

## Development

```powershell
cd app
npx tsc --noEmit         # typecheck
npx expo lint            # lint
node tools/make-icons.mjs  # redraw the app icons from the logo
```

The design canvas with every screen: https://claude.ai/artifact/3xkU9a96uV33SRprXixQ97
