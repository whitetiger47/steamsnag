import { get, formatMoney } from '../http.js';

// Epic's weekly free games: items whose current promotion takes the price to zero.
export async function fetchEpic(region, now = new Date()) {
  const url = `https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=${region.epic}&allowCountries=${region.epic}`;
  const json = await get(url);
  const elements = json?.data?.Catalog?.searchStore?.elements ?? [];
  const games = [];

  for (const e of elements) {
    const offer = (e.promotions?.promotionalOffers ?? [])
      .flatMap((p) => p.promotionalOffers ?? [])
      .find((o) => o.discountSetting?.discountPercentage === 0 && new Date(o.startDate) <= now && new Date(o.endDate) > now);
    if (!offer) continue;
    // Epic's "mystery game" placeholders have no real title until they unlock.
    if (/mystery game/i.test(e.title)) continue;

    const slug =
      e.catalogNs?.mappings?.find((m) => m.pageType === 'productHome')?.pageSlug ||
      e.offerMappings?.find((m) => m.pageSlug)?.pageSlug ||
      e.productSlug?.replace(/\/home$/, '') ||
      null;
    const image =
      pickImage(e.keyImages, ['OfferImageWide', 'DieselStoreFrontWide', 'featuredMedia', 'Thumbnail']) ?? null;
    const tall = e.keyImages?.find((i) => ['OfferImageTall', 'DieselStoreFrontTall'].includes(i.type))?.url;
    const cents = e.price?.totalPrice?.originalPrice || 0;
    const currency = e.price?.totalPrice?.currencyCode || region.currency;

    games.push({
      id: `epic:${e.id}`,
      store: 'epic',
      title: e.title,
      kind: e.offerType === 'ADD_ON' || e.offerType === 'DLC' ? 'dlc' : 'game',
      baseGame: null,
      description: e.description && e.description !== e.title ? e.description : null,
      image,
      poster: tall ? `${tall}?w=480&h=640&resize=1` : null, // the originals are up to 3 MB
      url: slug ? `https://store.epicgames.com/p/${slug}` : 'https://store.epicgames.com/free-games',
      originalPrice: formatMoney(cents, currency, region.locale),
      originalCents: cents,
      currency,
      endsAt: new Date(offer.endDate).toISOString(),
    });
  }
  return games;
}

function pickImage(images = [], order) {
  for (const type of order) {
    const hit = images.find((i) => i.type === type);
    if (hit?.url) return hit.url;
  }
  return images[0]?.url;
}
