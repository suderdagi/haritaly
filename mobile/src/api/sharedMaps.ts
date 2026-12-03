import { api } from './client';
import { Language } from '@/src/i18n';
import { SharedMap } from '@/src/types';

export const sharedMapsAPI = {
  /** Your city maps that have a link */
  list: () => api.get<SharedMap[]>('/shared-maps'),
  /** Makes a link to one of your city maps, or returns the one it already has */
  share: (city: string, language: Language) => api.post<SharedMap>('/shared-maps', { city, language }),
  /** The link stops working; sharing the map again later makes a new one */
  stop: (slug: string) => api.delete(`/shared-maps/${encodeURIComponent(slug)}`),
};
