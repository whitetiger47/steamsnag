const STORE_NAMES = { steam: 'Steam', epic: 'Epic', gog: 'GOG', gamepass: 'PC Game Pass' };

// Topic each phone subscribes to, one per region and store, e.g. "free-us-steam".
export const topicFor = (regionId, store) => `free-${regionId}-${store}`;

// Add-ons have their own topics, which phones only join when the user opts in.
export const addOnTopicFor = (regionId, store) => `addon-${regionId}-${store}`;

// Play-for-now games have their own topics, which phones only join when the user opts in.
export const temporaryTopicFor = (regionId, store) => `temp-${regionId}-${store}`;

export function temporaryMessageFor(games, regionId) {
  const [game] = games;
  const pass = game.store === 'gamepass';
  const title = games.length > 1
    ? `${games.length} ${pass ? 'new games on PC Game Pass' : 'games to play free for now'}`
    : `${game.title} is ${pass ? 'on PC Game Pass' : 'free to play for now'}`;
  const body = games.length > 1
    ? games.map((g) => g.title).slice(0, 4).join(', ') + (games.length > 4 ? ` and ${games.length - 4} more` : '')
    : pass ? 'Included with a membership.' : 'Try it on Steam while the offer lasts. Not yours to keep.';
  return {
    topic: temporaryTopicFor(regionId, game.store),
    notification: { title, body },
    data: { region: regionId, ...(games.length === 1 ? { gameId: game.id, url: game.url } : {}) },
    android: { priority: 'normal', notification: { channelId: 'free-games', color: '#C8F560' } },
  };
}

export function messageFor(game, regionId, now = new Date()) {
  const store = STORE_NAMES[game.store] ?? game.store;
  const addOn = game.kind === 'dlc';
  // Most add-on titles already start with the game's name.
  const base = game.baseGame?.trim();
  const what = !addOn ? game.title : `${game.title} (${base && !game.title.includes(base) ? `${base} ` : ''}add-on)`;
  const price = !game.originalPrice
    ? `On ${store}.`
    : game.priceFrom && game.priceFrom !== game.store
      ? `On ${store}. Usually ${game.originalPrice} on ${STORE_NAMES[game.priceFrom]}.`
      : `Usually ${game.originalPrice} on ${store}.`;
  const left = game.endsAt ? `Free for ${timeLeft(new Date(game.endsAt) - now)}.` : 'Free for a limited time.';
  return {
    topic: (addOn ? addOnTopicFor : topicFor)(regionId, game.store),
    notification: { title: `${what} is free to keep`, body: `${price} ${left}` },
    data: { gameId: game.id, url: game.url, region: regionId },
    android: {
      priority: 'high',
      notification: { channelId: 'free-games', color: '#C8F560', ...(game.image ? { imageUrl: game.image } : {}) },
    },
  };
}

export function timeLeft(ms) {
  const h = Math.max(1, Math.round(ms / 3600000));
  if (h < 48) return `${h} more hour${h === 1 ? '' : 's'}`;
  return `${Math.round(h / 24)} more days`;
}

let messaging;
async function getMessaging() {
  if (messaging !== undefined) return messaging;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return (messaging = null);
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getMessaging: gm } = await import('firebase-admin/messaging');
  initializeApp({ credential: cert(JSON.parse(raw)) });
  return (messaging = gm());
}

// Sends one alert per new game. Without Firebase credentials it only logs.
export async function sendAlerts(games, regionId, options) {
  await send(games.map((g) => messageFor(g, regionId)), options);
}

// One alert per source, however many games it added.
export async function sendTemporaryAlerts(games, regionId, options) {
  const bySource = Object.groupBy(games, (g) => g.store);
  await send(Object.values(bySource).map((list) => temporaryMessageFor(list, regionId)), options);
}

async function send(messages, { dryRun }) {
  const fcm = dryRun ? null : await getMessaging();
  for (const msg of messages) {
    if (!fcm) {
      console.log(`  [alert${dryRun ? ' dry-run' : ', no Firebase key'}] ${msg.topic}: ${msg.notification.title} | ${msg.notification.body}`);
      continue;
    }
    try {
      const id = await fcm.send(msg);
      console.log(`  [alert sent] ${msg.topic}: ${msg.notification.title} (${id})`);
    } catch (err) {
      console.error(`  [alert failed] ${msg.topic}: ${err.message}`);
    }
  }
}
