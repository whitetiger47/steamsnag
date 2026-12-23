import { get, sleep, formatMoney } from '../http.js';

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
// timezoneOffset=0,0 makes Steam print offer end times in UTC.
const COOKIES = 'birthtime=0; mature_content=1; wants_mature_content=1; lastagecheckage=1-0-1990; timezoneOffset=0,0';

const STEAM_ASSETS = 'https://shared.akamai.steamstatic.com/store_item_assets/';

export function steamAsset(assets, name) {
  if (!assets?.asset_url_format || !assets[name]) return null;
  return STEAM_ASSETS + assets.asset_url_format.replace('${FILENAME}', assets[name]);
}

// Tall covers by app id. Only decoration, so when Steam doesn't answer there are simply none.
export async function steamPosters(appIds, region) {
  if (!appIds.length) return new Map();
  const input = {
    ids: appIds.map((id) => ({ appid: Number(id) })),
    context: { language: 'english', country_code: region.steam.toUpperCase(), steam_realm: 1 },
    data_request: { include_assets: true },
  };
  try {
    const json = await get(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`);
    return new Map((json?.response?.store_items ?? []).map((s) => [String(s.appid), steamAsset(s.assets, 'library_capsule')]));
  } catch (err) {
    console.warn(`  steam posters: ${err.message}`);
    return new Map();
  }
}

// Paid Steam items that are 100% off right now ("free to keep").
export async function fetchSteam(region, now = new Date()) {
  const appIds = await searchFreeSpecials(region.steam);
  const games = [];
  for (const appId of appIds) {
    try {
      const game = await describeApp(appId, region, now);
      if (game) games.push(game);
    } catch (err) {
      console.warn(`  steam ${appId}: ${err.message}`);
    }
    await sleep(400); // stay well under Steam's rate limit
  }
  const posters = await steamPosters(games.map((g) => g.id.slice('steam:'.length)), region);
  return games.map((g) => ({ ...g, poster: posters.get(g.id.slice('steam:'.length)) ?? null }));
}

async function searchFreeSpecials(cc) {
  const ids = [];
  for (let start = 0; start < 300; start += 50) {
    const url = `https://store.steampowered.com/search/results/?maxprice=free&specials=1&infinite=1&cc=${cc}&l=english&start=${start}&count=50`;
    const page = await get(url, { headers: { Cookie: COOKIES } });
    const rows = (page.results_html || '').split('<a href=').slice(1);
    for (const row of rows) {
      const appId = row.match(/data-ds-appid="(\d+)"/)?.[1];
      const discount = Number(row.match(/data-discount="(\d+)"/)?.[1] || 0);
      if (appId && discount === 100) ids.push(appId);
    }
    if (start + 50 >= (page.total_count || 0)) break;
  }
  return [...new Set(ids)];
}

async function describeApp(appId, region, now) {
  const details = await get(`https://store.steampowered.com/api/appdetails?appids=${appId}&cc=${region.steam}&l=english`);
  const data = details?.[appId]?.data;
  const price = data?.price_overview;
  if (!data || !price || price.discount_percent !== 100 || !price.initial) return null;

  const page = await get(`https://store.steampowered.com/app/${appId}/?cc=${region.steam}&l=english`, {
    type: 'text',
    headers: { Cookie: COOKIES },
  });

  return {
    id: `steam:${appId}`,
    store: 'steam',
    title: data.name,
    kind: data.type === 'game' ? 'game' : data.type === 'dlc' ? 'dlc' : 'other',
    baseGame: data.fullgame?.name ?? null,
    description: cleanText(data.short_description),
    image: data.header_image,
    url: `https://store.steampowered.com/app/${appId}/`,
    originalPrice: price.initial_formatted || formatMoney(price.initial, price.currency, region.locale),
    originalCents: price.initial,
    currency: price.currency,
    endsAt: parseSteamEnd(page, now),
  };
}

const plain = (t) => t.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

// A paid game on Steam with exactly this title, or null.
export async function findOnSteam(title, region) {
  const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(title)}&cc=${region.steam}&l=english`;
  const json = await get(url);
  const hit = (json?.items ?? []).find((i) => i.price?.initial > 0 && i.price.currency === region.currency && plain(i.name) === plain(title));
  if (!hit) return null;
  const { initial, currency } = hit.price;
  return { appId: String(hit.id), price: { originalCents: initial, originalPrice: formatMoney(initial, currency, region.locale), currency, priceFrom: 'steam' } };
}

// Its regular price there. Used when a store hides its own price.
export const steamPriceFor = async (title, region) => (await findOnSteam(title, region))?.price ?? null;

// "Free to keep when you get it before Dec 25 @ 10:00am." (printed in UTC, see COOKIES)
export function parseSteamEnd(html, now = new Date()) {
  const m = html.match(/before\s+(\d{1,2}\s+)?([A-Za-z]{3})[a-z]*\s*(\d{1,2})?,?\s*(\d{4})?\s*@\s*(\d{1,2}):(\d{2})\s*(am|pm)/i);
  if (!m) return null;
  const day = Number(m[1] || m[3]);
  const month = MONTHS[m[2].toLowerCase()];
  if (month === undefined || !day) return null;
  let hour = Number(m[5]) % 12;
  if (m[7].toLowerCase() === 'pm') hour += 12;
  let year = m[4] ? Number(m[4]) : now.getUTCFullYear();
  let end = new Date(Date.UTC(year, month, day, hour, Number(m[6])));
  // No year printed and the date already passed by months: it means next year.
  if (!m[4] && end.getTime() < now.getTime() - 30 * 86400000) end = new Date(Date.UTC(year + 1, month, day, hour, Number(m[6])));
  return end.toISOString();
}

function cleanText(s) {
  if (!s) return null;
  return s.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").trim() || null;
}
