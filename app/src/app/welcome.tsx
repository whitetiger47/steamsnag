import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BellIcon, Logo, NoAdsIcon, NoUserIcon } from '@/components/icons';
import { Glass, GlossButton } from '@/components/ui';
import { requestPermission } from '@/lib/notifications';
import { useApp } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { finishOnboarding, updateSettings } = useApp();

  const done = async (askForAlerts: boolean) => {
    if (askForAlerts) {
      const granted = await requestPermission();
      if (!granted) updateSettings({ endingSoonReminders: false });
    }
    finishOnboarding();
    router.replace('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <LinearGradient colors={['#1A2410', C.ground]} locations={[0, 0.6]} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 56, paddingBottom: insets.bottom + 24, paddingHorizontal: 28 }}>
        <View style={styles.logoWrap}>
          <View style={[styles.ring, { width: 132, height: 132, borderColor: 'rgba(200,245,96,0.14)' }]} />
          <View style={[styles.ring, { width: 92, height: 92, borderColor: 'rgba(200,245,96,0.24)' }]} />
          <Logo size={72} />
        </View>

        <Text style={styles.brand}>
          Steam<Text style={{ color: C.lime }}>Snag</Text>
        </Text>
        <Text style={styles.h1}>Never miss a free game again</Text>
        <Text style={styles.sub}>We watch Steam, Epic and GOG, and ping you the moment a paid game goes free to keep.</Text>

        <Glass radius={20} style={styles.points}>
          <Point icon={<NoUserIcon color={C.lime} />} text="No account, no email" line />
          <Point icon={<BellIcon color={C.lime} />} text="A reminder before each offer ends" line />
          <Point icon={<NoAdsIcon color={C.lime} />} text="No ads, ever" />
        </Glass>

        <View style={{ flex: 1, minHeight: 32 }} />
        <GlossButton height={54} label="Turn on alerts" onPress={() => done(true)} />
        <Pressable accessibilityRole="button" onPress={() => done(false)} style={styles.later}>
          <Text style={styles.laterText}>Maybe later</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Point({ icon, text, line }: { icon: ReactNode; text: string; line?: boolean }) {
  return (
    <View style={[styles.point, line && { borderBottomWidth: 1, borderBottomColor: C.divider }]}>
      {icon}
      <Text style={styles.pointText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  logoWrap: { height: 132, alignItems: 'center', justifyContent: 'center', marginTop: 16, marginBottom: 36 },
  ring: { position: 'absolute', borderRadius: 999, borderWidth: 1 },
  brand: { fontFamily: F.display, fontSize: 15, color: C.muted, textAlign: 'center', marginBottom: 12 },
  h1: { fontFamily: F.display, fontSize: 34, lineHeight: 38, color: C.text, textAlign: 'center', letterSpacing: -1 },
  sub: { fontFamily: F.text, fontSize: 15, lineHeight: 23, color: C.muted, textAlign: 'center', marginTop: 14, marginHorizontal: 8 },
  points: { paddingHorizontal: 18, paddingVertical: 4, marginTop: 32 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  pointText: { fontFamily: F.text, fontSize: 14, color: C.text },
  later: { alignItems: 'center', paddingVertical: 14, marginTop: 6 },
  laterText: { fontFamily: F.text, fontSize: 14, color: C.muted },
});
