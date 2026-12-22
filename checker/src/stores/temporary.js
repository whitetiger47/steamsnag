// Paid games you can play for now but don't get to keep: Steam free weekends and new PC Game Pass games.
// They live in the feed's own "temporary" list, never next to the free-to-keep ones.
import { get, formatMoney, sleep } from '../http.js';

const STEAM_ASSETS = 'https://shared.akamai.steamstatic.com/store_item_assets/';
const PC_RECENTLY_ADDED = '163cdff5-442e-4957-97f5-1050a3546511'; // Game Pass list id
const GAME_PASS_MAX = 20;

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

function steamAsset(assets, name) {
  if (!assets?.asset_url_format || !assets[name]) return null;
  return STEAM_ASSETS + assets.asset_url_format.replace('${FILENAME}', assets[name]);
}

export async function fetchGamePass(region) {
  const market = region.epic; // the same two-letter country codes
  const list = await get(`https://catalog.gamepass.com/sigls/v2?id=${PC_RECENTLY_ADDED}&language=en-us&market=${market}`);
  const ids = list.map((x) => x.id).filter(Boolean).slice(0, GAME_PASS_MAX);
  if (!ids.length) throw new Error('Game Pass returned no games');
  const { Products = [] } = await get(
    `https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=${ids.join(',')}&market=${market}&languages=en-us`
  );
  const byId = new Map(Products.map((p) => [p.ProductId, p]));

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
    games.push({
      id: `gamepass:${id}`,
      store: 'gamepass',
      temporary: true,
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
  return games;
}

function xboxImage(images = [], order, width) {
  for (const purpose of order) {
    const hit = images.find((i) => i.ImagePurpose === purpose);
    if (hit?.Uri) return `https:${hit.Uri.replace(/^https?:/, '')}?w=${width}&q=80`;
  }
  return null;
}

// Game Pass adds new games at the top, so anything below every game we knew has only slid into view.
export function newlyAdded(list, known) {
  const lastKnown = list.findLastIndex((g) => known.has(g.id));
  return list.filter((g, i) => !known.has(g.id) && i < lastKnown);
}
