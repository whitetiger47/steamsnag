import { formatMoney, get } from '../http.js';
import { steamPriceFor } from './steam.js';

const HOME = 'https://sections.gog.com/v1/pages/2f'; // GOG's front page, in pieces ("2f" is "/")

// GOG gives games away in two ways: a catalog price of zero, and a "Get it free" banner on its front page.
export async function fetchGog(region, now = new Date()) {
  const [catalog, giveaway] = await Promise.all([fetchCatalog(region), fetchGiveaway(region, now)]);
  const games = giveaway ? [giveaway, ...catalog.filter((g) => g.id !== giveaway.id)] : catalog;
  return Promise.all(games.map((g) => inLocalMoney(g, region)));
}

// The catalog doesn't publish when a discount ends, so endsAt is null and the app shows "Limited time".
async function fetchCatalog(region) {
  const url =
    `https://catalog.gog.com/v1/catalog?limit=48&price=between:0,0&discounted=eq:true&productType=in:game,pack,dlc` +
    `&countryCode=${region.gog}&locale=en-US&currencyCode=${region.currency}&order=desc:trending`;
  const json = await get(url);
  // Must be a paid game that is free right now.
  return (json?.products ?? [])
    .filter((p) => Number(p.price?.finalMoney?.amount ?? 1) === 0 && Number(p.price?.baseMoney?.amount ?? 0) > 0)
    .map((p) => toGame(p, region));
}

// The banner's game keeps its normal price in the catalog, so it can only be found here.
async function fetchGiveaway(region, now) {
  const page = await get(`${HOME}?locale=en-US&isAuthenticated=false`);
  if (!Array.isArray(page?.sections)) throw new Error('the GOG front page has changed');
  const section = page.sections.find((s) => s.sectionType === 'GIVEAWAY_SECTION');
  if (!section) return null;
  const { properties } = await get(
    `${HOME}/sections/${section.sectionId}?locale=en-US&countryCode=${region.gog}&currencyCode=${region.currency}&isAuthenticated=false`
  );
  return parseGiveaway(properties, region, now);
}

export function parseGiveaway(properties, region, now) {
  const p = properties?.product;
  const endsAt = new Date(properties?.endDate ?? NaN);
  // A price of zero means it's always free, which is no giveaway.
  if (!p?.id || !(endsAt > now) || !(Number(p.price?.baseMoney?.amount) > 0)) return null;
  // It can only be claimed from the banner, not from the game's own page.
  return { ...toGame(p, region), url: 'https://www.gog.com/en#giveaway', endsAt: endsAt.toISOString() };
}

function toGame(p, region) {
  const cents = Math.round(Number(p.price?.baseMoney?.amount ?? 0) * 100);
  const currency = p.price?.baseMoney?.currency || region.currency;
  return {
    id: `gog:${p.id}`,
    store: 'gog',
    title: p.title,
    kind: p.productType === 'dlc' ? 'dlc' : 'game',
    baseGame: null,
    description: null,
    image: p.coverHorizontal || p.coverVertical || null,
    poster: p.coverVertical || null,
    url: p.storeLink || `https://www.gog.com/en/game/${p.slug}`,
    originalPrice: formatMoney(cents, currency, region.locale),
    originalCents: cents,
    currency,
    endsAt: null,
  };
}

// GOG charges dollars in some countries, such as India. Adding those to rupees would make every total wrong.
async function inLocalMoney(game, region) {
  if (game.currency === region.currency) return game;
  const price = await steamPriceFor(game.title, region).catch(() => null);
  return { ...game, originalPrice: null, originalCents: 0, currency: region.currency, ...price };
}
