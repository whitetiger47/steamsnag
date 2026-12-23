import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameArt, openStore, shareGame } from '@/components/game';
import { ChevronLeft, ShareIcon } from '@/components/icons';
import { Chip, Glass, GlossButton, H1, Label, tap } from '@/components/ui';
import { addOnLine, isAddOn, PLAN_NAMES } from '@/lib/live';
import { useApp } from '@/lib/store';
import { C, F, STORE_LONG_NAMES, STORE_NAMES } from '@/lib/theme';
import { ago, endLabel, pad2, parts, URGENT_MS, useNow } from '@/lib/time';

export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { feedStatus, findGame, isClaimed, setClaimed, t } = useApp();
  const now = useNow(1000);
  const game = findGame(id);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // Opened from a widget or alert before the games have loaded.
  if (!game && feedStatus === 'loading') {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 80 }]}>
        <ActivityIndicator color={C.lime} />
      </View>
    );
  }

  if (!game) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 80 }]}>
        <H1 style={{ fontSize: 22 }}>{t.offerGone}</H1>
        <Text style={styles.desc}>{t.offerGoneSub}</Text>
        <GlossButton label={t.backToFree} onPress={back} style={{ marginTop: 24, alignSelf: 'stretch' }} />
      </View>
    );
  }

  const claimed = isClaimed(game.id);
  const endsMs = game.endsAt ? new Date(game.endsAt).getTime() - now : null;
  const ended = !!game.endedAt || (endsMs !== null && endsMs <= 0);
  const time = parts(endsMs ?? 0);
  const urgent = endsMs !== null && endsMs < URGENT_MS;
  const store = STORE_NAMES[game.store];
  const temporary = !!game.temporary;
  const pass = !!game.plans;
  const prime = game.store === 'luna';

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 180 + insets.bottom }}>
        <View style={{ height: 300 }}>
          <GameArt game={game} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(10,11,14,0.35)', 'rgba(10,11,14,0)', C.ground]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
        </View>

        <View style={{ paddingHorizontal: 20, marginTop: -28 }}>
          {ended ? (
            <Chip label={t.offerEnded} tone="coral" />
          ) : temporary ? (
            <Chip label={prime ? t.withPrime : t.playable} tone="amber" />
          ) : (
            <Chip label={claimed ? t.claimed : t.freeToKeep} tone="lime" />
          )}
          <H1 style={{ fontSize: 30, marginTop: 10 }}>{game.title}</H1>
          {isAddOn(game) ? <Text style={styles.addOn}>{addOnLine(game, t)}</Text> : null}
          {game.description ? <Text style={styles.desc}>{game.description}</Text> : null}

          {temporary ? (
            <Text style={[styles.desc, { marginTop: 18, color: C.amber }]}>
              {pass ? t.passNote : prime ? t.primeNote : t.weekendNote}
            </Text>
          ) : null}
          {!ended && (!temporary || game.endsAt) ? (
            <>
              <Label style={{ marginTop: 22, marginBottom: 8 }}>{game.endsAt ? t.offerEndsIn : t.offerEnds}</Label>
              {game.endsAt ? (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {[
                    [pad2(time.d), t.days],
                    [pad2(time.h), t.hours],
                    [pad2(time.m), t.min],
                    [pad2(time.s), t.sec],
                  ].map(([v, l]) => (
                    <Glass key={l} radius={14} style={styles.timeBox}>
                      <Text style={[styles.timeNum, urgent && { color: C.coral }]}>{v}</Text>
                      <Text style={styles.timeLabel}>{l}</Text>
                    </Glass>
                  ))}
                </View>
              ) : (
                <Text style={[styles.desc, { marginTop: 0, color: C.amber }]}>{t.noEndDate(store)}</Text>
              )}
            </>
          ) : null}

          <View style={{ marginTop: 14 }}>
            <InfoRow label={game.priceFrom && game.priceFrom !== game.store ? t.usualPriceOn(STORE_NAMES[game.priceFrom]) : t.usualPrice} value={game.originalPrice ? game.originalPrice : t.paidGame} strike={!!game.originalPrice && !temporary} free={!ended && !temporary ? t.free : undefined} />
            {game.endsAt ? <InfoRow label={ended ? t.ended : t.ends} value={ended ? ago(game.endedAt ?? game.endsAt, t) : endLabel(game.endsAt, t)} /> : null}
            {game.plans ? <InfoRow label={t.includedWith} value={game.plans.map((p) => PLAN_NAMES[p]).join(', ')} /> : <InfoRow label={t.store} value={STORE_LONG_NAMES[game.store]} />}
            {game.devices ? <InfoRow label={t.playOn} value={game.devices.length > 1 ? t.pcAndConsole : game.devices[0] === 'pc' ? 'PC' : t.console} /> : null}
            {game.claimedOn ? <InfoRow label={t.claimedOn} value={game.claimedOn} /> : null}
            <InfoRow label={temporary && !prime ? t.yoursToKeep : t.afterClaim} value={temporary && !prime ? t.no : t.yoursForever} last />
          </View>
        </View>
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.back}
        onPress={() => {
          tap();
          back();
        }}
        style={[styles.back, { top: insets.top + 12 }]}>
        <Glass radius={14} style={styles.backInner}>
          <ChevronLeft color={C.text} />
        </Glass>
      </Pressable>
      <View style={[styles.storeTag, { top: insets.top + 12 }]}>
        <Chip label={store} tone="dark" />
        {!ended && !temporary ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.shareGame(game.title)}
            onPress={() => {
              tap();
              shareGame(game.id);
            }}>
            <Glass radius={14} style={styles.backInner}>
              <ShareIcon color={C.text} />
            </Glass>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <LinearGradient colors={['rgba(10,11,14,0)', C.ground]} locations={[0, 0.35]} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <GlossButton
          height={54}
          label={pass ? t.seeOnXbox : temporary && !prime ? t.playOnSteam : ended ? t.viewOn(store) : claimed ? t.openOn(store) : t.snagOn(store)}
          onPress={() => {
            openStore(game);
            if (!ended && !claimed && !temporary) setClaimed(game, true);
          }}
        />
        {!temporary ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tap();
              setClaimed(game, !claimed);
            }}
            style={styles.secondary}>
            <Text style={styles.secondaryText}>{claimed ? t.notClaimed : t.haveIt}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function InfoRow({ label, value, strike, free, last }: { label: string; value: string; strike?: boolean; free?: string; last?: boolean }) {
  return (
    <View style={[styles.info, !last && { borderBottomWidth: 1, borderBottomColor: C.divider }]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>
        <Text style={strike ? { textDecorationLine: 'line-through', color: C.muted } : null}>{value}</Text>
        {strike && free ? <Text style={{ color: C.lime }}>  {free}</Text> : null}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, backgroundColor: C.ground, paddingHorizontal: 20, alignItems: 'center' },
  addOn: { fontFamily: F.textMedium, fontSize: 13, color: C.muted, marginTop: 4 },
  desc: { fontFamily: F.text, fontSize: 14, lineHeight: 21, color: C.muted, marginTop: 6 },
  timeBox: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  timeNum: { fontFamily: F.display, fontSize: 24, color: C.amber, fontVariant: ['tabular-nums'] },
  timeLabel: { fontFamily: F.text, fontSize: 11, color: C.muted },
  info: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, gap: 16 },
  infoLabel: { fontFamily: F.text, fontSize: 14, color: C.muted },
  infoValue: { fontFamily: F.text, fontSize: 14, color: C.text, flexShrink: 1, textAlign: 'right' },
  back: { position: 'absolute', left: 20 },
  backInner: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,11,14,0.5)' },
  storeTag: { position: 'absolute', right: 20, height: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 36 },
  secondary: { alignItems: 'center', paddingVertical: 12, marginTop: 4 },
  secondaryText: { fontFamily: F.textMedium, fontSize: 14, color: C.muted },
});
