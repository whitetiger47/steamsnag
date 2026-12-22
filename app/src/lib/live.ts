import type { Feed, Game, Settings, StoreId } from './types';

// Shared by the app and the home screen widgets, so both always agree.
export const STORAGE_KEYS = { settings: 'settings', claimed: 'claimed', onboarded: 'onboarded' };

export const DEFAULT_SETTINGS: Settings = {
  newGameAlerts: true,
  endingSoonReminders: true,
  addOnAlerts: false,
  stores: { steam: true, epic: true, gog: true },
  temporary: { steam: false, gamepass: false },
  region: 'us',
};

export const isLive = (g: Game, now: number) => !g.endsAt || new Date(g.endsAt).getTime() > now;

export const isWatched = (g: Game, settings: Settings) => settings.stores[g.store as StoreId] !== false;

/** Extras that do nothing without their base game. */
export const isAddOn = (g: Game) => g.kind === 'dlc';

const endTime = (g: Game) => (g.endsAt ? new Date(g.endsAt).getTime() : Number.MAX_SAFE_INTEGER);

/** Full games first, then add-ons, each with the soonest deadline on top. */
export const liveGames = (feed: Feed, settings: Settings, now: number) =>
  feed.live
    .filter((g) => isLive(g, now) && isWatched(g, settings))
    .sort((a, b) => Number(isAddOn(a)) - Number(isAddOn(b)) || endTime(a) - endTime(b));

/** "World of Warships — Starter Pack" is just "Starter Pack" next to its base game's name. */
export function addOnName(g: Game) {
  const base = g.baseGame?.trim();
  if (!base || !g.title.startsWith(base)) return g.title;
  return g.title.slice(base.length).replace(/^[\s:–—-]+/, '') || g.title;
}

export const addOnLine = (g: Game) => (g.baseGame ? `Add-on for ${g.baseGame.trim()}` : 'Add-on, needs the base game');
