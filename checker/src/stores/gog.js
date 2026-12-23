import { get } from '../http.js';

// GOG games discounted to zero. GOG's catalog doesn't publish when a discount ends,
// so endsAt is null and the app shows "Limited time".
export async function fetchGog(region) {
  const url =
    `https://catalog.gog.com/v1/catalog?limit=48&price=between:0,0&discounted=eq:true&productType=in:game,pack,dlc` +
    `&countryCode=${region.gog}&locale=en-US&currencyCode=${region.currency}&order=desc:trending`;
  const json = await get(url);
  const games = [];

  for (const p of json?.products ?? []) {
    const final = Number(p.price?.finalMoney?.amount ?? 1);
    const base = Number(p.price?.baseMoney?.amount ?? 0);
    if (final !== 0 || base <= 0) continue; // must be a paid game that is free right now

    games.push({
      id: `gog:${p.id}`,
      store: 'gog',
      title: p.title,
      kind: p.productType === 'dlc' ? 'dlc' : 'game',
      baseGame: null,
      description: null,
      image: p.coverHorizontal || p.coverVertical || null,
      poster: p.coverVertical || null,
      url: p.storeLink || `https://www.gog.com/en/game/${p.slug}`,
      originalPrice: p.price?.base || null,
      originalCents: Math.round(base * 100),
      currency: p.price?.baseMoney?.currency || region.currency,
      endsAt: null,
    });
  }
  return games;
}
