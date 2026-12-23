import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useApp } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { downloadUpdate } from '@/lib/update';
import { CloseIcon } from './icons';
import { Glass, tap } from './ui';

/** "SteamSnag 1.2.0 is out", at the top of the Free screen until it's installed or closed. */
export function UpdateCard() {
  const { update, hideUpdate } = useApp();
  const { label, sub, start } = useUpdateButton();
  if (!update || update.hidden) return null;
  return (
    <Glass style={styles.card}>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>SteamSnag {update.version} is out</Text>
          <Text style={styles.sub} numberOfLines={3}>
            {sub || update.notes || 'Your library and settings stay as they are.'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close the update message"
          hitSlop={14}
          onPress={() => {
            tap();
            hideUpdate();
          }}
          style={({ pressed }) => pressed && { opacity: 0.6 }}>
          <CloseIcon color={C.muted} />
        </Pressable>
      </View>
      <UpdateButton label={label} onPress={start} />
    </Glass>
  );
}

/** The button's label, what to do after pressing it, and the press itself. */
export function useUpdateButton() {
  const { update } = useApp();
  const [state, setState] = useState<'idle' | 'started' | 'failed'>('idle');
  return {
    label: state === 'started' ? 'Download again' : 'Update',
    sub:
      state === 'started'
        ? 'Downloading in your browser. When it finishes, open the file and tap Update.'
        : state === 'failed'
          ? "Couldn't open your browser. You can download it from steamsnag.app."
          : '',
    start: () => {
      if (!update) return;
      tap();
      downloadUpdate(update.version).then(
        () => setState('started'),
        () => setState('failed')
      );
    },
  };
}

export function UpdateButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={8} onPress={onPress} style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, marginTop: 18, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  title: { fontFamily: F.display, fontSize: 16, color: C.text },
  sub: { fontFamily: F.text, fontSize: 13, lineHeight: 19, color: C.muted, marginTop: 4 },
  button: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: C.limeTint, borderWidth: 1, borderColor: C.limeBorder },
  buttonText: { fontFamily: F.textSemi, fontSize: 13, color: C.lime },
});
