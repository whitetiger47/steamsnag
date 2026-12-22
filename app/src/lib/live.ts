import type { Feed, Game, Settings, StoreId } from './types';

// Shared by the app and the home screen widgets, so both always agree.
export const STORAGE_KEYS = { settings: 'settings', claimed: 'claimed', onboarded: 'onboarded' };

export const DEFAULT_SETTINGS: Settings = {
  newGameAlerts: true,
  endingSoonReminders: true,
  stores: { steam: true, epic: true, gog: true },
  temporary: { steam: false, gamepass: false },
  region: 'us',
};

export const isLive = (g: Game, now: number) => !g.endsAt || new Date(g.endsAt).getTime() > now;

export const isWatched = (g: Game, settings: Settings) => settings.stores[g.store as StoreId] !== false;

export const liveGames = (feed: Feed, settings: Settings, now: number) => feed.live.filter((g) => isLive(g, now) && isWatched(g, settings));
