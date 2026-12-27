// Shows today's free games from the same feed the app reads.
const FEED = 'https://raw.githubusercontent.com/whitetiger47/steamsnag/main/feed';
const STORES = { steam: 'Steam', epic: 'Epic', gog: 'GOG' };
const PLANS = { pc: 'PC', essential: 'Essential', premium: 'Premium', ultimate: 'Ultimate' };
const MEMBER_MAX = 6; // per membership; the app has the rest
// The same regions as checker/src/regions.js.
const REGIONS = { us: 'United States', gb: 'United Kingdom', eu: 'Europe', ca: 'Canada', au: 'Australia', in: 'India' };
const EURO = 'AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES'.split(' ');
const DAY = 24 * 3600 * 1000;

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

function guessRegion() {
  // The time zone is a better hint than the language: many people outside the US use "en-US".
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  if (/^Asia\/(Kolkata|Calcutta)$/.test(zone)) return 'in';
  if (zone === 'Europe/London') return 'gb';
  if (zone.startsWith('Australia/')) return 'au';
  const country = (navigator.language.split('-').pop() ?? '').toUpperCase();
  if (EURO.includes(country)) return 'eu';
  return REGIONS[country.toLowerCase()] ? country.toLowerCase() : zone.startsWith('Europe/') ? 'eu' : 'us';
}

function timeLeft(ms) {
  const hours = Math.max(1, Math.round(ms / 3600000));
  if (hours < 48) return `${hours} ${hours === 1 ? 'hour' : 'hours'} left`;
  return `${Math.round(hours / 24)} days left`;
}

function ago(iso) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (minutes < 2) return 'just now';
  if (minutes < 90) return `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} hours ago` : `${Math.round(hours / 24)} days ago`;
}

const isWeb = (url) => /^https:\/\//.test(url ?? '');
// Epic's originals can be several megabytes; it serves smaller ones on request.
const smaller = (url) => (/^https:\/\/cdn1\.epicgames\.com\//.test(url) && !url.includes('?') ? `${url}?w=640&h=360&resize=1` : url);

// A free game.
function freeCard(game) {
  const store = STORES[game.store] ?? game.store;
  const from = el('small', '', game.kind === 'dlc' ? `${store}, for ${game.baseGame?.trim() || 'another game'}` : store);
  if (game.originalPrice) {
    const price = el('s', '', game.originalPrice);
    price.setAttribute('aria-label', `usually ${game.originalPrice}`);
    from.append(', ', price);
  }
  return card(game, from, ending(game));
}

function ending(game) {
  if (!game.endsAt) return el('strong', '', 'Limited time');
  const left = new Date(game.endsAt) - Date.now();
  // Extra games end at an unknown hour of their last day, so name the last full day instead of counting hours.
  const lastDay = () => new Date(new Date(game.endsAt) - 1).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return el('strong', left < DAY ? 'urgent' : '', game.id.startsWith('extra:') ? `Until ${lastDay()}` : timeLeft(left));
}

// Prime games are kept, but claimed on another store. Game Pass games come with the plans that include them.
const primeCard = (game) => card(game, el('small', '', game.claimedOn ? `Kept on ${game.claimedOn}` : 'Amazon Luna'), ending(game));
const passCard = (game) => card(game, el('small', '', game.devices?.includes('console') ? 'PC and console' : 'PC'), el('strong', '', `Plans: ${game.plans.map((p) => PLANS[p] ?? p).join(', ')}`));

function card(game, from, ends) {
  const link = el('a', 'game');
  if (isWeb(game.url)) link.href = game.url;

  const art = el('div', 'art');
  if (isWeb(game.image)) {
    const img = el('img');
    img.alt = '';
    img.loading = 'lazy';
    img.onerror = () => img.remove();
    img.src = smaller(game.image);
    art.append(img);
  }

  link.append(art, el('h3', '', game.title), from, ends);

  const item = el('li');
  item.append(link);
  return item;
}

// "2 games to claim, worth $41.98"
function worth(live, currency) {
  if (!live.length) return '';
  const priced = live.filter((game) => game.originalCents && game.currency === currency);
  const cents = priced.reduce((sum, game) => sum + game.originalCents, 0);
  const count = `${live.length} ${live.length === 1 ? 'game' : 'games'} to claim`;
  if (!cents || !currency) return count;
  const total = new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'narrowSymbol', trailingZeroDisplay: 'stripIfInteger' }).format(cents / 100);
  return `${count}, worth ${priced.length < live.length ? 'at least ' : ''}${total}`;
}

function checked(live) {
  const newest = live.reduce((a, b) => (!a || b.firstSeen > a.firstSeen ? b : a), null);
  return `Checked about every 30 minutes.${newest?.firstSeen ? ` Newest: ${newest.title}, added ${ago(newest.firstSeen)}.` : ''}`;
}

// The game on the hook: a full game that's free now, or else the last one that got away.
function hang(live, recent) {
  const good = (game) => game.kind !== 'dlc' && isWeb(game.image);
  const now = live.find(good);
  const game = now ?? recent.find(good);
  if (!game) return;
  const art = new Image();
  // Swap everything at once, so the card never shows one game's name on another's picture.
  art.onload = () => {
    $('catch-art').src = art.src;
    $('catch-title').textContent = game.title;
    $('catch-price').replaceChildren(...(game.originalPrice ? [el('s', '', game.originalPrice), ' '] : []), now ? 'Free' : 'Got away');
  };
  art.src = smaller(game.image);
}

// Not free for everyone, so these stay apart from the free games and out of the total.
function showMembers(games) {
  const prime = games.filter((g) => g.store === 'luna').slice(0, MEMBER_MAX);
  // "gamepass" means PC Game Pass has it. The rest is for consoles only.
  const pass = games.filter((g) => g.store === 'gamepass' && g.kind !== 'dlc' && g.plans).slice(0, MEMBER_MAX);
  $('prime-list').replaceChildren(...prime.map(primeCard));
  $('pass-list').replaceChildren(...pass.map(passCard));
  $('prime').hidden = !prime.length;
  $('pass').hidden = !pass.length;
  $('members').hidden = !prime.length && !pass.length;
}

let latest = 0;
async function show(region) {
  const request = ++latest; // so a slow answer can't replace a newer choice
  $('status').textContent = 'Loading today’s free games…';
  try {
    const res = await fetch(`${FEED}/${region}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const feed = await res.json();
    if (request !== latest) return;
    const end = (g) => (g.endsAt ? new Date(g.endsAt).getTime() : Infinity);
    const current = (list) => (list ?? []).filter((g) => end(g) > Date.now()).sort((a, b) => (end(a) === end(b) ? 0 : end(a) - end(b)));
    const live = current(feed.live);
    const extra = current(feed.extra);
    const games = [...live.filter((g) => g.kind !== 'dlc'), ...extra];
    const addOns = live.filter((g) => g.kind === 'dlc');
    $('games').replaceChildren(...games.map(freeCard));
    $('none').hidden = games.length > 0;
    $('addon-list').replaceChildren(...addOns.map(freeCard));
    $('addons').hidden = !addOns.length;
    $('credit').hidden = !extra.length;
    $('worth').textContent = worth(games, feed.currency);
    showMembers(current(feed.temporary));
    hang(live, feed.recent ?? []);
    $('status').textContent = checked(live);
  } catch {
    if (request !== latest) return;
    $('games').replaceChildren();
    $('none').hidden = $('addons').hidden = $('credit').hidden = $('members').hidden = true;
    $('worth').textContent = '';
    $('status').textContent = 'Couldn’t load today’s games. Check your connection and reload the page.';
  }
}

const select = $('region');
for (const [id, name] of Object.entries(REGIONS)) select.append(new Option(name, id));
select.value = guessRegion();
select.addEventListener('change', () => show(select.value));
show(select.value);

// iPads call themselves Macs, but Macs have no touch screen.
const apple = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
if (apple) {
  $('device-note').textContent = 'Android only for now. There is no iPhone or iPad version yet.';
} else if (!/Android/.test(navigator.userAgent)) {
  document.body.classList.add('desktop');
  $('device-note').textContent = 'Free, with no account and no ads. Open this page on your Android phone to install it.';
}
