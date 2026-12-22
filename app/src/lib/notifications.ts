import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Game, Settings, StoreId, TemporaryId } from './types';
import { STORE_NAMES } from './theme';

export const CHANNEL_FREE = 'free-games';
export const CHANNEL_REMINDERS = 'ending-soon';
const REMINDER_LEAD_MS = 3 * 3600 * 1000;
const STORES: StoreId[] = ['steam', 'epic', 'gog'];
const TEMPORARY: TemporaryId[] = ['steam', 'gamepass'];

// Remote push (topics) needs a development or release build; Expo Go and web can't receive it.
export const canUsePush =
  Platform.OS === 'android' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
const canNotify = Platform.OS !== 'web';

export const topicFor = (region: string, store: StoreId) => `free-${region}-${store}`;
export const addOnTopicFor = (region: string, store: StoreId) => `addon-${region}-${store}`;
export const temporaryTopicFor = (region: string, id: TemporaryId) => `temp-${region}-${id}`;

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

export async function setupChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_FREE, {
    name: 'New free games',
    // eslint-disable-next-line import/namespace -- re-exported enum the lint resolver cannot follow
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: '#C8F560',
  });
  await Notifications.setNotificationChannelAsync(CHANNEL_REMINDERS, {
    name: 'Ending soon reminders',
    // eslint-disable-next-line import/namespace -- re-exported enum the lint resolver cannot follow
    importance: Notifications.AndroidImportance.DEFAULT,
    lightColor: '#C8F560',
  });
}

// Channels must exist before asking on Android 13+, or the prompt never appears.
export async function requestPermission(): Promise<boolean> {
  if (!canNotify) return false;
  await setupChannels();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

let subscribed = new Set<string>();

// Keeps the phone subscribed to exactly the topics the settings ask for.
export async function syncTopics(settings: Settings) {
  if (!canUsePush) return;
  const stores = STORES.filter((s) => settings.stores[s]);
  const want = new Set([
    ...(settings.newGameAlerts
      ? [
          ...stores.map((s) => topicFor(settings.region, s)),
          ...TEMPORARY.filter((s) => settings.temporary[s]).map((s) => temporaryTopicFor(settings.region, s)),
        ]
      : []),
    ...(settings.addOnAlerts ? stores.map((s) => addOnTopicFor(settings.region, s)) : []),
  ]);
  const all = new Set<string>();
  // Clear topics of every region we know about, so changing region leaves no stale subscriptions.
  for (const region of new Set([settings.region, ...[...subscribed].map((t) => t.split('-')[1])])) {
    for (const s of STORES) all.add(topicFor(region, s)).add(addOnTopicFor(region, s));
    for (const s of TEMPORARY) all.add(temporaryTopicFor(region, s));
  }
  for (const topic of all) {
    try {
      if (want.has(topic)) await Notifications.subscribeToTopicAsync(topic);
      else if (subscribed.has(topic)) await Notifications.unsubscribeFromTopicAsync(topic);
    } catch (err) {
      console.warn(`Topic ${topic}: ${(err as Error).message}`);
    }
  }
  subscribed = want;
}

// One local reminder per unclaimed game, 3 hours before its offer ends.
export async function scheduleReminders(games: Game[], enabled: boolean) {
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
        title: `Last call: ${g.title}`,
        body: `Free on ${STORE_NAMES[g.store]} for 3 more hours. You haven't claimed it yet.`,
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
