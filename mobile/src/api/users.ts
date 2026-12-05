import { api } from './client';
import { BlockedUser, Place, Profile, User } from '@/src/types';

export const usersAPI = {
  getProfile: () => api.get<User>('/users/profile'),
  updateProfile: (data: { username?: string; firstName?: string; lastName?: string; bio?: string; isPublic?: boolean }) =>
    api.put<User>('/users/profile', data),

  /** Permanently deletes the account. The password is checked again on the server. */
  deleteAccount: (password: string) => api.delete('/users/profile', undefined, { password }),

  /** Someone's profile: how many places they share, their followers and follows, and how you follow each other */
  getUser: (userId: number) => api.get<Profile>(`/users/${userId}`),
  /** The shared places of someone you follow (or all of your own), newest first; with a city, only those there. */
  getUserPlaces: (userId: number, city?: string) =>
    api.get<Place[]>(`/users/${userId}/places`, city ? { city } : undefined),

  block: (userId: number) => api.post(`/users/${userId}/block`),
  unblock: (userId: number) => api.delete(`/users/${userId}/block`),
  getBlocked: () => api.get<BlockedUser[]>('/users/blocked'),
};
