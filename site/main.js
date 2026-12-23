// Shows today's free games from the same feed the app reads.
const FEED = 'https://raw.githubusercontent.com/whitetiger47/steamsnag/main/feed';
const STORES = { steam: 'Steam', epic: 'Epic', gog: 'GOG' };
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

function card(game) {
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

  const store = STORES[game.store] ?? game.store;
  const from = el('small', '', game.kind === 'dlc' ? `${store}, for ${game.baseGame?.trim() || 'another game'}` : store);
  if (game.originalPrice) {
    const price = el('s', '', game.originalPrice);
    price.setAttribute('aria-label', `usually ${game.originalPrice}`);
    from.append(', ', price);
  }

  const left = game.endsAt ? new Date(game.endsAt) - Date.now() : null;
  const ends = el('strong', left !== null && left < DAY ? 'urgent' : '', left === null ? 'Limited time' : timeLeft(left));
  link.append(art, el('h3', '', game.title), from, ends);

  const item = el('li');
  item.append(link);
  return item;
}

// "2 games to claim, worth $41.98"
function worth(live, currency) {
  if (!live.length) return '';
  const cents = live.reduce((sum, game) => sum + (game.originalCents ?? NaN), 0);
  const count = `${live.length} ${live.length === 1 ? 'game' : 'games'} to claim`;
  if (!cents || !currency) return count;
  const total = new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'narrowSymbol', trailingZeroDisplay: 'stripIfInteger' }).format(cents / 100);
  return `${count}, worth ${total}`;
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
    const live = feed.live
      .filter((g) => end(g) > Date.now())
      .sort((a, b) => (end(a) === end(b) ? 0 : end(a) - end(b)));
    const games = live.filter((g) => g.kind !== 'dlc');
    const addOns = live.filter((g) => g.kind === 'dlc');
    $('games').replaceChildren(...games.map(card));
    $('none').hidden = games.length > 0;
    $('addon-list').replaceChildren(...addOns.map(card));
    $('addons').hidden = !addOns.length;
    $('worth').textContent = worth(games, feed.currency);
    hang(live, feed.recent ?? []);
    $('status').textContent = checked(live);
  } catch {
    if (request !== latest) return;
    $('games').replaceChildren();
    $('none').hidden = $('addons').hidden = true;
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
