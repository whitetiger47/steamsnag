# Answers for Google Play's forms

These are under **Play Console → Policy and programs → App content**. They describe SteamSnag 1.3.1. Check them again if the app
starts collecting anything new, and keep them in step with https://steamsnag.app/privacy.

## Quick ones

| Question | Answer |
|---|---|
| Privacy policy | https://steamsnag.app/privacy |
| Ads | No, the app has no ads |
| App access | Everything works without a login or special access |
| Advertising ID | No |
| Government app, financial features, health | No, none |
| News app | No |
| Target age | 16–17 and 18 and over. Some games it lists are rated for adults. |
| Appeals to children | No |

## Content rating

Pick the general category for apps that aren't games or social apps. The app has no violence, sex, drugs or gambling of its own, no chat
and no purchases, and it doesn't share location. If a question asks about content the app shows, mention that it lists other companies'
games with their cover art, and some of those are rated for adults.

## Data safety

| Question | Answer |
|---|---|
| Does the app collect or share user data? | Yes |
| Is it all encrypted in transit? | Yes |
| Can people create an account? | No |
| Can people ask for their data to be deleted? | No. The developer has no way to tell which data belongs to whom. |

**Data types to tick**

| Type | Collected | Shared | Temporary only | Required | Purpose |
|---|---|---|---|---|---|
| Device or other IDs | Yes | No | No | Required | App functionality |
| App activity → App interactions | Yes | No | No | Required | Analytics |

Why:
- **Device or other IDs:** Firebase, which delivers alerts, gives each installation an ID. Firebase works for us as a service
  provider, which Google doesn't count as sharing.
- **App interactions:** this is the "here today" count, one timestamp with no ID, deleted after about a day. Google says fully
  anonymous data doesn't have to be listed, so this is a cautious choice.

Leave everything else unticked. The library, savings and settings never leave the phone.

Sources: [Google's data safety guide](https://support.google.com/googleplay/android-developer/answer/10787469),
[Firebase's list of what it collects](https://firebase.google.com/docs/android/play-data-disclosure).
