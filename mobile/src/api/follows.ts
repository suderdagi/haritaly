import { api } from './client';
import { FollowLists, FollowState, UserSearchResult } from '@/src/types';

export const followsAPI = {
  /** Who you follow, who follows you, and the requests waiting either way */
  lists: () => api.get<FollowLists>('/follows'),
  /** ACCEPTED right away for a public account, PENDING while a private one decides */
  follow: (userId: number) => api.post<{ status: FollowState }>(`/users/${userId}/follow`),
  /** Stop following someone, or take back a request */
  unfollow: (userId: number) => api.delete(`/users/${userId}/follow`),
  /** Approve someone's request to follow you */
  approve: (userId: number) => api.post(`/users/${userId}/follower`),
  /** Turn down someone's request, or stop them following you */
  removeFollower: (userId: number) => api.delete(`/users/${userId}/follower`),
  searchUsers: (q: string) => api.get<UserSearchResult[]>('/users/search', { q }),
};
