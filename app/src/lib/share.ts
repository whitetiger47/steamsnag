import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, Share, type View } from 'react-native';

export type ShareResult = 'shared' | 'copied' | 'failed';

/** Turns the card into a 1080px-wide picture and opens the phone's share sheet with it and the text. */
export async function shareCard(card: RefObject<ComponentRef<typeof View> | null>, aspect: number, message: string): Promise<ShareResult> {
  try {
    // Loaded on demand: Expo Go doesn't include react-native-share, and then we share the text alone.
    const { captureRef } = await import('react-native-view-shot');
    const { default: RNShare } = await import('react-native-share');
    const width = 1080 / PixelRatio.get();
    const url = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile', width, height: width / aspect });
    await RNShare.open({ url, type: 'image/png', message, failOnCancel: false });
    return 'shared';
  } catch (err) {
    console.warn('Sharing the picture failed, sharing text:', err);
    try {
      await Share.share({ message });
      return 'shared';
    } catch {
      return 'failed';
    }
  }
}
