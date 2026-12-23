import type { Strings } from '@/lib/i18n';
import type { Game } from '@/lib/types';

// Home screen widgets are Android only, so the browser never loads the library.
export { WIDGETS } from './list';
export const canAddWidgets = false;
export const registerWidgets = () => {};
export const updateWidgets = async (_live: Game[], _isClaimed: (id: string) => boolean, _t: Strings) => {};
export const addWidget = async (_name: string) => false;
