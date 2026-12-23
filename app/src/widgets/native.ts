import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerWidgetTaskHandler, requestPinWidget, requestWidgetUpdate } from 'react-native-android-widget';

import { cachedFeed, loadFeed } from '@/lib/feed';
import { resolveLanguage, stringsFor, type Strings } from '@/lib/i18n';
import { DEFAULT_SETTINGS, liveGames, STORAGE_KEYS } from '@/lib/live';
import type { ClaimedGame, Feed, Game, Settings } from '@/lib/types';
import { WIDGETS } from './list';
import { renderWidget, type WidgetData } from './widgets';

function toData(live: Game[], isClaimed: (id: string) => boolean): WidgetData {
  const games = live.filter((g) => !isClaimed(g.id));
  return { games, state: games.length ? 'ok' : live.length ? 'all-claimed' : 'none' };
}

// Android wakes this up about once an hour, even when the app is closed.
async function loadWidgetData(preferSaved: boolean): Promise<{ data: WidgetData; t: Strings }> {
  let t = stringsFor(resolveLanguage('auto'));
  try {
    const [s, c] = await AsyncStorage.multiGet([STORAGE_KEYS.settings, STORAGE_KEYS.claimed]);
    const settings: Settings = { ...DEFAULT_SETTINGS, ...(s[1] ? JSON.parse(s[1]) : {}) };
    t = stringsFor(resolveLanguage(settings.language));
    const claimed: Record<string, ClaimedGame> = c[1] ? JSON.parse(c[1]) : {};
    const saved: Feed | null = preferSaved ? await cachedFeed(settings.region) : null;
    const feed = saved ?? (await loadFeed(settings.region)).feed;
    return { data: toData(liveGames(feed, settings, Date.now()), (id) => !!claimed[id]), t };
  } catch {
    return { data: { games: [], state: 'offline' }, t };
  }
}

export function registerWidgets() {
  registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, renderWidget: draw }) => {
    if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return;
    const { data, t } = await loadWidgetData(widgetAction === 'WIDGET_RESIZED');
    draw(renderWidget(widgetInfo.widgetName, data, widgetInfo, t));
  });
}

export async function updateWidgets(live: Game[], isClaimed: (id: string) => boolean, t: Strings) {
  const data = toData(live, isClaimed);
  await Promise.all(WIDGETS.map(({ name }) => requestWidgetUpdate({ widgetName: name, renderWidget: (info) => renderWidget(name, data, info, t) })));
}

export const addWidget = (name: string) => requestPinWidget({ widgetName: name }).catch(() => false);
