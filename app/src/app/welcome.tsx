import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BellIcon, CheckIcon, ChevronLeft, Logo, NoAdsIcon, NoUserIcon } from '@/components/icons';
import { Glass, GlossButton, tap, Toggle } from '@/components/ui';
import { requestPermission } from '@/lib/notifications';
import { ALL_REGIONS, guessRegion } from '@/lib/region';
import { useApp } from '@/lib/store';
import { C, F, STORE_LONG_NAMES, TEMPORARY } from '@/lib/theme';
import type { StoreId, TemporaryId } from '@/lib/types';

const STORES: StoreId[] = ['steam', 'epic', 'gog'];
const STEPS = 4;

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { finishOnboarding, updateSettings, regions: liveRegions } = useApp();
  const regions = liveRegions.length ? liveRegions : ALL_REGIONS;

  const [step, setStep] = useState(0);
  const [region, setRegion] = useState(() => guessRegion());
  const [stores, setStores] = useState<Record<StoreId, boolean>>({ steam: true, epic: true, gog: true });
  const [temporary, setTemporary] = useState<Record<TemporaryId, boolean>>({ steam: false, gamepass: false });
  const noStores = !STORES.some((s) => stores[s]);

  const done = async (askForAlerts: boolean) => {
    updateSettings({ region, stores, temporary });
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
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, paddingHorizontal: 28 }}>
        <View style={styles.top}>
          {step > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              hitSlop={12}
              onPress={() => {
                tap();
                setStep(step - 1);
              }}
              style={styles.back}>
              <ChevronLeft color={C.text} />
            </Pressable>
          ) : (
            <View style={styles.back} />
          )}
          <View style={styles.dots} accessibilityLabel={`Step ${step + 1} of ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View key={i} style={[styles.dot, i === step && styles.dotOn]} />
            ))}
          </View>
          <View style={styles.back} />
        </View>

        {step === 0 ? (
          <>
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
            <GlossButton height={54} label="Get started" onPress={() => setStep(1)} />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Text style={styles.h2}>Where do you play?</Text>
            <Text style={styles.sub2}>Prices are shown in your currency. We picked this from your phone&apos;s settings.</Text>
            <Glass radius={20} style={styles.list}>
              {regions.map((r, i) => (
                <Pressable
                  key={r.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: r.id === region }}
                  onPress={() => {
                    tap();
                    setRegion(r.id);
                  }}
                  style={[styles.row, i < regions.length - 1 && styles.rowLine]}>
                  <Text style={[styles.rowTitle, r.id === region && { color: C.lime }]}>{r.name}</Text>
                  <Text style={styles.rowMeta}>{r.currency}</Text>
                  <View style={styles.checkSlot}>{r.id === region ? <CheckIcon color={C.lime} /> : null}</View>
                </Pressable>
              ))}
            </Glass>
            <View style={{ flex: 1, minHeight: 32 }} />
            <GlossButton height={54} label="Continue" onPress={() => setStep(2)} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={styles.h2}>Which stores?</Text>
            <Text style={styles.sub2}>You&apos;ll only hear about free games from the stores you pick. You can change this later in Settings.</Text>
            <Glass radius={20} style={styles.list}>
              {STORES.map((s, i) => (
                <View key={s} style={[styles.row, i < STORES.length - 1 && styles.rowLine]}>
                  <View style={styles.mono}>
                    <Text style={styles.monoText}>{STORE_LONG_NAMES[s][0]}</Text>
                  </View>
                  <Text style={styles.rowTitle}>{STORE_LONG_NAMES[s]}</Text>
                  <Toggle label={STORE_LONG_NAMES[s]} value={stores[s]} onChange={() => setStores((v) => ({ ...v, [s]: !v[s] }))} />
                </View>
              ))}
            </Glass>
            {noStores ? <Text style={styles.warn}>Pick at least one store to get alerts.</Text> : null}
            <View style={{ flex: 1, minHeight: 32 }} />
            <GlossButton height={54} label="Continue" onPress={() => (noStores ? undefined : setStep(3))} style={noStores && { opacity: 0.4 }} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text style={styles.h2}>What kind of free?</Text>
            <Text style={styles.sub2}>We always show games you keep forever. Want ones you can only play for a while too?</Text>
            <Glass radius={20} style={styles.list}>
              <View style={[styles.row, styles.rowLine]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kindTitle}>Free to keep</Text>
                  <Text style={styles.kindSub}>Claim it once and it&apos;s yours forever</Text>
                </View>
                <CheckIcon color={C.lime} />
              </View>
              {TEMPORARY.map((t, i) => (
                <View key={t.id} style={[styles.row, i < TEMPORARY.length - 1 && styles.rowLine]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kindTitle}>{t.title}</Text>
                    <Text style={styles.kindSub}>{t.sub}</Text>
                  </View>
                  <Toggle label={t.title} value={temporary[t.id]} onChange={() => setTemporary((v) => ({ ...v, [t.id]: !v[t.id] }))} />
                </View>
              ))}
            </Glass>
            <View style={{ flex: 1, minHeight: 32 }} />
            <GlossButton height={54} label="Turn on alerts" onPress={() => done(true)} />
            <Pressable accessibilityRole="button" onPress={() => done(false)} style={styles.later}>
              <Text style={styles.laterText}>Maybe later</Text>
            </Pressable>
          </>
        ) : null}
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
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 40, marginBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)' },
  dotOn: { width: 20, backgroundColor: C.lime },
  logoWrap: { height: 132, alignItems: 'center', justifyContent: 'center', marginTop: 8, marginBottom: 36 },
  ring: { position: 'absolute', borderRadius: 999, borderWidth: 1 },
  brand: { fontFamily: F.display, fontSize: 15, color: C.muted, textAlign: 'center', marginBottom: 12 },
  h1: { fontFamily: F.display, fontSize: 34, lineHeight: 38, color: C.text, textAlign: 'center', letterSpacing: -1 },
  sub: { fontFamily: F.text, fontSize: 15, lineHeight: 23, color: C.muted, textAlign: 'center', marginTop: 14, marginHorizontal: 8 },
  h2: { fontFamily: F.display, fontSize: 30, lineHeight: 34, color: C.text, letterSpacing: -0.8, marginTop: 8 },
  sub2: { fontFamily: F.text, fontSize: 15, lineHeight: 22, color: C.muted, marginTop: 10 },
  points: { paddingHorizontal: 18, paddingVertical: 4, marginTop: 32 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  pointText: { fontFamily: F.text, fontSize: 14, color: C.text },
  list: { paddingHorizontal: 16, marginTop: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 12 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: C.divider },
  rowTitle: { flex: 1, fontFamily: F.textMedium, fontSize: 15, color: C.text },
  kindTitle: { fontFamily: F.textMedium, fontSize: 15, color: C.text },
  kindSub: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 2 },
  rowMeta: { fontFamily: F.text, fontSize: 13, color: C.muted },
  checkSlot: { width: 20, alignItems: 'center' },
  mono: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  monoText: { fontFamily: F.display, fontSize: 13, color: C.text },
  warn: { fontFamily: F.text, fontSize: 13, color: C.coral, marginTop: 12, marginLeft: 4 },
  later: { alignItems: 'center', paddingVertical: 14, marginTop: 6 },
  laterText: { fontFamily: F.text, fontSize: 14, color: C.muted },
});
