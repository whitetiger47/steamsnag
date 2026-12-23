import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { useT } from '@/lib/store';
import { C, F, R } from '@/lib/theme';
import { CheckIcon } from './icons';

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

// A glass surface: faint white gradient, hairline border and a 1px top highlight.
export function Glass({ children, style, radius = R.lg }: { children?: ReactNode; style?: StyleProp<ViewStyle>; radius?: number }) {
  return (
    <View style={[{ borderRadius: radius, borderWidth: 1, borderColor: C.hairline, overflow: 'hidden' }, style]}>
      <LinearGradient colors={[C.glassTop, C.glassBottom]} style={StyleSheet.absoluteFill} />
      <View style={[styles.highlight, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]} />
      {children}
    </View>
  );
}

export function GlossButton({
  label,
  onPress,
  height = 48,
  style,
  icon,
}: {
  label: string;
  onPress: () => void;
  height?: number;
  style?: StyleProp<ViewStyle>;
  icon?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [styles.glossWrap, { height, borderRadius: height / 3.2, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      <LinearGradient colors={[C.limeTop, C.limeBottom]} style={[StyleSheet.absoluteFill, { borderRadius: height / 3.2 }]} />
      <View style={[styles.glossShine, { borderTopLeftRadius: height / 3.2, borderTopRightRadius: height / 3.2 }]} />
      {icon ? <View>{icon}</View> : null}
      <Text style={[styles.glossLabel, { fontSize: height >= 52 ? 16 : 15 }]}>{label}</Text>
    </Pressable>
  );
}

export function ClaimToggle({ claimed, onPress, size = 48 }: { claimed: boolean; onPress: () => void; size?: number }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={claimed ? t.undoClaimed : t.markClaimed}
      accessibilityState={{ checked: claimed }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.claim,
        { width: size, height: size },
        claimed ? { borderColor: C.limeBorder, backgroundColor: C.limeTint } : null,
        pressed && { opacity: 0.8 },
      ]}>
      <CheckIcon color={claimed ? C.lime : C.muted} strokeWidth={claimed ? 2.6 : 2.2} />
    </Pressable>
  );
}

export function IconButton({ label, onPress, children, size = 48 }: { label: string; onPress: () => void; children: ReactNode; size?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.claim, { width: size, height: size }, pressed && { opacity: 0.8 }]}>
      {children}
    </Pressable>
  );
}

export function Chip({ label, tone = 'glass' }: { label: string; tone?: 'glass' | 'lime' | 'amber' | 'coral' | 'dark' }) {
  const tones = {
    glass: { bg: 'rgba(255,255,255,0.06)', fg: C.text },
    dark: { bg: 'rgba(10,11,14,0.6)', fg: C.text },
    lime: { bg: C.limeTint, fg: C.lime },
    amber: { bg: C.amberTint, fg: C.amber },
    coral: { bg: C.coralTint, fg: C.coral },
  }[tone];
  return (
    <View style={[styles.chip, { backgroundColor: tones.bg }, tone === 'glass' || tone === 'dark' ? styles.chipBorder : null]}>
      <Text style={[styles.chipText, { color: tones.fg }]}>{label}</Text>
    </View>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: () => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        tap();
        onChange();
      }}
      hitSlop={8}
      style={[styles.track, !value && { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
      {value && <LinearGradient colors={[C.limeTop, C.limeBottom]} style={[StyleSheet.absoluteFill, { borderRadius: 14 }]} />}
      <View style={[styles.knob, value ? { left: 21, backgroundColor: C.onLime } : { left: 3, backgroundColor: C.muted }]} />
    </Pressable>
  );
}

export function Wordmark({ size = 18 }: { size?: number }) {
  return (
    <Text style={{ fontFamily: F.display, fontSize: size, color: C.text, letterSpacing: -0.4 }}>
      Steam<Text style={{ color: C.lime }}>Snag</Text>
    </Text>
  );
}

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const { headingFont } = useT();
  return <Text style={[styles.h1, { fontFamily: headingFont }, style]}>{children}</Text>;
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: C.highlight },
  glossWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
    shadowColor: C.limeBottom,
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  glossShine: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%', backgroundColor: 'rgba(255,255,255,0.16)' },
  glossLabel: { fontFamily: F.textSemi, color: C.onLime },
  claim: {
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: R.pill, alignSelf: 'flex-start' },
  chipBorder: { borderWidth: 1, borderColor: C.hairline },
  chipText: { fontFamily: F.textMedium, fontSize: 12, fontVariant: ['tabular-nums'] },
  track: { width: 46, height: 28, borderRadius: 14, overflow: 'hidden' },
  knob: { position: 'absolute', top: 3, width: 22, height: 22, borderRadius: 11 },
  h1: { fontFamily: F.display, fontSize: 28, color: C.text, letterSpacing: -0.7 },
  label: { fontFamily: F.textMedium, fontSize: 12, color: C.muted },
});
