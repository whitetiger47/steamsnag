import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import type { Strings } from '@/lib/i18n';
import type { Game } from '@/lib/types';

export { WIDGETS } from './list';

export const canAddWidgets = Platform.OS === 'android' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

// Expo Go doesn't include the widget library, so only load it in the installed app.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const native = canAddWidgets ? (require('./native') as typeof import('./native')) : null;

export const registerWidgets = () => native?.registerWidgets();

/** Redraws the widgets with what the app is showing right now. */
export const updateWidgets = async (live: Game[], isClaimed: (id: string) => boolean, t: Strings) => native?.updateWidgets(live, isClaimed, t);

/** Shows Android's "Add to home screen" prompt. False when the launcher can't do that. */
export const addWidget = async (name: string) => (await native?.addWidget(name)) ?? false;
