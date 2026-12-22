import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// "1,240 here today": how many phones opened the app in the last 24 hours.
// A phone adds one timestamp at most once a day, with no ID or other details. The checker adds them up
// every half hour, because the database rules let phones read only the total.
const DB = 'https://steamsnag-565de-default-rtdb.firebaseio.com';
const LAST_KEY = 'counted-at';
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const STALE_MS = 3 * HOUR;
/** Below this the app says "Live" instead, so it never looks deserted. */
const MIN_SHOWN = 25;

async function request(path: string, init?: RequestInit) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 10000);
  try {
    const res = await fetch(`${DB}/${path}`, { ...init, signal: abort.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

let counting = false;

/** Counts this phone, unless it was counted in the last 24 hours. */
export async function countMe() {
  if (__DEV__ || Platform.OS === 'web' || counting) return;
  counting = true;
  try {
    const last = Number(await AsyncStorage.getItem(LAST_KEY));
    const age = Date.now() - last;
    // A negative age means the phone's clock was moved back.
    if (last && age >= 0 && age < DAY) return;
    await request('seen.json', { method: 'POST', body: '{".sv":"timestamp"}' });
    await AsyncStorage.setItem(LAST_KEY, String(Date.now()));
  } catch {
    // Not worth bothering anyone about; the next open tries again.
  } finally {
    counting = false;
  }
}

/** The total to show, or null when it's too small, out of date or unavailable. */
export async function loadHereToday(): Promise<number | null> {
  try {
    const today = (await request('today.json')) as { count?: number; at?: number } | null;
    if (!today?.count || !today.at || Date.now() - today.at > STALE_MS) return null;
    return today.count >= MIN_SHOWN ? today.count : null;
  } catch {
    return null;
  }
}
