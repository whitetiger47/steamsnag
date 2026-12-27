// Smaller games that are free on Epic outside its main giveaways. Epic doesn't list these anywhere we can read,
// so they come from GamerPower (https://www.gamerpower.com/api-read), which asks for a link back wherever they're shown.
// They live in the feed's own "extra" list, never send alerts, and only the website shows them for now.
import { formatMoney, get } from '../http.js';

const LIST = 'https://www.gamerpower.com/api/filter?platform=epic-games-store&type=game';

let loaded; // the same for every region, so one download per check
const links = new Map();

// `known` is the previous list by id, and `taken` the titles we already show or that just ended.
export async function fetchExtra(region, known, taken, now = new Date()) {
  loaded ??= get(LIST);
  const skip = new Set(taken.map(plain));
  const games = [];
  for (const g of parseExtra(await loaded, now)) {
    if (skip.has(plain(g.title))) continue;
    const { from, worth, ...game } = g;
    const url = known.get(g.id)?.url ?? (await epicLink(from));
    if (!url) {
      console.log(`  extra: skipped ${g.title}, its link doesn't lead to a game on Epic`);
      continue;
    }
    // They only know the price in dollars, and Steam's local prices for these are often far from Epic's.
    const cents = region.currency === 'USD' ? Math.round(Number(worth?.replace(/[^\d.]/g, '')) * 100) || 0 : 0;
    games.push({ ...game, url, originalPrice: formatMoney(cents, region.currency, region.locale), originalCents: cents, currency: region.currency });
  }
  return games;
}

export function parseExtra(list, now) {
  if (!Array.isArray(list)) return []; // it answers with an object when there are none
  const games = [];
  for (const g of list) {
    if (g.status !== 'Active' || g.type !== 'Game' || !/\bPC\b/.test(g.platforms)) continue;
    // They only know the day, and these end at any hour of it. Stop when that day starts, so we never show one too long.
    const day = g.end_date?.match(/^\d{4}-\d\d-\d\d/)?.[0];
    const endsAt = day ? new Date(`${day}T00:00:00Z`) : null;
    if (endsAt && !(endsAt > now)) continue;
    games.push({
      id: `extra:${g.id}`,
      store: 'epic',
      title: g.title.replace(/\s*\(Epic[^)]*\)|\s*Giveaway\s*$/gi, '').trim(),
      kind: 'game',
      baseGame: null,
      description: null,
      image: /^https:\/\/www\.gamerpower\.com\//.test(g.image) ? g.image : null,
      endsAt: endsAt?.toISOString() ?? null,
      from: g.open_giveaway_url,
      worth: g.worth,
    });
  }
  return games;
}

// Follows their link once, and only accepts a game's page on Epic.
async function epicLink(from) {
  if (!/^https:\/\/www\.gamerpower\.com\/open\//.test(from)) return null;
  if (!links.has(from)) {
    const res = await fetch(from, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    const to = res.headers.get('location') ?? '';
    links.set(from, to.match(/^https:\/\/store\.epicgames\.com\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?p\/[\w-]+/)?.[0] ?? null);
  }
  return links.get(from);
}

const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
