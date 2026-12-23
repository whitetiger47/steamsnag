import type { Strings } from './i18n';
import type { Feed, Game, Settings, StoreId, TemporaryId } from './types';

// Shared by the app and the home screen widgets, so both always agree.
export const STORAGE_KEYS = { settings: 'settings', claimed: 'claimed', onboarded: 'onboarded' };

export const DEFAULT_SETTINGS: Settings = {
  newGameAlerts: true,
  endingSoonReminders: true,
  addOnAlerts: false,
  stores: { steam: true, epic: true, gog: true },
  temporary: {},
  language: 'auto',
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

export const addOnLine = (g: Game, t: Strings) => (g.baseGame ? t.addOnFor(g.baseGame.trim()) : t.addOnNeedsBase);

export const PLAN_NAMES = { pc: 'PC Game Pass', essential: 'Essential', premium: 'Premium', ultimate: 'Ultimate' };

/** True when the user turned on a source, or a Game Pass plan, that has this game. */
export function isWanted(g: Game, settings: Settings) {
  const sources = g.plans ? g.plans.map((p) => (p === 'pc' ? 'gamepass' : p)) : [g.store as TemporaryId];
  return sources.some((s) => settings.temporary[s]);
}

/** The opt-in sources, as Settings and onboarding describe them. */
export const temporarySources = (t: Strings): { id: TemporaryId; title: string; sub: string }[] => [
  { id: 'steam', title: t.weekends, sub: t.weekendsSub },
  { id: 'gamepass', title: 'PC Game Pass', sub: t.needsMembership },
  { id: 'essential', title: 'Xbox Game Pass Essential', sub: t.needsMembership },
  { id: 'premium', title: 'Xbox Game Pass Premium', sub: t.needsMembership },
  { id: 'ultimate', title: 'Xbox Game Pass Ultimate', sub: t.needsMembership },
  { id: 'luna', title: 'Amazon Luna', sub: t.lunaSub },
];
