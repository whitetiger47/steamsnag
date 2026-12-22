import { BlurView } from 'expo-blur';
import type { TabListProps, TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps, ComponentRef, ReactNode, RefObject } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, F } from '@/lib/theme';
import { tap } from './ui';

export const TAB_BAR_SPACE = 110;

type ButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & { label: string; icon: (color: string) => ReactNode };

export function TabButton({ isFocused, label, icon, onPress, ref, ...rest }: ButtonProps) {
  const color = isFocused ? C.lime : C.muted;
  return (
    <Pressable
      ref={ref}
      {...rest}
      onPress={(e) => {
        tap();
        onPress?.(e);
      }}
      accessibilityRole="tab"
      accessibilityState={{ selected: !!isFocused }}
      style={styles.button}>
      {icon(color)}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

// The floating glass bar from the design. Used as <TabList asChild><GlassBar>…triggers…</GlassBar></TabList>.
export function GlassBar({ children, style, blurTarget, ...rest }: TabListProps & { blurTarget: RefObject<ComponentRef<typeof View> | null> }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 10 }]}>
      <View style={styles.bar}>
        <BlurView
          intensity={40}
          tint="dark"
          blurTarget={blurTarget}
          blurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(21,23,28,0.78)' }]} />
        <View style={styles.highlight} />
        <View {...rest} style={styles.list}>
          {children}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 20, right: 20 },
  bar: { height: 64, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: C.hairline },
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: C.highlight },
  list: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 },
  button: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 8 },
  label: { fontFamily: F.textMedium, fontSize: 11 },
});
