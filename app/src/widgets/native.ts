import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerWidgetTaskHandler, requestPinWidget, requestWidgetUpdate } from 'react-native-android-widget';

import { cachedFeed, loadFeed } from '@/lib/feed';
import { DEFAULT_SETTINGS, liveGames, STORAGE_KEYS } from '@/lib/live';
import type { ClaimedGame, Feed, Game, Settings } from '@/lib/types';
import { WIDGETS } from './list';
import { renderWidget, type WidgetData } from './widgets';

function toData(live: Game[], isClaimed: (id: string) => boolean): WidgetData {
  const games = live.filter((g) => !isClaimed(g.id));
  return { games, state: games.length ? 'ok' : live.length ? 'all-claimed' : 'none' };
}

// Android wakes this up about once an hour, even when the app is closed.
async function loadWidgetData(preferSaved: boolean): Promise<WidgetData> {
  try {
    const [s, c] = await AsyncStorage.multiGet([STORAGE_KEYS.settings, STORAGE_KEYS.claimed]);
    const settings: Settings = { ...DEFAULT_SETTINGS, ...(s[1] ? JSON.parse(s[1]) : {}) };
    const claimed: Record<string, ClaimedGame> = c[1] ? JSON.parse(c[1]) : {};
    const saved: Feed | null = preferSaved ? await cachedFeed(settings.region) : null;
    const feed = saved ?? (await loadFeed(settings.region)).feed;
    return toData(liveGames(feed, settings, Date.now()), (id) => !!claimed[id]);
  } catch {
    return { games: [], state: 'offline' };
  }
}

export function registerWidgets() {
  registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, renderWidget: draw }) => {
    if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return;
    const data = await loadWidgetData(widgetAction === 'WIDGET_RESIZED');
    draw(renderWidget(widgetInfo.widgetName, data, widgetInfo));
  });
}

export async function updateWidgets(live: Game[], isClaimed: (id: string) => boolean) {
  const data = toData(live, isClaimed);
  await Promise.all(WIDGETS.map(({ name }) => requestWidgetUpdate({ widgetName: name, renderWidget: (info) => renderWidget(name, data, info) })));
}

export const addWidget = (name: string) => requestPinWidget({ widgetName: name }).catch(() => false);
