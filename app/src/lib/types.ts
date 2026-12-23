import type { Language } from './i18n';

export type StoreId = 'steam' | 'epic' | 'gog';

/** The opt-in sources: games to play for now, or with a membership. "gamepass" is PC Game Pass. */
export type TemporaryId = 'steam' | 'gamepass' | 'essential' | 'premium' | 'ultimate' | 'luna';

export type PlanId = 'pc' | 'essential' | 'premium' | 'ultimate';

export type Game = {
  id: string;
  /** "xbox" is a Game Pass game that isn't on PC Game Pass. */
  store: StoreId | 'gamepass' | 'xbox' | 'luna';
  /** Playable for now, or only with a membership. Never claimed, missed or counted as savings. */
  temporary?: boolean;
  title: string;
  kind: 'game' | 'dlc' | 'other';
  baseGame: string | null;
  description: string | null;
  image: string | null;
  /** The Game Pass plans that include it, and what it can be played on. */
  plans?: PlanId[];
  devices?: ('pc' | 'console')[];
  /** Where a Luna game ends up once claimed, e.g. "GOG". */
  claimedOn?: string | null;
  /** Tall cover, when the store has one. */
  poster?: string | null;
  url: string;
  originalPrice: string | null;
  originalCents: number;
  currency: string;
  /** Set when the price comes from another store, because this one hides it. */
  priceFrom?: StoreId;
  endsAt: string | null;
  firstSeen: string;
  endedAt?: string;
};

export type Feed = {
  region: string;
  regionName: string;
  currency: string;
  updatedAt: string;
  live: Game[];
  recent: Game[];
  /** Missing in feeds saved before this existed. */
  temporary?: Game[];
};

export type RegionInfo = { id: string; name: string; currency: string };

export type Settings = {
  newGameAlerts: boolean;
  endingSoonReminders: boolean;
  /** Alerts and reminders for add-ons too. */
  addOnAlerts: boolean;
  stores: Record<StoreId, boolean>;
  /** Sources added later are missing here until the user turns them on. */
  temporary: Partial<Record<TemporaryId, boolean>>;
  language: Language | 'auto';
  region: string;
};

export type ClaimedGame = Game & { claimedAt: string };
