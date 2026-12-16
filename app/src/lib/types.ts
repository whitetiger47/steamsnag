export type StoreId = 'steam' | 'epic' | 'gog';

export type Game = {
  id: string;
  store: StoreId;
  title: string;
  kind: 'game' | 'dlc' | 'other';
  baseGame: string | null;
  description: string | null;
  image: string | null;
  url: string;
  originalPrice: string | null;
  originalCents: number;
  currency: string;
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
};

export type RegionInfo = { id: string; name: string; currency: string };

export type Settings = {
  newGameAlerts: boolean;
  endingSoonReminders: boolean;
  stores: Record<StoreId, boolean>;
  region: string;
};

export type ClaimedGame = Game & { claimedAt: string };
