// Paid games you can play for now but don't get to keep: Steam free weekends and new Game Pass games.
// They live in the feed's own "temporary" list, never next to the free-to-keep ones.
import { get, formatMoney, sleep } from '../http.js';
import { steamAsset } from './steam.js';

const RECENTLY_ADDED = '06323672-b8c8-43cc-b0de-32d5a9834749'; // Game Pass list id
const GAME_PASS_MAX = 20; // per plan and device
const CONSOLES = 'ConsoleGen8;ConsoleGen9';
// Microsoft's own ids for each plan, and what it can be played on.
export const PLANS = {
  pc: { id: 'cfq7ttc0kgq8', on: ['pc'] },
  essential: { id: 'cfq7ttc0k5dj', on: [CONSOLES, 'pc'] },
  premium: { id: 'cfq7ttc0p85b', on: [CONSOLES, 'pc'] },
  ultimate: { id: 'cfq7ttc0khs0', on: [CONSOLES, 'pc'] },
};

export async function fetchSteamWeekends(region) {
  const input = {
    query: { start: 0, count: 1000, sort: 10, filters: { released_only: true, type_filters: { include_games: true }, price_filters: { only_free_items: true } } },
    context: { language: 'english', country_code: region.steam.toUpperCase(), steam_realm: 1 },
    data_request: { include_basic_info: true, include_assets: true },
  };
  const json = await get(`https://api.steampowered.com/IStoreQueryService/Query/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`);
  if (!json?.response?.store_items?.length) throw new Error('Steam returned no games');

  const games = [];
  for (const s of json.response.store_items) {
    const cents = Number(s.best_purchase_option?.original_price_in_cents || s.best_purchase_option?.final_price_in_cents || 0);
    if (!s.is_free_temporarily || !cents) continue;
    const page = await get(`https://store.steampowered.com/app/${s.appid}/?cc=${region.steam}&l=english`, {
      type: 'text',
      headers: { Cookie: 'birthtime=0; mature_content=1; wants_mature_content=1' },
    });
    await sleep(400);
    if (!isPlayable(page, s.appid)) {
      console.log(`  weekend: skipped ${s.name}, flagged free but its page has no way to play`);
      continue;
    }
    games.push({
      id: `weekend:${s.appid}`,
      store: 'steam',
      temporary: true,
      title: s.name,
      kind: 'game',
      baseGame: null,
      description: s.basic_info?.short_description || null,
      image: steamAsset(s.assets, 'header'),
      poster: steamAsset(s.assets, 'library_capsule'),
      url: `https://store.steampowered.com/app/${s.appid}/`,
      originalPrice: formatMoney(cents, region.currency, region.locale),
      originalCents: cents,
      currency: region.currency,
      endsAt: null, // Steam doesn't publish it in a form we can trust
    });
  }
  return games;
}

// Steam's "temporarily free" flag is sometimes set on games you can only buy, so the page must offer to play.
export function isPlayable(html, appId) {
  return html.includes(`steam://run/${appId}'`) || /free weekend|play for free/i.test(html);
}

// New games on every Game Pass plan. A game is listed once, with the plans that include it.
export async function fetchGamePass(region) {
  const market = region.epic; // the same two-letter country codes
  const lists = await Promise.all(
    Object.entries(PLANS).flatMap(([plan, { id, on }]) =>
      on.map(async (device) => {
        const list = await get(
          `https://catalog.gamepass.com/sigls/v3?id=${RECENTLY_ADDED}&language=en-us&market=${market}` +
            `&platformContext=${encodeURIComponent(device)}&subscriptionContext=${id}`
        );
        const ids = list.map((x) => x.id).filter(Boolean).slice(0, GAME_PASS_MAX);
        // One missing list would look like games leaving a plan, so keep what we had instead.
        if (!ids.length) throw new Error(`Game Pass returned no games for ${plan}`);
        return { plan, device: device === 'pc' ? 'pc' : 'console', ids };
      })
    )
  );
  const ids = [...new Set(lists.flatMap((l) => l.ids))];
  const byId = new Map();
  for (let i = 0; i < ids.length; i += 20) {
    const { Products = [] } = await get(
      `https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=${ids.slice(i, i + 20).join(',')}&market=${market}&languages=en-us`
    );
    for (const p of Products) byId.set(p.ProductId, p);
  }

  const games = [];
  for (const id of ids) {
    const info = byId.get(id)?.LocalizedProperties?.[0];
    if (!info) continue;
    const prices = byId
      .get(id)
      .DisplaySkuAvailabilities.flatMap((d) => d.Availabilities)
      .map((a) => a.OrderManagementData?.Price)
      .filter((p) => p?.CurrencyCode === region.currency);
    const cents = Math.round(Math.max(0, ...prices.map((p) => p.MSRP || 0)) * 100);
    if (!cents) continue; // free for everyone, so Game Pass adds nothing
    const on = lists.filter((l) => l.ids.includes(id));
    const plans = Object.keys(PLANS).filter((p) => on.some((l) => l.plan === p));
    games.push({
      id: `gamepass:${id}`,
      // App versions before 1.3 only know "gamepass", meaning PC Game Pass. They ignore "xbox".
      store: plans.includes('pc') ? 'gamepass' : 'xbox',
      temporary: true,
      plans,
      devices: ['pc', 'console'].filter((d) => on.some((l) => l.device === d)),
      title: info.ProductTitle.trim(),
      kind: byId.get(id).ProductType === 'Durable' ? 'dlc' : 'game',
      baseGame: null,
      description: info.ShortDescription || null,
      image: xboxImage(info.Images, ['TitledHeroArt', 'SuperHeroArt', 'Screenshot'], 920),
      poster: xboxImage(info.Images, ['Poster'], 400),
      url: `https://www.xbox.com/games/store/_/${id}`,
      originalPrice: formatMoney(cents, region.currency, region.locale),
      originalCents: cents,
      currency: region.currency,
      endsAt: null,
    });
  }
  return { games: mergeEditions(games), lists };
}

// Xbox sells some games separately for PC and console, e.g. "DOOM (PC)" and "DOOM". Those become one entry.
export function mergeEditions(games) {
  const byTitle = new Map();
  for (const g of games) {
    const key = `${g.kind} ${g.title.replace(/\((pc|windows|xbox[^)]*)\)/gi, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')}`;
    const same = byTitle.get(key);
    if (!same) {
      byTitle.set(key, { ...g });
      continue;
    }
    same.plans = Object.keys(PLANS).filter((p) => same.plans.includes(p) || g.plans.includes(p));
    same.devices = ['pc', 'console'].filter((d) => same.devices.includes(d) || g.devices.includes(d));
    if (g.store === 'gamepass' && same.store !== 'gamepass') Object.assign(same, { id: g.id, store: g.store, url: g.url, title: g.title });
  }
  return [...byTitle.values()];
}

function xboxImage(images = [], order, width) {
  for (const purpose of order) {
    const hit = images.find((i) => i.ImagePurpose === purpose);
    if (hit?.Uri) return `https:${hit.Uri.replace(/^https?:/, '')}?w=${width}&q=80`;
  }
  return null;
}

// Game Pass adds new games at the top, so anything below every game we knew has only slid into view.
export function newlyAdded(games, lists, known) {
  const isNew = (id) =>
    lists.some(({ ids }) => {
      const at = ids.indexOf(id);
      return at >= 0 && at < ids.findLastIndex((x) => known.has(`gamepass:${x}`));
    });
  return games.filter((g) => !known.has(g.id) && isNew(g.id.slice('gamepass:'.length)));
}
