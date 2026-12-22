import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameArt, openGame } from '@/components/game';
import { ShareIcon } from '@/components/icons';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Glass, H1, IconButton, tap } from '@/components/ui';
import { useApp } from '@/lib/store';
import { C, F, STORE_NAMES } from '@/lib/theme';
import { formatValue, shortDate } from '@/lib/time';
import type { Game } from '@/lib/types';

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const { claimed, missed, stats } = useApp();
  const [tab, setTab] = useState<'claimed' | 'missed'>('claimed');
  const items: (Game & { when: string })[] =
    tab === 'claimed'
      ? claimed.map((g) => ({ ...g, when: `Claimed ${shortDate(g.claimedAt)}` }))
      : missed.map((g) => ({ ...g, when: `Ended ${shortDate(g.endedAt ?? g.endsAt ?? g.firstSeen)}` }));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.ground }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: TAB_BAR_SPACE + insets.bottom }}>
      <H1 style={{ marginBottom: 16 }}>Your library</H1>

      <Glass radius={20} style={styles.stats}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.saved} numberOfLines={1} adjustsFontSizeToFit>
            {formatValue(stats.year.cents, stats.currency)}
          </Text>
          <Text style={styles.savedLabel}>of games snagged this year</Text>
          <Text style={styles.savedMeta}>
            {claimed.length} snagged in total · {stats.missedCount} missed
          </Text>
        </View>
        {claimed.length ? (
          <IconButton label="Share what you've saved" onPress={() => router.push('/share')}>
            <ShareIcon color={C.lime} />
          </IconButton>
        ) : null}
      </Glass>

      <Glass radius={14} style={styles.segment}>
        {(['claimed', 'missed'] as const).map((t) => (
          <Pressable
            key={t}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t }}
            onPress={() => {
              tap();
              setTab(t);
            }}
            style={[styles.segBtn, tab === t && styles.segOn]}>
            <Text style={[styles.segText, { color: tab === t ? C.text : C.muted }]}>{t === 'claimed' ? 'Claimed' : 'Missed'}</Text>
          </Pressable>
        ))}
      </Glass>

      {items.length === 0 ? (
        <Text style={styles.empty}>
          {tab === 'claimed'
            ? 'Games you snag show up here. Tap the check on a free game to add it.'
            : "Nothing missed in the last 30 days. Nice."}
        </Text>
      ) : (
        items.map((g, i) => (
          <Pressable
            key={g.id}
            accessibilityRole="button"
            onPress={() => openGame(g.id)}
            style={[styles.row, i < items.length - 1 && styles.rowLine, tab === 'missed' && { opacity: 0.6 }]}>
            <GameArt game={g} style={styles.thumb} radius={12} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.title} numberOfLines={1}>
                {g.title}
              </Text>
              <Text style={styles.meta}>
                {STORE_NAMES[g.store]} · {g.when}
              </Text>
            </View>
            {g.originalPrice ? <Text style={styles.price}>{g.originalPrice}</Text> : null}
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  saved: { fontFamily: F.display, fontSize: 40, lineHeight: 48, letterSpacing: -1.2, color: C.lime },
  savedLabel: { fontFamily: F.textMedium, fontSize: 15, color: C.text },
  savedMeta: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 6 },
  segment: { flexDirection: 'row', gap: 4, padding: 4, marginTop: 16, marginBottom: 6 },
  segBtn: { flex: 1, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: 'rgba(255,255,255,0.1)' },
  segText: { fontFamily: F.textMedium, fontSize: 14 },
  empty: { fontFamily: F.text, fontSize: 14, color: C.muted, textAlign: 'center', marginTop: 48, marginHorizontal: 24, lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: C.divider },
  thumb: { width: 48, height: 48 },
  title: { fontFamily: F.display, fontSize: 15, color: C.text },
  meta: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 3 },
  price: { fontFamily: F.text, fontSize: 13, color: C.muted, textDecorationLine: 'line-through' },
});
