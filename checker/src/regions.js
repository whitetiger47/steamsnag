// Regions the checker can build a feed for. Each store takes its own region code.
// Add a region here, then list its id in the REGIONS environment variable.
export const REGIONS = {
  us: { name: 'United States', currency: 'USD', steam: 'us', epic: 'US', gog: 'US', locale: 'en-US' },
  gb: { name: 'United Kingdom', currency: 'GBP', steam: 'gb', epic: 'GB', gog: 'GB', locale: 'en-GB' },
  eu: { name: 'Europe', currency: 'EUR', steam: 'de', epic: 'DE', gog: 'DE', locale: 'en-US' },
  ca: { name: 'Canada', currency: 'CAD', steam: 'ca', epic: 'CA', gog: 'CA', locale: 'en-US' },
  au: { name: 'Australia', currency: 'AUD', steam: 'au', epic: 'AU', gog: 'AU', locale: 'en-US' },
  in: { name: 'India', currency: 'INR', steam: 'in', epic: 'IN', gog: 'IN', locale: 'en-US' },
};

export function selectedRegions() {
  const ids = (process.env.REGIONS || 'us')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const unknown = ids.filter((id) => !REGIONS[id]);
  if (unknown.length) throw new Error(`Unknown region(s): ${unknown.join(', ')}`);
  return ids;
}
