import type { ShareResult } from './share';

/** Browsers get the text only: the share sheet where there is one, otherwise the clipboard. */
export async function shareCard(_card: unknown, _aspect: number, message: string): Promise<ShareResult> {
  try {
    if (navigator.share) {
      await navigator.share({ text: message });
      return 'shared';
    }
    await navigator.clipboard.writeText(message);
    return 'copied';
  } catch (err) {
    return err instanceof Error && err.name === 'AbortError' ? 'shared' : 'failed';
  }
}
