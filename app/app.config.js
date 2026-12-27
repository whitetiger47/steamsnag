// SteamSnag app config. Kept as JS so the Firebase file is only required once you add it.
const fs = require('fs');

// google-services.json is Firebase's client config (not a secret). EAS can also supply it as a file env var.
const googleServicesFile =
  process.env.GOOGLE_SERVICES_JSON ?? (fs.existsSync('./google-services.json') ? './google-services.json' : undefined);

const version = '1.3.1';
// The number Android and Google Play compare to decide what's newer: 1.3.1 is 10301. Play needs a higher one for every upload.
const [major, minor, patch] = version.split('.').map(Number);

module.exports = {
  expo: {
    name: 'SteamSnag',
    slug: 'steamsnag',
    version,
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'steamsnag',
    userInterfaceStyle: 'dark',
    backgroundColor: '#0A0B0E',
    ios: {
      bundleIdentifier: 'com.steamsnag.app',
      icon: './assets/images/icon.png',
    },
    android: {
      package: 'com.steamsnag.app',
      versionCode: major * 10000 + minor * 100 + patch,
      // Expo adds "draw over other apps" for its developer menu. SteamSnag never uses it.
      blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
      adaptiveIcon: {
        backgroundColor: '#0A0B0E',
        foregroundImage: './assets/images/android-icon-foreground.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      ...(googleServicesFile ? { googleServicesFile } : {}),
      predictiveBackGestureEnabled: false,
    },
    web: {
      output: 'single',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      './plugins/with-fresh-links',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#0A0B0E',
          image: './assets/images/splash-icon.png',
          imageWidth: 96,
        },
      ],
      [
        'expo-notifications',
        {
          icon: './assets/images/notification-icon.png',
          color: '#C8F560',
          defaultChannel: 'free-games',
        },
      ],
      [
        'react-native-android-widget',
        {
          fonts: [
            './node_modules/@expo-google-fonts/sora/600SemiBold/Sora_600SemiBold.ttf',
            './node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf',
            './node_modules/@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf',
            './node_modules/@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf',
          ],
          // The names must match WIDGETS in src/widgets/list.ts.
          widgets: [
            {
              name: 'EndingSoon',
              label: 'Ending soon',
              description: 'The free game that runs out first',
              previewImage: './assets/widgets/ending-soon.png',
              minWidth: '150dp',
              minHeight: '80dp',
              targetCellWidth: 3,
              targetCellHeight: 2,
              resizeMode: 'horizontal|vertical',
              updatePeriodMillis: 60 * 60 * 1000,
            },
            {
              name: 'FreeNow',
              label: 'Free right now',
              description: "Covers of the free games you haven't claimed",
              previewImage: './assets/widgets/free-now.png',
              minWidth: '180dp',
              minHeight: '110dp',
              targetCellWidth: 4,
              targetCellHeight: 2,
              resizeMode: 'horizontal|vertical',
              updatePeriodMillis: 60 * 60 * 1000,
            },
            {
              name: 'GameCount',
              label: 'Game count',
              description: 'How many free games are waiting for you',
              previewImage: './assets/widgets/game-count.png',
              minWidth: '110dp',
              minHeight: '50dp',
              targetCellWidth: 2,
              targetCellHeight: 1,
              resizeMode: 'horizontal|vertical',
              updatePeriodMillis: 60 * 60 * 1000,
            },
          ],
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      // Where the checker publishes its feed. Example:
      // https://raw.githubusercontent.com/YOUR_GITHUB_NAME/YOUR_REPO/main/feed
      // Leave empty to use the bundled sample games.
      feedBaseUrl: process.env.EXPO_PUBLIC_FEED_BASE_URL ?? '',
      // Where "Get SteamSnag" links in shared cards point. Change this once the app is on the Play Store.
      shareUrl: 'https://steamsnag.app/',
      // On in the Google Play build (the "play" profile in eas.json). Play updates its own apps and doesn't allow our Update button.
      playStore: process.env.PLAY_STORE === '1',
      privacyUrl: 'https://steamsnag.app/privacy',
      // An invite like https://discord.gg/abc. Settings shows a Discord row once this is filled in.
      discordUrl: '',
      eas: { projectId: 'a06e4f86-4722-4e4b-9486-7ab4a380598e' },
    },
    owner: 'smitthakkar123',
  },
};
