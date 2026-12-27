import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';

import { getJson, usingSampleFeed } from './feed';

// "A new version is out": the Release app workflow writes feed/app.json after it publishes a version.
// Only for copies installed from steamsnag.app. Google Play updates its own and forbids doing it any other way.
const FROM_PLAY = Constants.expoConfig?.extra?.playStore === true;
const RELEASES = 'https://github.com/whitetiger47/steamsnag/releases/download';
const HIDDEN_KEY = 'update-hidden';

export const APP_VERSION: string = Constants.expoConfig?.version ?? '0.0.0';

/** `hidden` means the user closed the message for this version; Settings still offers it. */
export type AppUpdate = { version: string; notes: string; hidden: boolean };

/** True when `a` is a later version than `b`, so 1.10.0 beats 1.9.0. */
export function isNewer(a: string, b: string) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

export async function loadUpdate(): Promise<AppUpdate | null> {
  if (FROM_PLAY || Platform.OS === 'ios' || usingSampleFeed) return null;
  const { version, notes } = await getJson<{ version?: string; notes?: string }>('app.json');
  // The version goes into the download link, so accept nothing but numbers.
  if (!version || !/^\d+\.\d+\.\d+$/.test(version) || !isNewer(version, APP_VERSION)) return null;
  return { version, notes: notes ?? '', hidden: (await AsyncStorage.getItem(HIDDEN_KEY)) === version };
}

export const saveHidden = (version: string) => AsyncStorage.setItem(HIDDEN_KEY, version);

/** Downloads the APK in the browser; Android then offers to install it over this version. */
export const downloadUpdate = (version: string) => Linking.openURL(`${RELEASES}/v${version}/SteamSnag.apk`);
