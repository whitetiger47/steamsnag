import { BlurTargetView } from 'expo-blur';
import { Redirect } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { useRef, type ComponentRef } from 'react';
import type { View } from 'react-native';

import { GiftIcon, GridIcon, SlidersIcon } from '@/components/icons';
import { GlassBar, TabButton } from '@/components/tab-bar';
import { useApp } from '@/lib/store';
import { C } from '@/lib/theme';

export default function TabsLayout() {
  const { onboarded, waiting, t } = useApp();
  const screen = useRef<ComponentRef<typeof View>>(null);
  if (!onboarded) return <Redirect href="/welcome" />;
  return (
    <Tabs style={{ flex: 1, backgroundColor: C.ground }}>
      {/* What the glass bar blurs on Android. */}
      <BlurTargetView ref={screen} style={{ flex: 1, backgroundColor: C.ground }}>
        <TabSlot style={{ flex: 1 }} />
      </BlurTargetView>
      <TabList asChild>
        <GlassBar blurTarget={screen}>
          <TabTrigger name="index" href="/" asChild>
            <TabButton label={t.free} count={waiting} countLabel={t.freeToClaim(waiting)} icon={(c) => <GiftIcon color={c} />} />
          </TabTrigger>
          <TabTrigger name="library" href="/library" asChild>
            <TabButton label={t.library} icon={(c) => <GridIcon color={c} />} />
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <TabButton label={t.settings} icon={(c) => <SlidersIcon color={c} />} />
          </TabTrigger>
        </GlassBar>
      </TabList>
    </Tabs>
  );
}
