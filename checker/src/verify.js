// Stops false alerts. A glitch on a store's side can make games look free for a few minutes, so a new game
// is only published once we're sure. Anything we doubt is held until the next check (about 30 minutes later)
// and published then if it's still free. Nothing real is lost, it only arrives one check later.

// More new games than this from one store in one check is suspicious. The normal most is 2.
export const FLOOD = 5;
// A held game must still be free this long after we first doubted it.
export const HOLD_MS = 15 * 60000;

/**
 * Splits newly found games into those we trust and those to hold.
 * `again` looks at the store a second time and returns the ids that are still free.
 * `held` is what we were already doubting: { id: ISO time we first doubted it }.
 */
export async function verify(games, held, again, now) {
  const trusted = [];
  const hold = {};
  const wait = (g, why) => {
    hold[g.id] = held[g.id] ?? now.toISOString();
    console.log(`  held ${g.title}: ${why}`);
  };
  for (const [store, mine] of Object.entries(Object.groupBy(games, (g) => g.store))) {
    const fresh = [];
    for (const g of mine) {
      // Free in two checks far enough apart, so it's real.
      if (held[g.id] && now - new Date(held[g.id]) >= HOLD_MS) trusted.push(g);
      else fresh.push(g);
    }
    if (!fresh.length) continue;
    if (mine.length > FLOOD) {
      for (const g of fresh) wait(g, `${mine.length} new games from ${store} at once`);
      continue;
    }
    let still;
    try {
      still = await again(store);
    } catch (err) {
      for (const g of fresh) wait(g, `the second look failed (${err.message})`);
      continue;
    }
    for (const g of fresh) {
      if (!still.has(g.id)) wait(g, 'gone on the second look');
      // Steam always prints an end date on a real giveaway.
      else if (store === 'steam' && !g.endsAt) wait(g, 'Steam shows no end date');
      else if (held[g.id]) wait(g, 'still waiting for the next check');
      else trusted.push(g);
    }
  }
  return { trusted, hold };
}
