import { getLocales } from 'expo-localization';

import type { RegionInfo } from './types';

// Every region the checker can publish. The live list comes from feed/index.json;
// this one is the fallback when the phone is offline or the feed isn't set up.
export const ALL_REGIONS: RegionInfo[] = [
  { id: 'us', name: 'United States', currency: 'USD' },
  { id: 'gb', name: 'United Kingdom', currency: 'GBP' },
  { id: 'eu', name: 'Europe', currency: 'EUR' },
  { id: 'ca', name: 'Canada', currency: 'CAD' },
  { id: 'au', name: 'Australia', currency: 'AUD' },
  { id: 'in', name: 'India', currency: 'INR' },
];

// Euro countries the "Europe" feed (priced in EUR) fits.
const EURO = new Set([
  'AT', 'BE', 'HR', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES',
]);

const DIRECT: Record<string, string> = { US: 'us', GB: 'gb', CA: 'ca', AU: 'au', IN: 'in' };

/** Best guess at the user's region from the phone's country setting. */
export function guessRegion(available: RegionInfo[] = ALL_REGIONS): string {
  let country = '';
  try {
    country = (getLocales()[0]?.regionCode ?? '').toUpperCase();
  } catch {
    // No locale info: fall through to the default.
  }
  const id = DIRECT[country] ?? (EURO.has(country) ? 'eu' : 'us');
  return available.some((r) => r.id === id) ? id : (available[0]?.id ?? 'us');
}
