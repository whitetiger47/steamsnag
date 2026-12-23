import { FLOOD } from './verify.js';
import { LANGUAGES, MESSAGES } from './messages.js';

const STORE_NAMES = { steam: 'Steam', epic: 'Epic', gog: 'GOG' };
const PLAN_NAMES = { pc: 'PC Game Pass', essential: 'Essential', premium: 'Premium', ultimate: 'Ultimate' };

// Topics phones subscribe to, one per region, store and language, e.g. "free-us-steam" or "free-us-steam-fr".
// English has no ending, because app versions before 1.3 only know those.
const inLanguage = (topic, lang) => (lang === 'en' ? topic : `${topic}-${lang}`);

export const topicFor = (regionId, store, lang = 'en') => inLanguage(`free-${regionId}-${store}`, lang);

// Add-ons have their own topics, which phones only join when the user opts in.
export const addOnTopicFor = (regionId, store, lang = 'en') => inLanguage(`addon-${regionId}-${store}`, lang);

// So do games to play for now or with a membership. PC Game Pass is called "gamepass", as in app version 1.2.
export const temporaryTopicFor = (regionId, source, lang = 'en') => inLanguage(`temp-${regionId}-${source === 'pc' ? 'gamepass' : source}`, lang);

const look = (game) => ({ channelId: 'free-games', color: '#C8F560', ...(game?.image ? { imageUrl: game.image } : {}) });

function titles(games, m) {
  return games.map((g) => g.title).slice(0, 4).join(', ') + (games.length > 4 ? m.more(games.length - 4) : '');
}

export function temporaryMessageFor(games, regionId, lang = 'en') {
  const m = MESSAGES[lang];
  const [game] = games;
  const kind = game.plans ? 'pass' : game.store === 'luna' ? 'luna' : 'weekend';
  const one = games.length === 1;
  const body = !one ? titles(games, m) : kind === 'pass' ? m.passBody(game.plans.map((p) => PLAN_NAMES[p]).join(', ')) : m[`${kind}Body`];
  // Someone with two plans is on two topics; a condition still sends them one alert.
  const topics = (game.plans ?? [game.store]).map((s) => temporaryTopicFor(regionId, s, lang));
  return {
    ...(topics.length === 1 ? { topic: topics[0] } : { condition: topics.map((t) => `'${t}' in topics`).join(' || ') }),
    notification: { title: one ? m[kind](game.title) : m[`${kind}Many`](games.length), body },
    data: { region: regionId, ...(one ? { gameId: game.id, url: game.url } : {}) },
    android: { priority: 'normal', notification: look() },
  };
}

export function messageFor(game, regionId, lang = 'en', now = new Date()) {
  const m = MESSAGES[lang];
  const store = STORE_NAMES[game.store] ?? game.store;
  const addOn = game.kind === 'dlc';
  // Most add-on titles already start with the game's name.
  const base = game.baseGame?.trim();
  const what = !addOn ? game.title : `${game.title} (${base && !game.title.includes(base) ? `${base}, ` : ''}${m.addOn})`;
  const price = !game.originalPrice
    ? m.on(store)
    : game.priceFrom && game.priceFrom !== game.store
      ? m.usuallyElsewhere(store, game.originalPrice, STORE_NAMES[game.priceFrom])
      : m.usually(game.originalPrice, store);
  const left = game.endsAt ? m.freeFor(timeLeft(new Date(game.endsAt) - now, m)) : m.limited;
  return {
    topic: (addOn ? addOnTopicFor : topicFor)(regionId, game.store, lang),
    notification: { title: m.free(what), body: `${price} ${left}` },
    data: { gameId: game.id, url: game.url, region: regionId },
    android: { priority: 'high', notification: look(game) },
  };
}

// One alert for a big batch, so a giveaway of 20 games isn't 20 alerts.
export function batchMessageFor(games, regionId, lang = 'en') {
  const m = MESSAGES[lang];
  const [{ store, kind }] = games;
  return {
    topic: (kind === 'dlc' ? addOnTopicFor : topicFor)(regionId, store, lang),
    notification: { title: m.freeMany(games.length, STORE_NAMES[store]), body: titles(games, m) },
    data: { region: regionId },
    android: { priority: 'high', notification: look() },
  };
}

export function timeLeft(ms, m = MESSAGES.en) {
  const h = Math.max(1, Math.round(ms / 3600000));
  return h < 48 ? m.hours(h) : m.days(Math.round(h / 24));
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

// One alert per new game, in every language. Without Firebase credentials it only logs.
export async function sendAlerts(games, regionId, options) {
  const groups = Object.values(Object.groupBy(games, (g) => `${g.store} ${g.kind === 'dlc'}`));
  await send(
    (lang) => groups.flatMap((list) => (list.length > FLOOD ? [batchMessageFor(list, regionId, lang)] : list.map((g) => messageFor(g, regionId, lang)))),
    options
  );
}

// One alert per source (or set of Game Pass plans), however many games it added.
export async function sendTemporaryAlerts(games, regionId, options) {
  const groups = Object.values(Object.groupBy(games, (g) => g.plans?.join() ?? g.store));
  await send((lang) => groups.map((list) => temporaryMessageFor(list, regionId, lang)), options);
}

async function send(messagesIn, { dryRun }) {
  const fcm = dryRun ? null : await getMessaging();
  for (const lang of LANGUAGES) {
    await Promise.all(
      messagesIn(lang).map(async (msg) => {
        const to = msg.topic ?? msg.condition;
        if (!fcm) {
          console.log(`  [alert${dryRun ? ' dry-run' : ', no Firebase key'}] ${to}: ${msg.notification.title} | ${msg.notification.body}`);
          return;
        }
        try {
          const id = await fcm.send(msg);
          console.log(`  [alert sent] ${to}: ${msg.notification.title} (${id})`);
        } catch (err) {
          console.error(`  [alert failed] ${to}: ${err.message}`);
        }
      })
    );
  }
}
