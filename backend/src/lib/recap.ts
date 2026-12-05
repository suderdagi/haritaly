import { db } from './db';
import { monthStart } from './time-zones';

/** A place as the year in review mentions it. */
export interface RecapPlace {
  id: number;
  name: string;
  category: string | null;
  /** Private places are named only to their owner, so the app leaves them out of the text it shares */
  isPrivate: boolean;
}

/** Someone's year on Haritaly, counted in their own time zone. Only its owner ever sees it. */
export interface Recap {
  year: number;
  /** Places saved during the year, private ones included */
  places: number;
  /** How many of those were saved each month, January first */
  months: number[];
  /** The cities of those places, most first; a place whose city isn't known yet is left out */
  cities: { city: string; places: number }[];
  /** Their categories, most first */
  categories: { category: string; places: number }[];
  /** The first place saved during the year */
  firstPlace: (RecapPlace & { savedAt: string }) | null;
  /** The place its owner marked going back to most often ("Yine gittim") during the year */
  mostVisited: (RecapPlace & { visits: number }) | null;
  /** Every "Yine gittim" during the year */
  visits: number;
  /** Photos added to the owner's places */
  photos: number;
  /** Places the owner added to their favorites, theirs or friends' */
  favorites: number;
  /** Times other people added one of the owner's places to their favorites */
  favoritedByOthers: number;
  /** People who started following the owner (requests still waiting don't count) */
  newFollowers: number;
  /** People the owner started following */
  newFollowing: number;
}

const recapPlaceFields = { id: true, name: true, category: true, isPrivate: true } as const;

/** How often each value occurs, most first; ties in alphabetical order */
function ranked(values: string[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'));
}

export async function yearInReview(userId: number, year: number, timeZone: string): Promise<Recap> {
  // Where each month begins in the user's time zone; the thirteenth is where the year ends
  const starts = Array.from({ length: 13 }, (_, month) => monthStart(year, month, timeZone).getTime());
  const during = { gte: new Date(starts[0]), lt: new Date(starts[12]) };

  const [places, visits, photos, favorites, favoritedByOthers, newFollowers, newFollowing] = await Promise.all([
    db.place.findMany({
      where: { userId, createdAt: during },
      select: { ...recapPlaceFields, city: true, createdAt: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
    db.visit.findMany({
      where: { visitedAt: during, place: { userId } },
      select: { visitedAt: true, place: { select: recapPlaceFields } },
    }),
    db.photo.count({ where: { uploadedAt: during, place: { userId } } }),
    db.favorite.count({ where: { userId, createdAt: during } }),
    db.favorite.count({ where: { userId: { not: userId }, createdAt: during, place: { userId } } }),
    db.follow.count({ where: { followedId: userId, status: 'ACCEPTED', createdAt: during } }),
    db.follow.count({ where: { followerId: userId, status: 'ACCEPTED', createdAt: during } }),
  ]);

  const months = Array<number>(12).fill(0);
  for (const place of places) {
    let month = 11;
    while (place.createdAt.getTime() < starts[month]) month--;
    months[month] += 1;
  }

  // Going back counts per place; of two places visited as often, the one visited last wins
  const visitsByPlace = new Map<number, { place: RecapPlace; visits: number; last: number }>();
  for (const visit of visits) {
    const entry = visitsByPlace.get(visit.place.id) ?? { place: visit.place, visits: 0, last: 0 };
    entry.visits += 1;
    entry.last = Math.max(entry.last, visit.visitedAt.getTime());
    visitsByPlace.set(visit.place.id, entry);
  }
  const [top] = [...visitsByPlace.values()].sort((a, b) => b.visits - a.visits || b.last - a.last);

  const first = places[0];
  return {
    year,
    places: places.length,
    months,
    cities: ranked(places.flatMap((place) => (place.city ? [place.city] : []))).map(([city, count]) => ({
      city,
      places: count,
    })),
    categories: ranked(places.map((place) => place.category ?? 'Other')).map(([category, count]) => ({
      category,
      places: count,
    })),
    firstPlace: first
      ? {
          id: first.id,
          name: first.name,
          category: first.category,
          isPrivate: first.isPrivate,
          savedAt: first.createdAt.toISOString(),
        }
      : null,
    mostVisited: top ? { ...top.place, visits: top.visits } : null,
    visits: visits.length,
    photos,
    favorites,
    favoritedByOthers,
    newFollowers,
    newFollowing,
  };
}
