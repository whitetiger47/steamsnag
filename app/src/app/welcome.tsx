import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BellIcon, CheckIcon, ChevronLeft, ChevronRight, Logo, NoAdsIcon, NoUserIcon } from '@/components/icons';
import { Glass, GlossButton, tap, Toggle } from '@/components/ui';
import { requestPermission } from '@/lib/notifications';
import { LANGUAGES, resolveLanguage } from '@/lib/i18n';
import { temporarySources } from '@/lib/live';
import { ALL_REGIONS, guessRegion } from '@/lib/region';
import { useApp } from '@/lib/store';
import { C, F, STORE_LONG_NAMES } from '@/lib/theme';
import type { StoreId, TemporaryId } from '@/lib/types';

const STORES: StoreId[] = ['steam', 'epic', 'gog'];
const STEPS = 4;

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { finishOnboarding, settings, updateSettings, regions: liveRegions, t } = useApp();
  const sources = temporarySources(t);
  const language = resolveLanguage(settings.language);
  const regions = liveRegions.length ? liveRegions : ALL_REGIONS;

  const [step, setStep] = useState(0);
  const [pickLanguage, setPickLanguage] = useState(false);
  const [region, setRegion] = useState(() => guessRegion());
  const [stores, setStores] = useState<Record<StoreId, boolean>>({ steam: true, epic: true, gog: true });
  const [temporary, setTemporary] = useState<Partial<Record<TemporaryId, boolean>>>({});
  const noStores = !STORES.some((s) => stores[s]);

  const done = async (askForAlerts: boolean) => {
    updateSettings({ region, stores, temporary });
    if (askForAlerts) {
      const granted = await requestPermission(t);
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
              accessibilityLabel={t.back}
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
          <View style={styles.dots} accessibilityLabel={t.step(step + 1, STEPS)}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View key={i} style={[styles.dot, i === step && styles.dotOn]} />
            ))}
          </View>
          <View style={styles.back} />
        </View>

        {step === 0 ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.language}
              accessibilityState={{ expanded: pickLanguage }}
              hitSlop={10}
              onPress={() => {
                tap();
                setPickLanguage((v) => !v);
              }}
              style={styles.language}>
              <Text style={styles.languageText}>{LANGUAGES.find((l) => l.id === language)?.name}</Text>
              <View style={{ transform: [{ rotate: pickLanguage ? '-90deg' : '90deg' }] }}>
                <ChevronRight size={14} color={C.muted} />
              </View>
            </Pressable>
            {pickLanguage ? (
              <Glass radius={20} style={[styles.list, { marginTop: 14 }]}>
                {LANGUAGES.map((l, i) => (
                  <Pressable
                    key={l.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: l.id === language }}
                    onPress={() => {
                      tap();
                      updateSettings({ language: l.id });
                      setPickLanguage(false);
                    }}
                    style={[styles.row, i < LANGUAGES.length - 1 && styles.rowLine]}>
                    <Text style={[styles.rowTitle, l.id === language && { color: C.lime }]}>{l.name}</Text>
                    <View style={styles.checkSlot}>{l.id === language ? <CheckIcon color={C.lime} /> : null}</View>
                  </Pressable>
                ))}
              </Glass>
            ) : null}
            <View style={styles.logoWrap}>
              <View style={[styles.ring, { width: 132, height: 132, borderColor: 'rgba(200,245,96,0.14)' }]} />
              <View style={[styles.ring, { width: 92, height: 92, borderColor: 'rgba(200,245,96,0.24)' }]} />
              <Logo size={72} />
            </View>
            <Text style={styles.brand}>
              Steam<Text style={{ color: C.lime }}>Snag</Text>
            </Text>
            <Text style={[styles.h1, { fontFamily: t.headingFont }]}>{t.neverMiss}</Text>
            <Text style={styles.sub}>{t.welcomeSub}</Text>
            <Glass radius={20} style={styles.points}>
              <Point icon={<NoUserIcon color={C.lime} />} text={t.noAccount} line />
              <Point icon={<BellIcon color={C.lime} />} text={t.reminderBefore} line />
              <Point icon={<NoAdsIcon color={C.lime} />} text={t.noAds} />
            </Glass>
            <View style={{ flex: 1, minHeight: 32 }} />
            <GlossButton height={54} label={t.getStarted} onPress={() => setStep(1)} />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Text style={[styles.h2, { fontFamily: t.headingFont }]}>{t.whereDoYouPlay}</Text>
            <Text style={styles.sub2}>{t.whereSub}</Text>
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
                  <Text style={[styles.rowTitle, r.id === region && { color: C.lime }]}>{t.regions[r.id] ?? r.name}</Text>
                  <Text style={styles.rowMeta}>{r.currency}</Text>
                  <View style={styles.checkSlot}>{r.id === region ? <CheckIcon color={C.lime} /> : null}</View>
                </Pressable>
              ))}
            </Glass>
            <View style={{ flex: 1, minHeight: 32 }} />
            <GlossButton height={54} label={t.continue} onPress={() => setStep(2)} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={[styles.h2, { fontFamily: t.headingFont }]}>{t.whichStores}</Text>
            <Text style={styles.sub2}>{t.whichStoresSub}</Text>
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
            {noStores ? <Text style={styles.warn}>{t.pickOne}</Text> : null}
            <View style={{ flex: 1, minHeight: 32 }} />
            <GlossButton height={54} label={t.continue} onPress={() => (noStores ? undefined : setStep(3))} style={noStores && { opacity: 0.4 }} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text style={[styles.h2, { fontFamily: t.headingFont }]}>{t.whatKind}</Text>
            <Text style={styles.sub2}>{t.whatKindSub}</Text>
            <Glass radius={20} style={styles.list}>
              <View style={[styles.row, styles.rowLine]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kindTitle}>{t.freeToKeep}</Text>
                  <Text style={styles.kindSub}>{t.freeToKeepSub}</Text>
                </View>
                <CheckIcon color={C.lime} />
              </View>
              {sources.map((s, i) => (
                <View key={s.id} style={[styles.row, i < sources.length - 1 && styles.rowLine]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kindTitle}>{s.title}</Text>
                    <Text style={styles.kindSub}>{s.sub}</Text>
                  </View>
                  <Toggle label={s.title} value={!!temporary[s.id]} onChange={() => setTemporary((v) => ({ ...v, [s.id]: !v[s.id] }))} />
                </View>
              ))}
            </Glass>
            <View style={{ flex: 1, minHeight: 32 }} />
            <GlossButton height={54} label={t.turnOnAlerts} onPress={() => done(true)} />
            <Pressable accessibilityRole="button" onPress={() => done(false)} style={styles.later}>
              <Text style={styles.laterText}>{t.maybeLater}</Text>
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
  language: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 6, paddingHorizontal: 14, height: 34, marginTop: -8, borderRadius: 999, borderWidth: 1, borderColor: C.hairline },
  languageText: { fontFamily: F.textMedium, fontSize: 13, color: C.text },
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
