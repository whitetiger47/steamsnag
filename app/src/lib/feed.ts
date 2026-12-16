import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

import sample from '@/data/sample-feed.json';
import type { Feed, RegionInfo } from './types';

// Where the checker publishes its feed, e.g.
// https://raw.githubusercontent.com/<you>/<repo>/main/feed  (set in app.json → expo.extra.feedBaseUrl)
export const FEED_BASE_URL: string = (Constants.expoConfig?.extra?.feedBaseUrl as string | undefined)?.replace(/\/$/, '') ?? '';

export const usingSampleFeed = !FEED_BASE_URL;

const DEFAULT_REGIONS: RegionInfo[] = [{ id: 'us', name: 'United States', currency: 'USD' }];
const cacheKey = (region: string) => `feed-cache:${region}`;

export type FeedResult = { feed: Feed; source: 'network' | 'cache' | 'sample' };

export async function loadFeed(region: string): Promise<FeedResult> {
  if (usingSampleFeed) return { feed: sample as Feed, source: 'sample' };
  try {
    const res = await fetch(`${FEED_BASE_URL}/${region}.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const feed = (await res.json()) as Feed;
    await AsyncStorage.setItem(cacheKey(region), JSON.stringify(feed));
    return { feed, source: 'network' };
  } catch (err) {
    const cached = await AsyncStorage.getItem(cacheKey(region));
    if (cached) return { feed: JSON.parse(cached) as Feed, source: 'cache' };
    throw err;
  }
}

export async function loadRegions(): Promise<RegionInfo[]> {
  if (usingSampleFeed) return DEFAULT_REGIONS;
  try {
    const res = await fetch(`${FEED_BASE_URL}/index.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { regions: RegionInfo[] };
    return json.regions?.length ? json.regions : DEFAULT_REGIONS;
  } catch {
    return DEFAULT_REGIONS;
  }
}
