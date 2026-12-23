import { useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheckIcon, ChevronRight } from '@/components/icons';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Glass, H1, Label, tap, Toggle } from '@/components/ui';
import { UpdateButton, useUpdateButton } from '@/components/update-card';
import { canUsePush, requestPermission } from '@/lib/notifications';
import { useApp } from '@/lib/store';
import { C, F, STORE_LONG_NAMES, TEMPORARY } from '@/lib/theme';
import type { StoreId } from '@/lib/types';
import { APP_VERSION } from '@/lib/update';
import { addWidget, canAddWidgets, WIDGETS } from '@/widgets';

const STORES: StoreId[] = ['steam', 'epic', 'gog'];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, toggleStore, toggleTemporary, regions, update } = useApp();
  const updateButton = useUpdateButton();
  const [pickRegion, setPickRegion] = useState(false);
  const [cantAdd, setCantAdd] = useState(false);
  const region = regions.find((r) => r.id === settings.region) ?? { id: settings.region, name: settings.region.toUpperCase(), currency: '' };

  const toggleAlert = async (key: 'newGameAlerts' | 'endingSoonReminders' | 'addOnAlerts') => {
    const turningOn = !settings[key];
    if (turningOn) await requestPermission();
    updateSettings({ [key]: turningOn });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.ground }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: TAB_BAR_SPACE + insets.bottom }}>
      <H1>Settings</H1>

      {update ? (
        <Glass style={[styles.card, { marginTop: 18 }]}>
          <Row title={`SteamSnag ${update.version} is out`} sub={updateButton.sub || `You have ${APP_VERSION}`}>
            <UpdateButton label={updateButton.label} onPress={updateButton.start} />
          </Row>
        </Glass>
      ) : null}

      <Label style={styles.group}>Alerts</Label>
      <Glass style={styles.card}>
        <Row title="New free games" sub="The moment one drops" line>
          <Toggle label="New free games" value={settings.newGameAlerts} onChange={() => toggleAlert('newGameAlerts')} />
        </Row>
        <Row title="Ending soon" sub="3 hours before an unclaimed offer ends" line>
          <Toggle label="Ending soon" value={settings.endingSoonReminders} onChange={() => toggleAlert('endingSoonReminders')} />
        </Row>
        <Row title="Free add-ons" sub="Extras that need the base game">
          <Toggle label="Free add-ons" value={settings.addOnAlerts} onChange={() => toggleAlert('addOnAlerts')} />
        </Row>
      </Glass>
      {!canUsePush ? <Text style={styles.hint}>New-game alerts need the installed SteamSnag app on Android, not Expo Go.</Text> : null}

      <Label style={styles.group}>Stores to watch</Label>
      <Glass style={styles.card}>
        {STORES.map((s, i) => (
          <Row
            key={s}
            title={STORE_LONG_NAMES[s]}
            line={i < STORES.length - 1}
            lead={
              <View style={styles.mono}>
                <Text style={styles.monoText}>{STORE_LONG_NAMES[s][0]}</Text>
              </View>
            }>
            <Toggle label={STORE_LONG_NAMES[s]} value={settings.stores[s]} onChange={() => toggleStore(s)} />
          </Row>
        ))}
      </Glass>

      <Label style={styles.group}>Playable for now</Label>
      <Glass style={styles.card}>
        {TEMPORARY.map((t, i) => (
          <Row key={t.id} title={t.title} sub={t.sub} line={i < TEMPORARY.length - 1}>
            <Toggle label={t.title} value={settings.temporary[t.id]} onChange={() => toggleTemporary(t.id)} />
          </Row>
        ))}
      </Glass>
      <Text style={styles.hint}>These aren&apos;t yours to keep, so they stay in their own section and never count as savings.</Text>

      {canAddWidgets ? (
        <>
          <Label style={styles.group}>Home screen widgets</Label>
          <Glass style={styles.card}>
            {WIDGETS.map((w, i) => (
              <Row key={w.name} title={w.title} sub={w.sub} line={i < WIDGETS.length - 1}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Add the ${w.title} widget`}
                  hitSlop={8}
                  onPress={async () => {
                    tap();
                    setCantAdd(!(await addWidget(w.name)));
                  }}
                  style={({ pressed }) => [styles.add, pressed && { opacity: 0.7 }]}>
                  <Text style={styles.addText}>Add</Text>
                </Pressable>
              </Row>
            ))}
          </Glass>
          <Text style={styles.hint}>
            {cantAdd
              ? "Your home screen can't add widgets from here. Hold an empty spot on it, choose Widgets, then SteamSnag."
              : 'They refresh about once an hour. Resize one to fit more games.'}
          </Text>
        </>
      ) : null}

      <Label style={styles.group}>Region</Label>
      <Glass style={styles.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: pickRegion }}
          onPress={() => {
            tap();
            setPickRegion((v) => !v);
          }}>
          <Row title={`${region.name}${region.currency ? ` · ${region.currency}` : ''}`} sub="Free offers can differ by country" line={pickRegion}>
            <View style={{ transform: [{ rotate: pickRegion ? '90deg' : '0deg' }] }}>
              <ChevronRight color={C.muted} />
            </View>
          </Row>
        </Pressable>
        {pickRegion
          ? regions.map((r, i) => (
              <Pressable
                key={r.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: r.id === settings.region }}
                onPress={() => {
                  tap();
                  updateSettings({ region: r.id });
                  setPickRegion(false);
                }}>
                <Row title={`${r.name} · ${r.currency}`} line={i < regions.length - 1}>
                  {r.id === settings.region ? <CheckIcon color={C.lime} /> : null}
                </Row>
              </Pressable>
            ))
          : null}
      </Glass>

      <Text style={styles.about}>SteamSnag {APP_VERSION} · No account, no ads</Text>
      <Text style={[styles.about, { marginTop: 4 }]}>Opening the app adds one anonymous visit to today&apos;s count.</Text>
      {Platform.OS !== 'web' ? (
        <Text style={styles.aboutLink} onPress={() => Linking.openSettings()}>
          Notification settings
        </Text>
      ) : null}
    </ScrollView>
  );
}

function Row({ title, sub, children, line, lead }: { title: string; sub?: string; children?: ReactNode; line?: boolean; lead?: ReactNode }) {
  return (
    <View style={[styles.row, line && styles.rowLine]}>
      {lead}
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: 22, marginBottom: 8, marginLeft: 4 },
  card: { paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, minHeight: 56 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: C.divider },
  rowTitle: { fontFamily: F.text, fontSize: 15, color: C.text },
  rowSub: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 2 },
  mono: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  monoText: { fontFamily: F.display, fontSize: 13, color: C.text },
  add: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: C.limeTint, borderWidth: 1, borderColor: C.limeBorder },
  addText: { fontFamily: F.textSemi, fontSize: 13, color: C.lime },
  hint: { fontFamily: F.text, fontSize: 12, color: C.muted, marginTop: 8, marginHorizontal: 4, lineHeight: 17 },
  about: { fontFamily: F.text, fontSize: 12, color: C.muted, textAlign: 'center', marginTop: 24 },
  aboutLink: { fontFamily: F.textMedium, fontSize: 12, color: C.lime, textAlign: 'center', marginTop: 8, padding: 6 },
});
