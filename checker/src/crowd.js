// "Here today": adds up how many phones opened the app in the last 24 hours, for the app to show.
// Phones only add timestamps to `seen`; the rules in database.rules.json keep them from reading it.
export const DB_URL = 'https://steamsnag-565de-default-rtdb.firebaseio.com';
const DAY = 24 * 3600 * 1000;

/** Splits `seen` into how many still count and which entries to delete. */
export function tally(seen, now) {
  const expired = Object.entries(seen ?? {}).filter(([, at]) => !(at > now - DAY)).map(([id]) => id);
  return { count: Object.keys(seen ?? {}).length - expired.length, expired };
}

export async function updateHereToday({ dryRun }) {
  if (dryRun || !process.env.FIREBASE_SERVICE_ACCOUNT) return console.log('Here today: skipped');
  const { cert } = await import('firebase-admin/app');
  const { access_token: token } = await cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)).getAccessToken();
  const call = async (path, init) => {
    const res = await fetch(`${DB_URL}/${path}`, { ...init, headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };
  const { count, expired } = tally(await call('seen.json'), Date.now());
  await call('today.json', { method: 'PUT', body: JSON.stringify({ count, at: { '.sv': 'timestamp' } }) });
  if (expired.length) await call('seen.json', { method: 'PATCH', body: JSON.stringify(Object.fromEntries(expired.map((id) => [id, null]))) });
  console.log(`Here today: ${count}`);
}
