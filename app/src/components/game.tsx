import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useApp } from '@/lib/store';
import { ART, C, F, R, STORE_NAMES } from '@/lib/theme';
import { ago, countdown, URGENT_MS, useNow } from '@/lib/time';
import type { Game } from '@/lib/types';
import { ChevronRight, ShareIcon } from './icons';
import { Chip, ClaimToggle, Glass, GlossButton, IconButton } from './ui';

export const openGame = (id: string) => router.push({ pathname: '/game/[id]', params: { id } });

export const shareGame = (id: string) => router.push({ pathname: '/share', params: { id } });

export function openStore(game: Game) {
  Linking.openURL(game.url).catch(() => {});
}

export function GameArt({ game, style, radius = 0 }: { game: Game; style?: StyleProp<ViewStyle>; radius?: number }) {
  const [a, b, base] = ART[game.store] ?? ART.steam;
  return (
    <View style={[{ backgroundColor: base, overflow: 'hidden', borderRadius: radius }, style]}>
      <LinearGradient colors={[a, base]} start={{ x: 0.9, y: 0 }} end={{ x: 0.3, y: 0.9 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['transparent', b]} start={{ x: 0.6, y: 0.4 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { opacity: 0.55 }]} />
      {game.image ? (
        <Image source={{ uri: game.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessibilityIgnoresInvertColors />
      ) : null}
    </View>
  );
}

// "Ends in 1d 04h 12m" in amber, coral under a day, "Limited time" when the store gives no end.
export function CountdownChip({ game, prefix = 'Ends in ' }: { game: Game; prefix?: string }) {
  const now = useNow(1000);
  if (!game.endsAt) return <Chip label="Limited time" tone="amber" />;
  const left = new Date(game.endsAt).getTime() - now;
  if (left <= 0) return <Chip label="Ended" tone="coral" />;
  return left < URGENT_MS ? <Chip label={`${countdown(left)} left`} tone="coral" /> : <Chip label={`${prefix}${countdown(left)}`} tone="amber" />;
}

export function priceLine(game: Game) {
  return game.originalPrice;
}

export function HeroCard({ game }: { game: Game }) {
  const { isClaimed, setClaimed } = useApp();
  const claimed = isClaimed(game.id);
  return (
    <Glass radius={R.xl} style={{ opacity: claimed ? 0.55 : 1 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${game.title} details`} onPress={() => openGame(game.id)}>
        <GameArt game={game} style={{ height: 172 }} />
        <View style={styles.storeChip}>
          <Chip label={STORE_NAMES[game.store]} tone="dark" />
        </View>
        {game.kind === 'dlc' ? (
          <View style={styles.kindChip}>
            <Chip label="DLC" tone="dark" />
          </View>
        ) : null}
      </Pressable>
      <View style={{ padding: 16, paddingTop: 14 }}>
        <View style={styles.titleRow}>
          <Text style={styles.heroTitle} numberOfLines={2}>
            {game.title}
          </Text>
          {game.originalPrice ? <Text style={styles.strike}>{game.originalPrice}</Text> : null}
        </View>
        <View style={styles.metaRow}>
          <CountdownChip game={game} />
          <Text style={styles.meta}>{game.kind === 'dlc' && game.baseGame ? `For ${game.baseGame}` : 'Keep forever'}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <GlossButton
            label={claimed ? 'Open store page' : 'Snag it'}
            style={{ flex: 1 }}
            onPress={() => {
              openStore(game);
              if (!claimed) setClaimed(game, true);
            }}
          />
          <IconButton label={`Share ${game.title}`} onPress={() => shareGame(game.id)}>
            <ShareIcon color={C.muted} />
          </IconButton>
          <ClaimToggle claimed={claimed} onPress={() => setClaimed(game, !claimed)} />
        </View>
      </View>
    </Glass>
  );
}

export function GameRow({ game }: { game: Game }) {
  const { isClaimed } = useApp();
  const claimed = isClaimed(game.id);
  return (
    <Pressable accessibilityRole="button" onPress={() => openGame(game.id)} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
      <Glass style={[styles.row, claimed && { opacity: 0.55 }]}>
        <GameArt game={game} style={styles.thumb} radius={14} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {game.title}
          </Text>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {STORE_NAMES[game.store]}
            {game.originalPrice ? ' · ' : ''}
            {game.originalPrice ? <Text style={{ textDecorationLine: 'line-through' }}>{game.originalPrice}</Text> : null}
            {claimed ? ' · Claimed' : ''}
          </Text>
          <CountdownChip game={game} prefix="" />
        </View>
        <ChevronRight color={C.muted} />
      </Glass>
    </Pressable>
  );
}

// A tall cover for the "Playable for now" rail.
export function PosterCard({ game }: { game: Game }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${game.title}, playable for now on ${STORE_NAMES[game.store]}`}
      onPress={() => openGame(game.id)}
      style={({ pressed }) => [{ width: 124 }, pressed && { opacity: 0.85 }]}>
      <GameArt game={{ ...game, image: game.poster ?? game.image }} style={styles.poster} radius={R.md} />
      <Text style={styles.posterTitle} numberOfLines={2}>
        {game.title}
      </Text>
      <Text style={styles.posterMeta}>{STORE_NAMES[game.store]}</Text>
    </Pressable>
  );
}

export function MissedRow({ game, last }: { game: Game; last?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openGame(game.id)}
      style={[styles.missed, !last && { borderBottomWidth: 1, borderBottomColor: C.divider }]}>
      <Text style={styles.missedTitle} numberOfLines={1}>
        {game.title}
      </Text>
      <Text style={styles.missedWhen}>Ended {ago(game.endedAt ?? game.endsAt ?? game.firstSeen)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  storeChip: { position: 'absolute', left: 14, top: 14 },
  kindChip: { position: 'absolute', right: 14, top: 14 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  heroTitle: { flex: 1, fontFamily: F.display, fontSize: 20, color: C.text, letterSpacing: -0.4 },
  strike: { fontFamily: F.text, fontSize: 13, color: C.muted, textDecorationLine: 'line-through' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, marginBottom: 14 },
  meta: { fontFamily: F.text, fontSize: 12, color: C.muted, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12 },
  thumb: { width: 60, height: 60 },
  rowTitle: { fontFamily: F.display, fontSize: 15, color: C.text },
  rowMeta: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 3, marginBottom: 6 },
  poster: { width: 124, height: 186, borderWidth: 1, borderColor: C.hairline },
  posterTitle: { fontFamily: F.textMedium, fontSize: 13, lineHeight: 17, color: C.text, marginTop: 8 },
  posterMeta: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 2 },
  missed: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, gap: 12 },
  missedTitle: { flex: 1, fontFamily: F.text, fontSize: 14, color: C.muted },
  missedWhen: { fontFamily: F.text, fontSize: 12, color: C.muted },
});
