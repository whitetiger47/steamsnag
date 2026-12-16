const UA = 'Mozilla/5.0 (compatible; SteamSnagChecker/1.0)';

export async function get(url, { type = 'json', headers = {}, retries = 2 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.8', ...headers },
        signal: AbortSignal.timeout(20000),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status} for ${url}`);
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} for ${url}`), { fatal: true });
      return type === 'json' ? await res.json() : await res.text();
    } catch (err) {
      lastErr = err;
      if (err.fatal) break;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw lastErr;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function formatMoney(cents, currency, locale = 'en-US') {
  if (!cents) return null;
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}
