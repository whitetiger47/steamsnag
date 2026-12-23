import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { addOnLine, addOnName } from '@/lib/live';
import { useApp, useT } from '@/lib/store';
import { ART, C, F, R, STORE_NAMES } from '@/lib/theme';
import { ago, countdown, roughlyLeft, URGENT_MS, useNow } from '@/lib/time';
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
export function CountdownChip({ game, short }: { game: Game; short?: boolean }) {
  const t = useT();
  const now = useNow(1000);
  if (!game.endsAt) return <Chip label={t.limitedTime} tone="amber" />;
  const left = new Date(game.endsAt).getTime() - now;
  if (left <= 0) return <Chip label={t.ended} tone="coral" />;
  const time = countdown(left, t);
  return left < URGENT_MS ? <Chip label={t.timeLeft(time)} tone="coral" /> : <Chip label={short ? time : t.endsIn(time)} tone="amber" />;
}

export function HeroCard({ game }: { game: Game }) {
  const { isClaimed, setClaimed, t } = useApp();
  const claimed = isClaimed(game.id);
  return (
    <Glass radius={R.xl} style={{ opacity: claimed ? 0.55 : 1 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.gameDetails(game.title)} onPress={() => openGame(game.id)}>
        <GameArt game={game} style={{ height: 172 }} />
        <View style={styles.storeChip}>
          <Chip label={STORE_NAMES[game.store]} tone="dark" />
        </View>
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
          <Text style={styles.meta}>{t.keepForever}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <GlossButton
            label={claimed ? t.openStorePage : t.snagIt}
            // Android draws a faded button's shadow as a dark box.
            style={[{ flex: 1 }, claimed && { elevation: 0, shadowOpacity: 0 }]}
            onPress={() => {
              openStore(game);
              if (!claimed) setClaimed(game, true);
            }}
          />
          <IconButton label={t.shareGame(game.title)} onPress={() => shareGame(game.id)}>
            <ShareIcon color={C.muted} />
          </IconButton>
          <ClaimToggle claimed={claimed} onPress={() => setClaimed(game, !claimed)} />
        </View>
      </View>
    </Glass>
  );
}

export function GameRow({ game }: { game: Game }) {
  const { isClaimed, t } = useApp();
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
            {claimed ? ` · ${t.claimed}` : ''}
          </Text>
          <CountdownChip game={game} short />
        </View>
        <ChevronRight color={C.muted} />
      </Glass>
    </Pressable>
  );
}

// Half-width cover for the grid that shows up when several games are free at once.
export function GameTile({ game, width }: { game: Game; width: number }) {
  const { isClaimed, t } = useApp();
  const claimed = isClaimed(game.id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t.gameDetails(game.title)}, ${STORE_NAMES[game.store]}${claimed ? `, ${t.claimed}` : ''}`}
      onPress={() => openGame(game.id)}
      style={({ pressed }) => [{ width, opacity: claimed ? 0.55 : pressed ? 0.85 : 1 }]}>
      <View>
        <GameArt game={{ ...game, image: game.poster ?? game.image }} style={[styles.tile, { height: width * 1.4 }]} radius={R.lg} />
        <View style={styles.tileChip}>
          <Chip label={STORE_NAMES[game.store]} tone="dark" />
        </View>
      </View>
      <Text style={styles.tileTitle} numberOfLines={2}>
        {game.title}
      </Text>
      <Text style={[styles.rowMeta, { marginTop: 2 }]} numberOfLines={1}>
        {claimed ? t.claimed : null}
        {claimed && game.originalPrice ? ' · ' : ''}
        {game.originalPrice ? <Text style={{ textDecorationLine: 'line-through' }}>{game.originalPrice}</Text> : null}
      </Text>
      {claimed ? null : <CountdownChip game={game} short />}
    </Pressable>
  );
}

// Leads with the base game, because that's how people tell if an add-on is any use to them.
export function AddOnRow({ game, last }: { game: Game; last?: boolean }) {
  const { isClaimed, t } = useApp();
  const now = useNow(60000);
  const claimed = isClaimed(game.id);
  const left = game.endsAt ? new Date(game.endsAt).getTime() - now : null;
  const time = left === null ? t.limitedTime : left <= 0 ? t.ended : roughlyLeft(left, t);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${game.title}, ${addOnLine(game, t)}, ${claimed ? t.claimed : time}`}
      onPress={() => openGame(game.id)}
      style={({ pressed }) => [styles.addOn, !last && { borderBottomWidth: 1, borderBottomColor: C.divider }, (claimed || pressed) && { opacity: 0.55 }]}>
      <GameArt game={game} style={styles.addOnThumb} radius={12} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.addOnFor} numberOfLines={1}>
          {game.baseGame ? t.forGame(game.baseGame.trim()) : game.title}
        </Text>
        <Text style={styles.addOnName} numberOfLines={1}>
          {game.baseGame ? addOnName(game) : t.needsBase}
        </Text>
        <Text style={styles.addOnMeta} numberOfLines={1}>
          {STORE_NAMES[game.store]}
          {game.originalPrice ? ' · ' : ''}
          {game.originalPrice ? <Text style={{ textDecorationLine: 'line-through' }}>{game.originalPrice}</Text> : null}
        </Text>
      </View>
      <Text style={[styles.addOnTime, { color: claimed ? C.muted : left !== null && left < URGENT_MS ? C.coral : C.amber }]}>{claimed ? t.claimed : time}</Text>
    </Pressable>
  );
}

// A tall cover for the games to play for now or with a membership.
export function PosterCard({ game, width = 124 }: { game: Game; width?: number }) {
  const t = useT();
  const now = useNow(60000);
  const consoleOnly = game.devices && !game.devices.includes('pc');
  const meta = game.endsAt ? roughlyLeft(new Date(game.endsAt).getTime() - now, t) : `${STORE_NAMES[game.store]}${consoleOnly ? ` · ${t.console}` : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={game.store === 'luna' ? `${game.title}, ${t.withPrime}` : t.playableOn(game.title, STORE_NAMES[game.store])}
      onPress={() => openGame(game.id)}
      style={({ pressed }) => [{ width }, pressed && { opacity: 0.85 }]}>
      <GameArt game={{ ...game, image: game.poster ?? game.image }} style={[styles.poster, { width, height: width * 1.5 }]} radius={R.md} />
      <Text style={styles.posterTitle} numberOfLines={2}>
        {game.title}
      </Text>
      <Text style={styles.posterMeta} numberOfLines={1}>
        {meta}
      </Text>
    </Pressable>
  );
}

export function MissedRow({ game, last }: { game: Game; last?: boolean }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openGame(game.id)}
      style={[styles.missed, !last && { borderBottomWidth: 1, borderBottomColor: C.divider }]}>
      <Text style={styles.missedTitle} numberOfLines={1}>
        {game.title}
      </Text>
      <Text style={styles.missedWhen}>{t.endedAgo(ago(game.endedAt ?? game.endsAt ?? game.firstSeen, t))}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  storeChip: { position: 'absolute', left: 14, top: 14 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  heroTitle: { flex: 1, fontFamily: F.display, fontSize: 20, color: C.text, letterSpacing: -0.4 },
  strike: { fontFamily: F.text, fontSize: 13, color: C.muted, textDecorationLine: 'line-through' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, marginBottom: 14 },
  meta: { fontFamily: F.text, fontSize: 12, color: C.muted, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12 },
  thumb: { width: 60, height: 60 },
  rowTitle: { fontFamily: F.display, fontSize: 15, color: C.text },
  rowMeta: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 3, marginBottom: 6 },
  addOn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  addOnThumb: { width: 52, height: 52 },
  addOnFor: { fontFamily: F.textMedium, fontSize: 14, color: C.text },
  addOnName: { fontFamily: F.text, fontSize: 13, color: C.muted, marginTop: 2 },
  addOnMeta: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 2 },
  addOnTime: { fontFamily: F.textMedium, fontSize: 12 },
  tile: { borderWidth: 1, borderColor: C.hairline },
  tileChip: { position: 'absolute', left: 10, top: 10 },
  tileTitle: { fontFamily: F.display, fontSize: 14, lineHeight: 19, color: C.text, marginTop: 10 },
  poster: { borderWidth: 1, borderColor: C.hairline },
  posterTitle: { fontFamily: F.textMedium, fontSize: 13, lineHeight: 17, color: C.text, marginTop: 8 },
  posterMeta: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 2 },
  missed: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, gap: 12 },
  missedTitle: { flex: 1, fontFamily: F.text, fontSize: 14, color: C.muted },
  missedWhen: { fontFamily: F.text, fontSize: 12, color: C.muted },
});
