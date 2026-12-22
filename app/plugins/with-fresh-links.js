// Makes widget taps open the right game after Android has closed the app in the background.
// Android then restarts the app with the *previous* link, and Expo ignores a new one that arrives while it's
// still starting. So: forget the old link on a restart, and remember the newest one ourselves.
const { withMainActivity } = require('expo/config-plugins');

const FORGET_OLD_LINK = `    val reopened = savedInstanceState != null || (intent.flags and android.content.Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0
    if (reopened) intent = android.content.Intent(intent).setData(null)
    super.onCreate(null)
  }

  override fun onNewIntent(intent: android.content.Intent) {
    setIntent(intent)
    super.onNewIntent(intent)
    intent.data?.let { expo.modules.linking.ExpoLinkingModule.initialURL = it }
  }
`;

module.exports = (config) =>
  withMainActivity(config, (mod) => {
    const src = mod.modResults.contents.replace(/\r\n/g, '\n');
    if (src.includes('val reopened')) return mod;
    const next = src.replace(/ {4}super\.onCreate\(null\)\n {2}}\n/, () => FORGET_OLD_LINK);
    if (next === src || src.includes('override fun onNewIntent')) {
      throw new Error("with-fresh-links: MainActivity.kt changed shape, so the plugin needs updating.");
    }
    mod.modResults.contents = next;
    return mod;
  });
