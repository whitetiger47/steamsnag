// Games Amazon gives to Prime members on Luna's claims page. You keep them, but only members can claim them.
// Amazon has no public list, so this reads the feed that the open-source LootScraper project publishes
// for anyone to subscribe to: https://github.com/eikowagenknecht/lootscraper
import { get } from '../http.js';
import { findOnSteam, steamPosters } from './steam.js';

const FEED = 'https://feed.eikowagenknecht.com/lootscraper_amazon_game.xml';
const CLAIMED_ON = { gog: 'GOG', epic: 'Epic', legacy: 'Legacy Games', aga: 'Amazon Games' };

let loaded; // the same for every region, so one download per check

export async function fetchLuna(region, known, now = new Date()) {
  loaded ??= get(FEED, { type: 'text' });
  const games = [];
  for (const g of parseLuna(await loaded, now)) {
    const before = known.get(g.id);
    if (before) {
      const { originalPrice, originalCents, currency, priceFrom, poster } = before;
      games.push({ ...g, poster, originalPrice, originalCents, currency, ...(priceFrom ? { priceFrom } : {}) });
      continue;
    }
    // The feed has neither a price in this currency nor a tall cover, but Steam usually does.
    const steam = await findOnSteam(g.title, region).catch(() => null);
    const poster = steam ? ((await steamPosters([steam.appId], region)).get(steam.appId) ?? null) : null;
    games.push({ ...g, poster, originalPrice: null, originalCents: 0, currency: region.currency, ...steam?.price });
  }
  return games;
}

export function parseLuna(xml, now) {
  const entries = xml.split('<entry>').slice(1);
  // Amazon always has something, so an empty list means the feed is broken.
  if (!entries.length) throw new Error('the Luna feed is empty');
  const games = new Map();
  for (const e of entries) {
    // Someone else's feed: only take links and pictures that really are Amazon's.
    const url = decode(e.match(/<link href="(https:\/\/luna\.amazon\.com\/claims\/[^"]+)"/)?.[1]);
    const id = url?.match(/\/dp\/amzn1\.pg\.item\.([0-9a-f-]{36})/)?.[1];
    const title = decode(e.match(/<title[^>]*>[^<]*?\) - ([^<]+)<\/title>/)?.[1]);
    const until = e.match(/Offer valid to:<\/b> (\d{4}-\d\d-\d\d) (\d\d:\d\d)/);
    if (!url || !id || !title || !until) continue;
    const endsAt = new Date(`${until[1]}T${until[2]}:00Z`);
    if (!(endsAt > now)) continue;
    const slug = url.match(/\/claims\/([^/?]+)/)[1];
    games.set(id, {
      id: `luna:${id}`,
      store: 'luna',
      temporary: true,
      title,
      kind: 'game',
      baseGame: null,
      description: decode(e.match(/Description:<\/b> ([^<]+)/)?.[1]) ?? null,
      image: decode(e.match(/<img src="(https:\/\/m\.media-amazon\.com\/[^"]+)"/)?.[1]) ?? null,
      poster: null,
      claimedOn: CLAIMED_ON[slug.split('-').at(-1)] ?? null,
      url: url.split('?')[0],
      endsAt: endsAt.toISOString(),
    });
  }
  return [...games.values()];
}

function decode(s) {
  return s
    ?.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}
