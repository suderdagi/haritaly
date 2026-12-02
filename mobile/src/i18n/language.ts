import { getLocales } from 'expo-localization';

export type Language = 'en' | 'tr';

/**
 * The app speaks Turkish when the phone's first language is Turkish, English otherwise.
 * It is read once at start-up: iOS restarts the app when the user changes its language.
 */
export const language: Language = getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';
