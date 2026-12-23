import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Language, Strings } from './i18n';
import type { Game, Settings, StoreId, TemporaryId } from './types';
import { STORE_NAMES } from './theme';

export const CHANNEL_FREE = 'free-games';
export const CHANNEL_REMINDERS = 'ending-soon';
const REMINDER_LEAD_MS = 3 * 3600 * 1000;
const STORES: StoreId[] = ['steam', 'epic', 'gog'];
const TEMPORARY: TemporaryId[] = ['steam', 'gamepass', 'essential', 'premium', 'ultimate', 'luna'];
const TOPICS_KEY = 'topics';

// Remote push (topics) needs a development or release build; Expo Go and web can't receive it.
export const canUsePush =
  Platform.OS === 'android' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
const canNotify = Platform.OS !== 'web';

// Must match checker/src/notify.js. English topics have no ending, as in the first versions of the app.
const inLanguage = (topic: string, lang: Language) => (lang === 'en' ? topic : `${topic}-${lang}`);
export const topicFor = (region: string, store: StoreId, lang: Language) => inLanguage(`free-${region}-${store}`, lang);
export const addOnTopicFor = (region: string, store: StoreId, lang: Language) => inLanguage(`addon-${region}-${store}`, lang);
export const temporaryTopicFor = (region: string, id: TemporaryId, lang: Language) => inLanguage(`temp-${region}-${id}`, lang);

if (canNotify) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function setupChannels(t: Strings) {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_FREE, {
    name: t.newGames,
    // eslint-disable-next-line import/namespace -- re-exported enum the lint resolver cannot follow
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: '#C8F560',
  });
  await Notifications.setNotificationChannelAsync(CHANNEL_REMINDERS, {
    name: t.remindersChannel,
    // eslint-disable-next-line import/namespace -- re-exported enum the lint resolver cannot follow
    importance: Notifications.AndroidImportance.DEFAULT,
    lightColor: '#C8F560',
  });
}

// Channels must exist before asking on Android 13+, or the prompt never appears.
export async function requestPermission(t: Strings): Promise<boolean> {
  if (!canNotify) return false;
  await setupChannels(t);
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

let syncing = Promise.resolve();

/** Keeps the phone subscribed to exactly the topics the settings ask for. Runs one at a time, so quick changes can't overlap. */
export function syncTopics(settings: Settings, lang: Language) {
  if (canUsePush) syncing = syncing.then(() => sync(settings, lang)).catch((err) => console.warn('Topics:', err.message));
  return syncing;
}

async function sync(settings: Settings, lang: Language) {
  const { region } = settings;
  const stores = STORES.filter((s) => settings.stores[s]);
  const want = new Set([
    ...(settings.newGameAlerts
      ? [...stores.map((s) => topicFor(region, s, lang)), ...TEMPORARY.filter((s) => settings.temporary[s]).map((s) => temporaryTopicFor(region, s, lang))]
      : []),
    ...(settings.addOnAlerts ? stores.map((s) => addOnTopicFor(region, s, lang)) : []),
  ]);
  // What this phone joined, remembered so that a new region or language leaves no old alerts behind.
  const saved = await AsyncStorage.getItem(TOPICS_KEY);
  // Versions before 1.3 didn't save it, and only had these.
  const joined = new Set<string>(
    saved
      ? JSON.parse(saved)
      : [...STORES.flatMap((s) => [topicFor(region, s, 'en'), addOnTopicFor(region, s, 'en')]), ...(['steam', 'gamepass'] as const).map((s) => temporaryTopicFor(region, s, 'en'))]
  );
  for (const topic of [...joined].filter((x) => !want.has(x))) {
    try {
      await Notifications.unsubscribeFromTopicAsync(topic);
      joined.delete(topic);
    } catch (err) {
      console.warn(`Topic ${topic}: ${(err as Error).message}`); // stays in the list, so the next start tries again
    }
  }
  for (const topic of want) {
    try {
      await Notifications.subscribeToTopicAsync(topic);
      joined.add(topic);
    } catch (err) {
      console.warn(`Topic ${topic}: ${(err as Error).message}`);
    }
  }
  await AsyncStorage.setItem(TOPICS_KEY, JSON.stringify([...joined]));
}

// One local reminder per unclaimed game, 3 hours before its offer ends.
export async function scheduleReminders(games: Game[], enabled: boolean, t: Strings) {
  if (!canNotify) return;
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    existing
      .filter((n) => n.identifier.startsWith('remind:'))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
  );
  if (!enabled) return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;

  const now = Date.now();
  for (const g of games) {
    if (!g.endsAt) continue;
    const at = new Date(g.endsAt).getTime() - REMINDER_LEAD_MS;
    if (at <= now + 60000) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `remind:${g.id}`,
      content: {
        title: t.lastCall(g.title),
        body: t.lastCallBody(STORE_NAMES[g.store]),
        data: { gameId: g.id, url: g.url },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: CHANNEL_REMINDERS },
    });
  }
}

// The game a tapped notification points at, from a local reminder or a pushed alert.
export function gameIdFromResponse(response: Notifications.NotificationResponse | null | undefined): string | null {
  if (!response) return null;
  const content = response.notification.request.content.data as Record<string, unknown> | undefined;
  const trigger = response.notification.request.trigger as { remoteMessage?: { data?: Record<string, string> } } | null;
  const id = content?.gameId ?? trigger?.remoteMessage?.data?.gameId;
  return typeof id === 'string' ? id : null;
}
