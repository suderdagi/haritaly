import { getCalendars } from 'expo-localization';
import { api } from './client';
import { Recap } from '@/src/types';

export const recapAPI = {
  /** Your year on Haritaly. The server counts it in the phone's time zone, so the year starts at your midnight. */
  get: (year: number) => api.get<Recap>('/recap', { year, timeZone: getCalendars()[0]?.timeZone ?? 'UTC' }),
};
