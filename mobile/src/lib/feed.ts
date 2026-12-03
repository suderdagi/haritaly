import { Place, User } from '@/src/types';

/** Places one friend saved on the same day, newest first: one card in the feed. */
export interface FeedGroup {
  /** The newest place's ID. It stays the same when older places join the group as more pages load. */
  key: string;
  userId: number;
  user?: User;
  places: Place[];
}

const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

/**
 * People tend to save several places in one go, after a trip or when they first join. Instead of a row
 * of cards that all start with the same name, a friend's places from one day that follow each other in
 * the feed share a card: "Mert · Yesterday · saved 3 places".
 */
export function groupFeed(places: Place[]): FeedGroup[] {
  const groups: FeedGroup[] = [];
  for (const place of places) {
    const last = groups[groups.length - 1];
    if (last && last.userId === place.userId && sameDay(last.places[0].createdAt, place.createdAt)) {
      last.places.push(place);
    } else {
      groups.push({ key: String(place.id), userId: place.userId, user: place.user, places: [place] });
    }
  }
  return groups;
}
