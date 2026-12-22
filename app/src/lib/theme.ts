// "Obsidian glass": the SteamSnag design tokens.
export const C = {
  ground: '#0A0B0E',
  graphite: '#15171C',
  text: '#F4F5F7',
  muted: '#A1A6AE',
  faint: '#6F757C',
  lime: '#C8F560',
  limeTop: '#DBFF8A',
  limeBottom: '#B4E64A',
  onLime: '#0E1503',
  amber: '#FFC66B',
  coral: '#FF8A7A',
  hairline: 'rgba(255,255,255,0.08)',
  divider: 'rgba(255,255,255,0.06)',
  glassTop: 'rgba(255,255,255,0.075)',
  glassBottom: 'rgba(255,255,255,0.025)',
  highlight: 'rgba(255,255,255,0.08)',
  limeTint: 'rgba(200,245,96,0.12)',
  limeBorder: 'rgba(200,245,96,0.35)',
  amberTint: 'rgba(255,198,107,0.12)',
  coralTint: 'rgba(255,138,122,0.13)',
} as const;

export const F = {
  display: 'Sora_600SemiBold',
  displayMedium: 'Sora_500Medium',
  text: 'Inter_400Regular',
  textMedium: 'Inter_500Medium',
  textSemi: 'Inter_600SemiBold',
} as const;

export const R = { sm: 11, md: 14, lg: 18, xl: 22, pill: 999 } as const;

export const STORE_NAMES: Record<string, string> = { steam: 'Steam', epic: 'Epic', gog: 'GOG', gamepass: 'Game Pass' };
export const STORE_LONG_NAMES: Record<string, string> = { steam: 'Steam', epic: 'Epic Games Store', gog: 'GOG', gamepass: 'PC Game Pass' };

// The opt-in, play-for-now sources, as Settings and onboarding describe them.
export const TEMPORARY = [
  { id: 'steam', title: 'Steam free weekends', sub: 'Play for a few days, then buy it or lose it' },
  { id: 'gamepass', title: 'New on PC Game Pass', sub: 'Needs a paid membership' },
] as const;

// Fallback art when a game has no image, one palette per store.
export const ART: Record<string, [string, string, string]> = {
  steam: ['#5B7CFA', '#1FD1A5', '#10131C'],
  epic: ['#A89BFF', '#38307A', '#100F1C'],
  gog: ['#C77DFF', '#5A2A82', '#140E1F'],
  gamepass: ['#4FC36A', '#14532D', '#0C1A11'],
};
