# Launching on Google Play

Button names in Play Console change now and then, so look for the closest match.

## 1. Developer account

Sign up at https://play.google.com/console. There's a one-time fee and an ID check. A personal account made after November 13, 2023 has
to do the 14-day test in step 5.

## 2. Create the app

**Create app** with the name from `listing.md`, type App, price Free. Fill in the store page from `listing.md` and the forms
from `forms.md`.

## 3. Give Play our signing key

Do this **before the first release goes out**. If Google makes its own key instead, people with the website version have to uninstall it,
and lose their library, before they can install the Play version.

1. In `app/`, run `npx eas-cli@latest credentials --platform android`. Choose the `play` profile, then the option to download
   credentials from Expo to `credentials.json`. This saves the key and its passwords in `app/`. Git ignores both.
2. In Play Console, start a closed testing release, open the app signing choices and pick **use a different key**, then the option to
   upload one from a Java keystore. Play shows a small tool (PEPK) to download and the exact command to run. The passwords are in
   `credentials.json`.
3. Back the key up somewhere private, then delete `credentials.json` and the `credentials` folder. Never send them to anyone or put them
   in the repository.

## 4. Upload the app

1. On GitHub, run **Actions → Build for Google Play** (about half an hour).
2. Open the finished run, download **play** and unzip it to get `SteamSnag.aab`.
3. Add that file to the closed testing release.

Every upload needs a higher `version` in `app/app.config.js`.

## 5. Test with real people

Invite 15–20 people by email. At least 12 must join and stay for 14 days in a row. Ask them to open the app a few times and tell you
what they think, because Google asks about it. Then choose **Apply for production**. The answer usually takes about a week.

## 6. After it's live

- Add a Google Play button to steamsnag.app and change the "isn't on the Play Store yet" step in `site/index.html`.
- Release each new version in both places. **Build app** and **Release app** are for the website, and **Build for Google Play** is for Play.
