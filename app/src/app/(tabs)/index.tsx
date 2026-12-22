import { Link } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameRow, HeroCard, MissedRow, openGame, PosterCard } from '@/components/game';
import { ChevronRight, SnagMark } from '@/components/icons';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Glass, H1, Label, Wordmark } from '@/components/ui';
import { useApp } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { ago, formatValue } from '@/lib/time';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { live, temporary, missed, feedStatus, feedSource, refresh, feed, stats } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.ground }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.lime} colors={[C.onLime]} progressBackgroundColor={C.lime} />}>
      <View style={styles.header}>
        <Wordmark />
        <View style={[styles.livePill, live.length === 0 && { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
          <View style={[styles.dot, live.length === 0 && { backgroundColor: C.muted }]} />
          <Text style={[styles.liveText, live.length === 0 && { color: C.muted }]}>{live.length ? 'Live' : 'Watching'}</Text>
        </View>
      </View>

      {feedSource === 'sample' || feedSource === 'cache' ? (
        <Text style={styles.notice}>
          {feedSource === 'sample' ? 'Showing sample games until the live feed is set up.' : 'Offline. Showing the last games we saw.'}
        </Text>
      ) : null}

      {feedStatus === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator color={C.lime} />
        </View>
      ) : feedStatus === 'error' ? (
        <View style={styles.center}>
          <H1 style={{ fontSize: 22, textAlign: 'center' }}>Couldn&apos;t reach the feed</H1>
          <Text style={styles.sub}>Check your connection, then pull down to try again.</Text>
        </View>
      ) : live.length ? (
        <>
          <H1 style={{ marginTop: 22 }}>Free right now</H1>
          <Text style={styles.sub}>
            {live.length} {live.length === 1 ? 'game' : 'games'} you can keep forever
          </Text>
          <View style={{ gap: 12 }}>
            <HeroCard game={live[0]} />
            {live.slice(1).map((g) => (
              <GameRow key={g.id} game={g} />
            ))}
          </View>
        </>
      ) : (
        <EmptyState lastDrop={missed[0]?.title} lastDropWhen={missed[0]?.endedAt} yearCount={stats.year.games.length} yearValue={formatValue(stats.year.cents, stats.currency)} onLastDrop={() => missed[0] && openGame(missed[0].id)} />
      )}

      {temporary.length > 0 && feedStatus === 'ready' ? (
        <View style={{ marginTop: 26 }}>
          <H1 style={{ fontSize: 20 }}>Playable for now</H1>
          <Text style={[styles.sub, { marginBottom: 14 }]}>Not yours to keep</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rail} contentContainerStyle={styles.railBody}>
            {temporary.slice(0, 12).map((g) => (
              <PosterCard key={g.id} game={g} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {live.length > 0 && missed.length > 0 ? (
        <View style={{ marginTop: 22 }}>
          <View style={styles.sectionHead}>
            <Label style={{ fontSize: 13 }}>Recently missed</Label>
            <Link href="/library" style={styles.seeAll}>
              See all
            </Link>
          </View>
          {missed.slice(0, 3).map((g, i, arr) => (
            <MissedRow key={g.id} game={g} last={i === arr.length - 1} />
          ))}
        </View>
      ) : null}

      {feed && feedSource === 'network' ? <Text style={styles.updated}>Checked by SteamSnag · updated {ago(feed.updatedAt)}</Text> : null}
    </ScrollView>
  );
}

function EmptyState(props: { lastDrop?: string; lastDropWhen?: string; yearCount: number; yearValue: string; onLastDrop: () => void }) {
  return (
    <View>
      <View style={styles.radar}>
        <View style={[styles.ring, { width: 220, height: 220, borderColor: 'rgba(200,245,96,0.08)' }]} />
        <View style={[styles.ring, { width: 156, height: 156, borderColor: 'rgba(200,245,96,0.14)' }]} />
        <View style={[styles.ring, { width: 92, height: 92, borderColor: 'rgba(200,245,96,0.22)' }]} />
        <Glass radius={20} style={styles.radarCore}>
          <SnagMark size={28} color={C.lime} />
        </Glass>
      </View>
      <H1 style={{ fontSize: 24, textAlign: 'center' }}>Nothing free right now</H1>
      <Text style={[styles.sub, { textAlign: 'center', marginHorizontal: 24, fontSize: 15, lineHeight: 23 }]}>
        We&apos;ll ping you the second a paid game drops to free.
      </Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <Glass style={styles.stat}>
          <Text style={[styles.statNum, { color: C.lime }]}>{props.yearCount}</Text>
          <Text style={styles.statLabel}>Games snagged this year</Text>
        </Glass>
        <Glass style={styles.stat}>
          <Text style={styles.statNum}>{props.yearValue}</Text>
          <Text style={styles.statLabel}>Worth of games, free</Text>
        </Glass>
      </View>
      {props.lastDrop ? (
        <Pressable onPress={props.onLastDrop} accessibilityRole="button">
          <Glass style={styles.lastDrop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.statLabel}>Last drop</Text>
              <Text style={styles.lastDropText} numberOfLines={1}>
                {props.lastDrop}
                {props.lastDropWhen ? ` · ${ago(props.lastDropWhen)}` : ''}
              </Text>
            </View>
            <ChevronRight color={C.muted} />
          </Glass>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(200,245,96,0.1)' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.lime },
  liveText: { fontFamily: F.textMedium, fontSize: 12, color: C.lime },
  notice: { fontFamily: F.text, fontSize: 12, color: C.amber, marginTop: 12 },
  sub: { fontFamily: F.text, fontSize: 14, color: C.muted, marginTop: 4, marginBottom: 18 },
  center: { paddingVertical: 120, alignItems: 'center', gap: 8 },
  rail: { marginHorizontal: -20 },
  railBody: { paddingHorizontal: 20, gap: 12 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  seeAll: { fontFamily: F.textMedium, fontSize: 13, color: C.lime },
  updated: { fontFamily: F.text, fontSize: 11, color: C.faint, textAlign: 'center', marginTop: 20 },
  radar: { height: 220, marginTop: 48, marginBottom: 28, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderRadius: 999, borderWidth: 1 },
  radarCore: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  stat: { flex: 1, padding: 16 },
  statNum: { fontFamily: F.display, fontSize: 26, color: C.text },
  statLabel: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 2 },
  lastDrop: { flexDirection: 'row', alignItems: 'center', padding: 14, paddingHorizontal: 16, marginTop: 10 },
  lastDropText: { fontFamily: F.textMedium, fontSize: 14, color: C.text, marginTop: 2 },
});
