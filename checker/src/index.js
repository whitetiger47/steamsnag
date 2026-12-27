// SteamSnag checker: finds free-to-keep games, updates feed/<region>.json and sends alerts.
// Usage: node src/index.js [--dry-run]     Env: REGIONS=us,gb  FIREBASE_SERVICE_ACCOUNT='{...}'
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { REGIONS, selectedRegions } from './regions.js';
import { updateHereToday } from './crowd.js';
import { sendAlerts, sendTemporaryAlerts } from './notify.js';
import { fetchSteam, steamPriceFor } from './stores/steam.js';
import { fetchEpic } from './stores/epic.js';
import { fetchGog } from './stores/gog.js';
import { fetchLuna } from './stores/luna.js';
import { fetchExtra } from './stores/extra.js';
import { fetchGamePass, fetchSteamWeekends, newlyAdded } from './stores/temporary.js';
import { sleep } from './http.js';
import { verify } from './verify.js';

const FEED_DIR = process.env.FEED_DIR || join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'feed');
const STORES = { steam: fetchSteam, epic: fetchEpic, gog: fetchGog };
const RECENT_DAYS = 30;
const RECENT_MAX = 40;
const SECOND_LOOK_MS = 20000;
const dryRun = process.argv.includes('--dry-run');

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return fallback;
  }
}

// Epic lists its giveaways with a price of 0. Reuse the price we already found, or ask Steam.
async function withPrice(game, before, region) {
  if (game.originalCents || game.store !== 'epic') return game;
  if (before?.originalCents) {
    const { originalCents, originalPrice, currency, priceFrom } = before;
    return { ...game, originalCents, originalPrice, currency, ...(priceFrom ? { priceFrom } : {}) };
  }
  try {
    return { ...game, ...(await steamPriceFor(game.title, region)) };
  } catch (err) {
    console.warn(`  no price for ${game.title}: ${err.message}`);
    return game;
  }
}

// Games to play for now, or with a membership. A source that fails keeps its previous games; a source's first run sends no alerts.
async function checkTemporary(region, prev, now) {
  const before = new Map((prev?.temporary ?? []).map((g) => [g.id, g]));
  // Which sources have run before. Feeds saved before this was written down had these two.
  const seen = new Set(prev?.sources ?? (prev?.temporary ? ['steam', 'gamepass'] : []));
  const temporary = [];
  const fresh = [];
  const sources = [];
  for (const { stores, load } of [
    { stores: ['steam'], load: async () => ({ games: await fetchSteamWeekends(region) }) },
    { stores: ['gamepass', 'xbox'], load: () => fetchGamePass(region) },
    { stores: ['luna'], load: async () => ({ games: await fetchLuna(region, before, now) }) },
  ]) {
    const name = stores[0];
    let games, lists;
    try {
      ({ games, lists } = await load());
      console.log(`  ${name}: ${games.length} to play for now`);
    } catch (err) {
      console.error(`  ${name} (play for now): failed (${err.message}); keeping its previous games`);
      temporary.push(...[...before.values()].filter((g) => stores.includes(g.store) && (!g.endsAt || new Date(g.endsAt) > now)));
      sources.push(...stores.filter((s) => seen.has(s)));
      continue;
    }
    const added = lists ? newlyAdded(games, lists, before) : games.filter((g) => !before.has(g.id));
    fresh.push(...added.filter((g) => seen.has(g.store)));
    sources.push(...stores);
    temporary.push(...games.map((g) => ({ ...g, firstSeen: before.get(g.id)?.firstSeen ?? now.toISOString() })));
  }
  return { temporary, fresh, sources };
}

// Small extra giveaways for the website, see stores/extra.js. Nobody is alerted about these.
async function checkExtra(region, prev, taken, now) {
  const before = new Map((prev?.extra ?? []).map((g) => [g.id, g]));
  try {
    const games = await fetchExtra(region, before, taken, now);
    console.log(`  extra: ${games.length} more on Epic`);
    return games.map((g) => ({ ...g, firstSeen: before.get(g.id)?.firstSeen ?? now.toISOString() }));
  } catch (err) {
    console.error(`  extra: failed (${err.message}); keeping its previous games`);
    return [...before.values()].filter((g) => !g.endsAt || new Date(g.endsAt) > now);
  }
}

// `held` lists the games we doubted last time, see verify.js.
async function checkRegion(regionId, now, held) {
  const region = REGIONS[regionId];
  const path = join(FEED_DIR, `${regionId}.json`);
  const prev = await readJson(path, null);
  const prevLive = new Map((prev?.live ?? []).map((g) => [g.id, g]));
  const prevRecent = new Map((prev?.recent ?? []).map((g) => [g.id, g]));

  const found = [];
  const failedStores = new Set();
  for (const [store, fetchStore] of Object.entries(STORES)) {
    try {
      const games = await fetchStore(region, now);
      console.log(`  ${store}: ${games.length} free to keep`);
      found.push(...games);
    } catch (err) {
      failedStores.add(store);
      console.error(`  ${store}: failed (${err.message}); keeping its previous games`);
    }
  }
  // A store that failed this run keeps what it had, so nothing is wrongly marked as ended.
  for (const g of prevLive.values()) {
    if (failedStores.has(g.store) && (!g.endsAt || new Date(g.endsAt) > now)) found.push(g);
  }

  // The very first run has nothing to compare with and alerts nobody.
  const unknown = prev ? found.filter((g) => !prevLive.has(g.id) && !(g.endsAt && new Date(g.endsAt) <= now)) : [];
  const { trusted, hold } = await verify(unknown, held, async (store) => {
    await sleep(SECOND_LOOK_MS);
    return new Set((await STORES[store](region, new Date())).map((g) => g.id));
  }, now);
  // While a store is down we can't tell, so keep doubting.
  for (const [id, since] of Object.entries(held)) if (failedStores.has(id.split(':')[0])) hold[id] = since;
  const trustedIds = new Set(trusted.map((g) => g.id));

  const live = [];
  const fresh = [];
  for (const g of found) {
    if (g.endsAt && new Date(g.endsAt) <= now) continue;
    if (prev && !prevLive.has(g.id) && !trustedIds.has(g.id)) continue; // held
    const before = prevLive.get(g.id);
    const firstSeen = before?.firstSeen ?? now.toISOString();
    live.push({ ...(await withPrice(g, before ?? prevRecent.get(g.id), region)), poster: g.poster ?? before?.poster ?? null, firstSeen });
    // Don't re-alert a game that only dropped out briefly (within a day).
    const recentlyEnded = prevRecent.get(g.id);
    const flapped = recentlyEnded && now - new Date(recentlyEnded.endedAt) < 86400000;
    if (!before && !flapped) fresh.push(live.at(-1));
  }
  const liveIds = new Set(live.map((g) => g.id));

  const ended = [...prevLive.values()]
    .filter((g) => !liveIds.has(g.id))
    .map((g) => ({ ...g, endedAt: g.endsAt && new Date(g.endsAt) < now ? g.endsAt : now.toISOString() }));
  const cutoff = now - RECENT_DAYS * 86400000;
  const recentGames = [...ended, ...[...prevRecent.values()].filter((g) => !liveIds.has(g.id) && !ended.some((e) => e.id === g.id))]
    .filter((g) => new Date(g.endedAt) >= cutoff)
    .sort((a, b) => new Date(b.endedAt) - new Date(a.endedAt))
    .slice(0, RECENT_MAX);
  const recent = [];
  for (const g of recentGames) recent.push(await withPrice(g, null, region));

  // Stores list same-price games in a random order; sorting those by ID keeps the feed from changing for no reason.
  live.sort((a, b) => (b.originalCents || 0) - (a.originalCents || 0) || (a.id < b.id ? -1 : 1));

  const { temporary, fresh: freshTemporary, sources } = await checkTemporary(region, prev, now);

  const onEpic = [...live, ...recent].filter((g) => g.store === 'epic').map((g) => g.title);
  const extra = await checkExtra(region, prev, onEpic, now);

  const feed = {
    region: regionId,
    regionName: region.name,
    currency: region.currency,
    updatedAt: now.toISOString(),
    live,
    recent,
    temporary,
    sources,
    extra,
  };
  // Only write when the games changed, so the repo gets a commit only when there is news.
  const changed = !prev || JSON.stringify([prev.live, prev.recent, prev.temporary, prev.sources, prev.extra]) !== JSON.stringify([live, recent, temporary, sources, extra]);
  if (!changed) feed.updatedAt = prev.updatedAt;
  if (!dryRun && changed) await writeFile(path, JSON.stringify(feed, null, 2) + '\n');

  if (!prev) {
    console.log(`  first run for ${regionId}: saved ${live.length} games without sending alerts`);
  } else if (fresh.length) {
    await sendAlerts(fresh, regionId, { dryRun });
  } else {
    console.log('  no new games');
  }
  if (freshTemporary.length) await sendTemporaryAlerts(freshTemporary, regionId, { dryRun });
  return { live: live.length, fresh: prev ? fresh.length : 0, ended: ended.length, hold };
}

async function main() {
  const now = new Date();
  const regions = selectedRegions();
  const heldPath = join(FEED_DIR, 'held.json');
  const held = await readJson(heldPath, {});
  const nextHeld = { ...held };
  await mkdir(FEED_DIR, { recursive: true });
  for (const id of regions) {
    console.log(`Region ${id}`);
    const r = await checkRegion(id, now, held[id] ?? {});
    const count = Object.keys(r.hold).length;
    if (count) nextHeld[id] = r.hold;
    else delete nextHeld[id];
    console.log(`  live ${r.live}, new ${r.fresh}, ended ${r.ended}${count ? `, held ${count}` : ''}`);
  }
  const index = {
    updatedAt: now.toISOString(),
    regions: regions.map((id) => ({ id, name: REGIONS[id].name, currency: REGIONS[id].currency })),
  };
  const prevIndex = await readJson(join(FEED_DIR, 'index.json'), null);
  if (!dryRun && JSON.stringify(prevIndex?.regions) !== JSON.stringify(index.regions)) {
    await writeFile(join(FEED_DIR, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  }
  if (!dryRun && JSON.stringify(held) !== JSON.stringify(nextHeld)) {
    await writeFile(heldPath, JSON.stringify(nextHeld, null, 2) + '\n');
  }
  // A nice-to-have, so it must never fail a check.
  await updateHereToday({ dryRun }).catch((err) => console.error(`Here today: failed (${err.message})`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
