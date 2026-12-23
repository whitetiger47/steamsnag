import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

import sample from '@/data/sample-feed.json';
import { ALL_REGIONS } from './region';
import type { Feed, RegionInfo } from './types';

// Where the checker publishes its feed, e.g.
// https://raw.githubusercontent.com/<you>/<repo>/main/feed  (set in app.json → expo.extra.feedBaseUrl)
export const FEED_BASE_URL: string = (Constants.expoConfig?.extra?.feedBaseUrl as string | undefined)?.replace(/\/$/, '') ?? '';

export const usingSampleFeed = !FEED_BASE_URL;

const cacheKey = (region: string) => `feed-cache:${region}`;

export type FeedResult = { feed: Feed; source: 'network' | 'cache' | 'sample' };

const TIMEOUT_MS = 12000;

// Gives up after a while, so a bad connection falls back to the saved feed instead of loading forever.
export async function getJson<T>(file: string): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${FEED_BASE_URL}/${file}?t=${Date.now()}`, { cache: 'no-store', signal: abort.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** The feed saved on this phone by the last successful load. */
export async function cachedFeed(region: string): Promise<Feed | null> {
  const cached = await AsyncStorage.getItem(cacheKey(region));
  return cached ? (JSON.parse(cached) as Feed) : null;
}

export async function loadFeed(region: string): Promise<FeedResult> {
  if (usingSampleFeed) return { feed: sample as Feed, source: 'sample' };
  try {
    const feed = await getJson<Feed>(`${region}.json`);
    await AsyncStorage.setItem(cacheKey(region), JSON.stringify(feed));
    return { feed, source: 'network' };
  } catch (err) {
    const cached = await cachedFeed(region);
    if (cached) return { feed: cached, source: 'cache' };
    throw err;
  }
}

export async function loadRegions(): Promise<RegionInfo[]> {
  if (usingSampleFeed) return ALL_REGIONS;
  try {
    const json = await getJson<{ regions: RegionInfo[] }>('index.json');
    return json.regions?.length ? json.regions : ALL_REGIONS;
  } catch {
    return ALL_REGIONS;
  }
}
