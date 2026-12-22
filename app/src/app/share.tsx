import Constants from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronLeft, ShareIcon } from '@/components/icons';
import { CARD_ASPECT, DropCard, SavedCard } from '@/components/share-card';
import { Glass, GlossButton, H1, IconButton, tap } from '@/components/ui';
import { shareCard, type ShareResult } from '@/lib/share';
import { useApp } from '@/lib/store';
import { C, F, STORE_NAMES } from '@/lib/theme';
import { formatValue, shortDate, useNow } from '@/lib/time';
import type { Game } from '@/lib/types';

const APP_URL = Constants.expoConfig?.extra?.shareUrl as string;

function dropMessage(game: Game) {
  const until = game.endsAt ? ` until ${shortDate(game.endsAt)}` : ' for a limited time';
  const usual = game.originalPrice ? ` (usually ${game.originalPrice})` : '';
  return `${game.title} is free to keep on ${STORE_NAMES[game.store]}${until}${usual}.\n${game.url}\n\nSpotted with SteamSnag: ${APP_URL}`;
}

// /share shows what you've saved; /share?id=<game> shows one free game.
export default function ShareScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const { findGame, stats } = useApp();
  const now = useNow(60000);
  const card = useRef<ComponentRef<typeof View>>(null);
  const [allTime, setAllTime] = useState(stats.year.games.length === 0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ShareResult | null>(null);

  const game = id ? findGame(id) : undefined;
  const year = new Date(now).getFullYear();
  const savings = allTime ? stats.allTime : stats.year;
  // Leave room for the header, picker and button on short phones.
  const width = Math.max(260, Math.min(window.width - 40, 400, (window.height - insets.top - insets.bottom - 270) * CARD_ASPECT));

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const period = allTime ? 'so far' : `in ${year}`;
  const nothing = id ? !game || !!game.temporary : savings.games.length === 0;

  const share = async () => {
    if (busy) return;
    const total = savings.cents ? `${formatValue(savings.cents, stats.currency)} of games` : `${savings.games.length} games`;
    const message = game ? dropMessage(game) : `I've snagged ${total} for free ${period} with SteamSnag.\n${APP_URL}`;
    setBusy(true);
    setResult(null);
    setResult(await shareCard(card, CARD_ASPECT, message));
    setBusy(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.ground }}
      contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 20 }}>
      <View style={styles.header}>
        <IconButton label="Back" size={44} onPress={back}>
          <ChevronLeft color={C.text} />
        </IconButton>
        <H1 style={{ fontSize: 20 }}>{id ? 'Share this drop' : 'Share your savings'}</H1>
      </View>

      {nothing ? (
        <Text style={styles.note}>{id ? 'This offer is gone, so there is nothing to share.' : 'Snag a free game first, then share what you saved.'}</Text>
      ) : (
        <>
          <View style={styles.stage}>
            <View style={styles.frame}>
              {game ? (
                <DropCard ref={card} width={width} game={game} now={now} />
              ) : (
                <SavedCard ref={card} width={width} savings={savings} currency={stats.currency} period={period} />
              )}
            </View>
            {!id && stats.year.games.length > 0 && stats.allTime.games.length > stats.year.games.length ? (
              <Glass radius={14} style={styles.segment}>
                {[false, true].map((all) => (
                  <Pressable
                    key={String(all)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: allTime === all }}
                    onPress={() => {
                      tap();
                      setAllTime(all);
                    }}
                    style={[styles.segBtn, allTime === all && styles.segOn]}>
                    <Text style={[styles.segText, allTime === all && { color: C.text }]}>{all ? 'All time' : year}</Text>
                  </Pressable>
                ))}
              </Glass>
            ) : null}
            {!id && savings.cents > 0 && savings.unpriced > 0 ? (
              <Text style={styles.note}>
                {savings.unpriced} {savings.unpriced === 1 ? 'game has' : 'games have'} no price in {stats.currency}, so the real total is higher.
              </Text>
            ) : null}
          </View>
          <GlossButton
            height={54}
            label={busy ? 'Getting it ready…' : 'Share'}
            icon={busy ? null : <ShareIcon size={18} color={C.onLime} strokeWidth={2.4} />}
            onPress={share}
          />
          <Text style={styles.status} accessibilityLiveRegion="polite">
            {result === 'copied' ? 'Copied. Paste it anywhere.' : result === 'failed' ? "Couldn't share that. Try again." : ''}
          </Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stage: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingVertical: 18 },
  frame: { borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: C.hairline },
  segment: { flexDirection: 'row', gap: 4, padding: 4, width: 220 },
  segBtn: { flex: 1, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: 'rgba(255,255,255,0.1)' },
  segText: { fontFamily: F.textMedium, fontSize: 14, color: C.muted },
  note: { fontFamily: F.text, fontSize: 13, lineHeight: 19, color: C.muted, textAlign: 'center' },
  status: { fontFamily: F.text, fontSize: 13, color: C.muted, textAlign: 'center', marginTop: 10, minHeight: 18 },
});
