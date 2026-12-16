const STORE_NAMES = { steam: 'Steam', epic: 'Epic', gog: 'GOG' };

// Topic each phone subscribes to, one per region and store, e.g. "free-us-steam".
export const topicFor = (regionId, store) => `free-${regionId}-${store}`;

export function messageFor(game, regionId, now = new Date()) {
  const store = STORE_NAMES[game.store] ?? game.store;
  const what = game.kind === 'dlc' && game.baseGame ? `${game.title} (${game.baseGame} DLC)` : game.title;
  const price = game.originalPrice ? `Usually ${game.originalPrice} on ${store}.` : `On ${store}.`;
  const left = game.endsAt ? `Free for ${timeLeft(new Date(game.endsAt) - now)}.` : 'Free for a limited time.';
  return {
    topic: topicFor(regionId, game.store),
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
export async function sendAlerts(games, regionId, { dryRun }) {
  const fcm = dryRun ? null : await getMessaging();
  for (const game of games) {
    const msg = messageFor(game, regionId);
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
