import Constants from 'expo-constants';
import { useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheckIcon, ChevronRight, ExternalIcon } from '@/components/icons';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Glass, H1, Label, tap, Toggle } from '@/components/ui';
import { UpdateButton, useUpdateButton } from '@/components/update-card';
import { canUsePush, requestPermission } from '@/lib/notifications';
import { LANGUAGES } from '@/lib/i18n';
import { temporarySources } from '@/lib/live';
import { useApp } from '@/lib/store';
import { C, F, STORE_LONG_NAMES } from '@/lib/theme';
import type { StoreId } from '@/lib/types';
import { APP_VERSION } from '@/lib/update';
import { addWidget, canAddWidgets, WIDGETS } from '@/widgets';

const STORES: StoreId[] = ['steam', 'epic', 'gog'];
// Empty until there is a server; the row stays hidden until then. Set it in app.config.js.
const DISCORD_URL = Constants.expoConfig?.extra?.discordUrl as string | undefined;
const PRIVACY_URL = Constants.expoConfig?.extra?.privacyUrl as string;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, toggleStore, toggleTemporary, regions, update, t } = useApp();
  const updateButton = useUpdateButton();
  const [picking, setPicking] = useState<'region' | 'language' | null>(null);
  const [cantAdd, setCantAdd] = useState(false);
  const region = regions.find((r) => r.id === settings.region) ?? { id: settings.region, name: settings.region.toUpperCase(), currency: '' };

  const toggleAlert = async (key: 'newGameAlerts' | 'endingSoonReminders' | 'addOnAlerts') => {
    const turningOn = !settings[key];
    if (turningOn) await requestPermission(t);
    updateSettings({ [key]: turningOn });
  };

  const sources = temporarySources(t);
  const regionName = (r: { id: string; name: string }) => t.regions[r.id] ?? r.name;
  const languages = [{ id: 'auto' as const, name: t.phoneLanguage }, ...LANGUAGES];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.ground }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: TAB_BAR_SPACE + insets.bottom }}>
      <H1>{t.settings}</H1>

      {update ? (
        <Glass style={[styles.card, { marginTop: 18 }]}>
          <Row title={t.updateOut(update.version)} sub={updateButton.sub || t.youHave(APP_VERSION)}>
            <UpdateButton label={updateButton.label} onPress={updateButton.start} />
          </Row>
        </Glass>
      ) : null}

      <Label style={styles.group}>{t.alerts}</Label>
      <Glass style={styles.card}>
        <Row title={t.newGames} sub={t.newGamesSub} line>
          <Toggle label={t.newGames} value={settings.newGameAlerts} onChange={() => toggleAlert('newGameAlerts')} />
        </Row>
        <Row title={t.endingSoon} sub={t.endingSoonSub} line>
          <Toggle label={t.endingSoon} value={settings.endingSoonReminders} onChange={() => toggleAlert('endingSoonReminders')} />
        </Row>
        <Row title={t.addOns} sub={t.addOnsSettingSub}>
          <Toggle label={t.addOns} value={settings.addOnAlerts} onChange={() => toggleAlert('addOnAlerts')} />
        </Row>
      </Glass>
      {!canUsePush ? <Text style={styles.hint}>{t.expoGoHint}</Text> : null}

      <Label style={styles.group}>{t.storesToWatch}</Label>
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

      <Label style={styles.group}>{t.moreWays}</Label>
      <Glass style={styles.card}>
        {sources.map((s, i) => (
          <Row key={s.id} title={s.title} sub={s.sub} line={i < sources.length - 1}>
            <Toggle label={s.title} value={!!settings.temporary[s.id]} onChange={() => toggleTemporary(s.id)} />
          </Row>
        ))}
      </Glass>
      <Text style={styles.hint}>{t.moreWaysHint}</Text>

      {canAddWidgets ? (
        <>
          <Label style={styles.group}>{t.widgets}</Label>
          <Glass style={styles.card}>
            {WIDGETS.map((w, i) => (
              <Row key={w.name} title={t[w.title]} sub={t[w.sub]} line={i < WIDGETS.length - 1}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.addWidget(t[w.title])}
                  hitSlop={8}
                  onPress={async () => {
                    tap();
                    setCantAdd(!(await addWidget(w.name)));
                  }}
                  style={({ pressed }) => [styles.add, pressed && { opacity: 0.7 }]}>
                  <Text style={styles.addText}>{t.add}</Text>
                </Pressable>
              </Row>
            ))}
          </Glass>
          <Text style={styles.hint}>
            {cantAdd
              ? t.cantAddWidget
              : t.widgetsHint}
          </Text>
        </>
      ) : null}

      <Label style={styles.group}>{t.region}</Label>
      <Picker
        title={`${regionName(region)}${region.currency ? ` · ${region.currency}` : ''}`}
        sub={t.regionSub}
        open={picking === 'region'}
        onToggle={() => setPicking((p) => (p === 'region' ? null : 'region'))}
        options={regions.map((r) => ({ id: r.id, name: `${regionName(r)} · ${r.currency}` }))}
        value={settings.region}
        onPick={(id) => {
          updateSettings({ region: id });
          setPicking(null);
        }}
      />

      <Label style={styles.group}>{t.language}</Label>
      <Picker
        title={languages.find((l) => l.id === settings.language)?.name ?? t.phoneLanguage}
        sub={t.languageSub}
        open={picking === 'language'}
        onToggle={() => setPicking((p) => (p === 'language' ? null : 'language'))}
        options={languages}
        value={settings.language}
        onPick={(id) => {
          updateSettings({ language: id });
          setPicking(null);
        }}
      />

      {DISCORD_URL ? (
        <Glass style={[styles.card, { marginTop: 22 }]}>
          <Pressable
            accessibilityRole="link"
            onPress={() => {
              tap();
              Linking.openURL(DISCORD_URL).catch(() => {});
            }}>
            <Row title={t.discord} sub={t.discordSub}>
              <ExternalIcon color={C.muted} />
            </Row>
          </Pressable>
        </Glass>
      ) : null}

      <Text style={styles.about}>{t.about(APP_VERSION)}</Text>
      <Text style={[styles.about, { marginTop: 4 }]}>{t.countNote}</Text>
      {Platform.OS !== 'web' ? (
        <Text style={styles.aboutLink} onPress={() => Linking.openSettings()}>
          {t.notificationSettings}
        </Text>
      ) : null}
      <Text accessibilityRole="link" style={styles.aboutLink} onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})}>
        {t.privacyPolicy}
      </Text>
      <Text style={[styles.about, { marginTop: 14, lineHeight: 17 }]}>{t.independent}</Text>
    </ScrollView>
  );
}

/** One row that opens into a list to choose from. */
function Picker<Id extends string>(props: {
  title: string;
  sub: string;
  open: boolean;
  onToggle: () => void;
  options: { id: Id; name: string }[];
  value: Id;
  onPick: (id: Id) => void;
}) {
  const { title, sub, open, onToggle, options, value, onPick } = props;
  return (
    <Glass style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          tap();
          onToggle();
        }}>
        <Row title={title} sub={sub} line={open}>
          <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
            <ChevronRight color={C.muted} />
          </View>
        </Row>
      </Pressable>
      {open
        ? options.map((o, i) => (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: o.id === value }}
              onPress={() => {
                tap();
                onPick(o.id);
              }}>
              <Row title={o.name} line={i < options.length - 1}>
                {o.id === value ? <CheckIcon color={C.lime} /> : null}
              </Row>
            </Pressable>
          ))
        : null}
    </Glass>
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
