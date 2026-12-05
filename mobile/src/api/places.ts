import { api } from './client';
import { FeedPage, Photo, Place, PlaceInput, PlaceSummary, ReportReason } from '@/src/types';
import { ROUNDING_MARGIN_M, roundToKilometer } from '@/src/lib/geo';

// The nearby endpoint accepts radii up to 50 km
const MAX_NEARBY_RADIUS_M = 50_000;

export interface PhotoUpload {
  uri: string;
  name: string;
  type: string;
}

export const placesAPI = {
  getMyPlaces: () => api.get<Place[]>('/places'),

  /**
   * Friends' places within `radius` meters, sorted by distance. The server only needs the area, so it gets the
   * center rounded to about a kilometre, with the radius widened by the most the rounding can move it.
   */
  getNearbyPlaces: (lat: number, lng: number, radius = 5000) => {
    const center = roundToKilometer({ latitude: lat, longitude: lng });
    return api.get<Place[]>('/places/nearby', {
      lat: center.latitude,
      lng: center.longitude,
      radius: Math.min(Math.round(radius + ROUNDING_MARGIN_M), MAX_NEARBY_RADIUS_M),
    });
  },

  /** The places friends shared, newest first, a page at a time. Without a cursor, the first page. */
  getFeed: (cursor?: string | null) => api.get<FeedPage>('/feed', cursor ? { cursor } : undefined),

  getPlaceDetails: (placeId: number) => api.get<Place>(`/places/${placeId}`),

  /** AI summary of what you and your friends saved about this place. The model can be slow. */
  getPlaceSummary: (placeId: number) =>
    api.get<PlaceSummary>(`/places/${placeId}/summary`, undefined, { timeout: 30000 }),

  searchPlaces: (q: string) => api.get<Place[]>('/places/search', { q }),

  createPlace: (data: PlaceInput) => api.post<Place>('/places', data),

  updatePlace: (placeId: number, data: Partial<PlaceInput>) => api.put<Place>(`/places/${placeId}`, data),

  deletePlace: (placeId: number) => api.delete(`/places/${placeId}`),

  /** "Yine gittim": you went back to your place. Returns the place with its visits counted. */
  markVisit: (placeId: number) => api.post<Place>(`/places/${placeId}/visits`),

  /** Takes back the latest visit, after a tap made by mistake. */
  undoVisit: (placeId: number) => api.delete<Place>(`/places/${placeId}/visits`),

  /** Report a friend's place as objectionable. Reports are reviewed by hand. */
  reportPlace: (placeId: number, reason: ReportReason) =>
    api.post(`/places/${placeId}/report`, { reason }),

  uploadPhotos(placeId: number, photos: PhotoUpload[]) {
    const formData = new FormData();
    // React Native's FormData accepts { uri, name, type } objects for files
    photos.forEach((photo) => formData.append('photos', photo as unknown as Blob));

    return api.post<Photo[]>(`/places/${placeId}/photos`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    });
  },

  getPlacePhotos: (placeId: number) => api.get<Photo[]>(`/places/${placeId}/photos`),

  getFavorites: () => api.get<Place[]>('/favorites'),
  addFavorite: (placeId: number) => api.post(`/places/${placeId}/favorite`),
  removeFavorite: (placeId: number) => api.delete(`/places/${placeId}/favorite`),
};
