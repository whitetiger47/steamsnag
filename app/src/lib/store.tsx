import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { countMe, loadHereToday } from './crowd';
import { loadFeed, loadRegions, type FeedResult } from './feed';
import { resolveLanguage, stringsFor, type Strings } from './i18n';
import { DEFAULT_SETTINGS, isAddOn, isLive, isWanted, isWatched, liveGames, STORAGE_KEYS } from './live';
import { scheduleReminders, setupChannels, syncTopics } from './notifications';
import { loadUpdate, saveHidden, type AppUpdate } from './update';
import { updateWidgets } from '@/widgets';
import type { ClaimedGame, Feed, Game, RegionInfo, Settings, StoreId, TemporaryId } from './types';

/** `unpriced` games are counted, but have no price in the current currency to add up. */
export type Savings = { games: ClaimedGame[]; cents: number; unpriced: number };

function addUp(games: ClaimedGame[], currency: string): Savings {
  const priced = games.filter((g) => g.currency === currency && g.originalCents > 0);
  return { games, cents: priced.reduce((sum, g) => sum + g.originalCents, 0), unpriced: games.length - priced.length };
}

// Fills in prices for games claimed before the feed knew what they cost.
function withFeedPrices(map: Record<string, ClaimedGame>, feed: Feed) {
  let next = map;
  for (const g of [...feed.live, ...feed.recent]) {
    const mine = map[g.id];
    if (!mine || mine.originalCents || !g.originalCents) continue;
    if (next === map) next = { ...map };
    next[g.id] = { ...mine, originalCents: g.originalCents, originalPrice: g.originalPrice, currency: g.currency, priceFrom: g.priceFrom };
  }
  return next;
}

type FeedStatus = 'loading' | 'ready' | 'error';

type AppValue = {
  ready: boolean;
  onboarded: boolean;
  finishOnboarding: () => void;
  /** Every text in the app, in the user's language. */
  t: Strings;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  toggleStore: (store: StoreId) => void;
  toggleTemporary: (id: TemporaryId) => void;
  regions: RegionInfo[];
  feed: Feed | null;
  feedSource: FeedResult['source'] | null;
  feedStatus: FeedStatus;
  refresh: () => Promise<void>;
  /** Everything free to keep: full games first, then add-ons. */
  live: Game[];
  /** Full games not claimed yet, for the number on the Free tab. */
  waiting: number;
  /** Games to play for now or with a membership, from the sources the user opted in to. */
  temporary: Game[];
  missed: Game[];
  claimed: ClaimedGame[];
  isClaimed: (id: string) => boolean;
  setClaimed: (game: Game, claimed: boolean) => void;
  findGame: (id: string) => Game | undefined;
  /** Phones that opened the app in the last 24 hours, or null when it isn't worth showing. */
  hereToday: number | null;
  /** A newer version than this one, if there is one. */
  update: AppUpdate | null;
  hideUpdate: () => void;
  stats: { year: Savings; allTime: Savings; currency: string; missedCount: number };
};

const Ctx = createContext<AppValue | null>(null);

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be inside AppProvider');
  return v;
}

/** The app's texts: const t = useT(); then t.snagIt or t.gamesToKeep(3). */
export const useT = () => useApp().t;

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [claimedMap, setClaimedMap] = useState<Record<string, ClaimedGame>>({});
  const [regions, setRegions] = useState<RegionInfo[]>([]);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [feedSource, setFeedSource] = useState<FeedResult['source'] | null>(null);
  const [feedStatus, setFeedStatus] = useState<FeedStatus>('loading');
  const [hereToday, setHereToday] = useState<number | null>(null);
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const language = resolveLanguage(settings.language);
  const t = stringsFor(language);

  // Load what this phone saved last time.
  useEffect(() => {
    (async () => {
      const [s, c, o] = await AsyncStorage.multiGet([STORAGE_KEYS.settings, STORAGE_KEYS.claimed, STORAGE_KEYS.onboarded]);
      if (s[1]) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(s[1]) });
      if (c[1]) setClaimedMap(JSON.parse(c[1]));
      setOnboarded(o[1] === '1');
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [ready, settings]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEYS.claimed, JSON.stringify(claimedMap));
  }, [ready, claimedMap]);

  // Fetches the feed and region list; the caller applies the result.
  const fetchAll = useCallback(async () => {
    try {
      const [result, regionList] = await Promise.all([loadFeed(settings.region), loadRegions()]);
      return { result, regionList };
    } catch {
      return null;
    }
  }, [settings.region]);

  const apply = useCallback((data: Awaited<ReturnType<typeof fetchAll>>) => {
    if (data) {
      setFeed(data.result.feed);
      setClaimedMap((m) => withFeedPrices(m, data.result.feed));
      setFeedSource(data.result.source);
      setRegions(data.regionList);
      setFeedStatus('ready');
    } else {
      setFeedStatus((s) => (s === 'ready' ? s : 'error'));
    }
    setNow(Date.now());
  }, []);

  const refresh = useCallback(async () => apply(await fetchAll()), [apply, fetchAll]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    fetchAll().then((data) => {
      if (!cancelled) apply(data);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, fetchAll, apply]);

  // Refresh when the app comes back to the foreground, and re-sort expired games every minute.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  // Count this visit, get today's total and look for a new version, now and whenever the app comes back.
  useEffect(() => {
    if (!ready || !onboarded) return;
    let cancelled = false;
    const visit = () => {
      countMe();
      loadHereToday().then((n) => !cancelled && setHereToday(n));
      // When the check fails, keep what we knew.
      loadUpdate().then((u) => !cancelled && setUpdate(u), () => {});
    };
    visit();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && visit());
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [ready, onboarded]);

  const { live, missed } = useMemo(() => {
    if (!feed) return { live: [], missed: [] };
    const expired = feed.live.filter((g) => !isLive(g, now)).map((g) => ({ ...g, endedAt: g.endsAt! }));
    const missedGames = [...expired, ...feed.recent]
      .filter((g) => isWatched(g, settings))
      .filter((g) => !claimedMap[g.id])
      .sort((a, b) => new Date(b.endedAt!).getTime() - new Date(a.endedAt!).getTime());
    return { live: liveGames(feed, settings, now), missed: missedGames };
  }, [feed, now, settings, claimedMap]);

  const temporary = useMemo(
    () => (feed?.temporary ?? []).filter((g) => isLive(g, now) && isWanted(g, settings)),
    [feed, now, settings]
  );

  const claimed = useMemo(
    () => Object.values(claimedMap).sort((a, b) => new Date(b.claimedAt).getTime() - new Date(a.claimedAt).getTime()),
    [claimedMap]
  );

  const stats = useMemo(() => {
    const year = new Date().getFullYear();
    const thisYear = claimed.filter((g) => new Date(g.claimedAt).getFullYear() === year);
    const currency = feed?.currency ?? 'USD';
    return {
      year: addUp(thisYear, currency),
      allTime: addUp(claimed, currency),
      currency,
      missedCount: missed.length,
    };
  }, [claimed, feed, missed.length]);

  const setClaimed = useCallback((game: Game, value: boolean) => {
    setClaimedMap((m) => {
      const next = { ...m };
      if (value) next[game.id] = { ...game, claimedAt: new Date().toISOString() };
      else delete next[game.id];
      return next;
    });
  }, []);

  const hideUpdate = useCallback(() => {
    if (!update) return;
    setUpdate({ ...update, hidden: true });
    saveHidden(update.version);
  }, [update]);
  const updateSettings = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const toggleStore = useCallback(
    (store: StoreId) => setSettings((s) => ({ ...s, stores: { ...s.stores, [store]: !s.stores[store] } })),
    []
  );
  const toggleTemporary = useCallback(
    (id: TemporaryId) => setSettings((s) => ({ ...s, temporary: { ...s.temporary, [id]: !s.temporary[id] } })),
    []
  );
  const finishOnboarding = useCallback(() => {
    setOnboarded(true);
    AsyncStorage.setItem(STORAGE_KEYS.onboarded, '1');
  }, []);

  const findGame = useCallback(
    (id: string) => feed?.live.find((g) => g.id === id) ?? feed?.recent.find((g) => g.id === id) ?? feed?.temporary?.find((g) => g.id === id) ?? claimedMap[id],
    [feed, claimedMap]
  );

  // Push topics follow the settings.
  useEffect(() => {
    if (ready && onboarded) syncTopics(settings, language);
  }, [ready, onboarded, settings, language]);

  // Android shows the channel names in its own settings, so they follow the language too.
  useEffect(() => {
    if (ready && onboarded) setupChannels(t).catch((err) => console.warn('Channels:', err.message));
  }, [ready, onboarded, t]);

  const unclaimedKey = live.filter((g) => !claimedMap[g.id]).map((g) => g.id + g.endsAt).join('|');

  // Reminders cover live games not yet claimed, and add-ons if the user asked for them.
  useEffect(() => {
    if (!ready || !onboarded) return;
    scheduleReminders(
      live.filter((g) => !claimedMap[g.id] && (settings.addOnAlerts || !isAddOn(g))),
      settings.endingSoonReminders,
      t
    ).catch((err) => console.warn('Reminders:', err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, onboarded, unclaimedKey, settings.endingSoonReminders, settings.addOnAlerts, t]);

  // Home screen widgets show the same games.
  const widgetKey = feed ? `${feed.region}|${feed.updatedAt}|${live.length}|${unclaimedKey}|${language}` : null;
  useEffect(() => {
    if (!ready || !widgetKey) return;
    updateWidgets(live, (id) => !!claimedMap[id], t).catch((err) => console.warn('Widgets:', err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, widgetKey]);

  const value: AppValue = {
    ready,
    onboarded,
    finishOnboarding,
    t,
    settings,
    updateSettings,
    toggleStore,
    toggleTemporary,
    regions,
    feed,
    feedSource,
    feedStatus,
    refresh,
    live,
    waiting: live.filter((g) => !isAddOn(g) && !claimedMap[g.id]).length,
    temporary,
    missed,
    claimed,
    isClaimed: (id) => !!claimedMap[id],
    setClaimed,
    findGame,
    hereToday,
    update,
    hideUpdate,
    stats,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
