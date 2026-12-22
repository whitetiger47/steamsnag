export type StoreId = 'steam' | 'epic' | 'gog';

/** Where play-for-now games come from. */
export type TemporaryId = 'steam' | 'gamepass';

export type Game = {
  id: string;
  store: StoreId | TemporaryId;
  /** Playable for now, not yours to keep. Never claimed, missed or counted as savings. */
  temporary?: boolean;
  title: string;
  kind: 'game' | 'dlc' | 'other';
  baseGame: string | null;
  description: string | null;
  image: string | null;
  /** Tall 2:3 cover, only on temporary games. */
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
  temporary: Record<TemporaryId, boolean>;
  region: string;
};

export type ClaimedGame = Game & { claimedAt: string };
