import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { addOnLine, isAddOn } from '@/lib/live';
import type { Savings } from '@/lib/store';
import { ART, C, F, STORE_NAMES } from '@/lib/theme';
import { formatValue, roughlyLeft, shortDate } from '@/lib/time';
import type { Game } from '@/lib/types';
import { Logo } from './icons';
import { Chip, Wordmark } from './ui';

export const CARD_ASPECT = 4 / 5;
const COVERS = 4;
const COVER_GAP = 8;
const SAVED_PADDING = 24;
type CardRef = Ref<ComponentRef<typeof View>>;

// These cards are saved as pictures, so they use React Native's own Image (expo-image's
// hardware bitmaps can't be drawn into a screenshot on Android) and nothing that animates.
function CardArt({ game, style }: { game: Game; style?: StyleProp<ViewStyle> }) {
  const [a, b, base] = ART[game.store] ?? ART.steam;
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: base }, style]}>
      <LinearGradient colors={[a, b, base]} start={{ x: 0.9, y: 0 }} end={{ x: 0.2, y: 1 }} style={StyleSheet.absoluteFill} />
      {game.image ? <Image source={{ uri: game.image }} style={StyleSheet.absoluteFill} resizeMode="cover" fadeDuration={0} /> : null}
    </View>
  );
}

function Card({ ref, width, children }: { ref: CardRef; width: number; children: ReactNode }) {
  return (
    <View ref={ref} collapsable={false} style={{ width, height: width / CARD_ASPECT, backgroundColor: C.ground, overflow: 'hidden' }}>
      <LinearGradient colors={['#22262E', C.ground]} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

function Brand({ note }: { note: string }) {
  return (
    <View style={styles.brand}>
      <Logo size={34} />
      <View>
        <Wordmark size={16} />
        <Text style={styles.brandNote}>{note}</Text>
      </View>
    </View>
  );
}

export function SavedCard({ ref, width, savings, currency, period }: { ref: CardRef; width: number; savings: Savings; currency: string; period: string }) {
  const { games, cents, unpriced } = savings;
  // Priciest first, so the covers people recognise come up.
  const covers = [...games].sort((a, b) => b.originalCents - a.originalCents).slice(0, COVERS);
  // Exact sizes: Android collapses covers sized with a percentage plus aspectRatio.
  const room = width - SAVED_PADDING * 2;
  const coverWidth = covers.length === 1 ? room : (room - COVER_GAP) / 2;
  const coverSize = { width: coverWidth, height: (coverWidth * 215) / 460, borderRadius: 10 };
  const count = `${games.length} ${games.length === 1 ? 'game' : 'games'}`;
  return (
    <Card ref={ref} width={width}>
      <View style={styles.savedBody}>
        <Text style={styles.lead}>I&apos;ve snagged</Text>
        <Text style={[styles.amount, { fontSize: width * 0.23, lineHeight: width * 0.28 }]} numberOfLines={1} adjustsFontSizeToFit>
          {cents ? formatValue(cents, currency) + (unpriced ? '+' : '') : count}
        </Text>
        <Text style={styles.lead}>{cents ? `of games for free ${period}` : `for free ${period}`}</Text>
        <View style={styles.covers}>
          {covers.map((g) => (
            <CardArt key={g.id} game={g} style={coverSize} />
          ))}
        </View>
        {cents ? (
          <Text style={styles.count}>
            {count}
            {games.length > covers.length ? `, including these ${covers.length}` : ''}
          </Text>
        ) : null}
      </View>
      <Brand note="Free PC games, the moment they drop" />
    </Card>
  );
}

export function DropCard({ ref, width, game, now }: { ref: CardRef; width: number; game: Game; now: number }) {
  const left = game.endsAt ? new Date(game.endsAt).getTime() - now : null;
  return (
    <Card ref={ref} width={width}>
      {/* Steam's banners are 460x215, so this shows them whole. */}
      <CardArt game={game} style={{ height: (width * 215) / 460 }} />
      <View style={styles.dropBody}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Chip label={`Free on ${STORE_NAMES[game.store]}`} tone="lime" />
          <Chip label={left === null ? 'Limited time' : roughlyLeft(left)} tone="amber" />
        </View>
        <Text style={styles.dropTitle} numberOfLines={2} adjustsFontSizeToFit>
          {game.title}
        </Text>
        {isAddOn(game) ? (
          <Text style={styles.addOn} numberOfLines={1}>
            {addOnLine(game)}
          </Text>
        ) : null}
        <View style={styles.priceRow}>
          <Text style={styles.free}>Free</Text>
          {game.originalPrice ? <Text style={styles.was}>{game.originalPrice}</Text> : null}
        </View>
        <Text style={styles.count}>{game.endsAt ? `Claim by ${shortDate(game.endsAt)} and keep it forever` : 'Claim it now and keep it forever'}</Text>
      </View>
      <Brand note="Free PC games, the moment they drop" />
    </Card>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingBottom: 18 },
  brandNote: { fontFamily: F.text, fontSize: 11, color: C.muted, marginTop: 1 },
  savedBody: { flex: 1, paddingHorizontal: SAVED_PADDING, paddingTop: 26 },
  lead: { fontFamily: F.displayMedium, fontSize: 17, color: C.text },
  amount: { fontFamily: F.display, color: C.lime, letterSpacing: -3 },
  covers: { flexDirection: 'row', flexWrap: 'wrap', gap: COVER_GAP, marginTop: 18 },
  count: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 10 },
  dropBody: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  dropTitle: { fontFamily: F.display, fontSize: 22, lineHeight: 27, letterSpacing: -0.5, color: C.text, marginTop: 10 },
  addOn: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 6 },
  free: { fontFamily: F.display, fontSize: 26, color: C.lime },
  was: { fontFamily: F.text, fontSize: 16, color: C.muted, textDecorationLine: 'line-through' },
});
