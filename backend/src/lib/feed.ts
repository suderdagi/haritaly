import { prisma } from './db';
import { getFollowingIds } from './follows';
import { placeInclude } from './places';
import { serializePlace } from './serializers';

/** Where a page of the feed ends: the last place on it. */
export type FeedCursor = { createdAt: Date; id: number };

/** The cursor as the API sends it: "1764770400000.42", parsed back by FeedQuerySchema. */
export const encodeCursor = (place: FeedCursor) => `${place.createdAt.getTime()}.${place.id}`;

/**
 * The feed: the places shared by the people you follow, newest first. Private places and your own are
 * left out, and so is anyone you blocked or who blocked you, because blocking ends following either way.
 *
 * Pages are cut with a cursor instead of an offset. When someone saves a place while you scroll,
 * an offset would shift every later page by one and show you a place twice; a cursor always
 * continues right after the last place you saw. The ID breaks ties between places saved in the
 * same millisecond.
 */
export async function getFeed(viewerId: number, { cursor, limit }: { cursor?: FeedCursor; limit: number }) {
  const followingIds = await getFollowingIds(viewerId);
  if (followingIds.length === 0) {
    return { places: [], nextCursor: null };
  }

  const rows = await prisma.place.findMany({
    where: {
      userId: { in: followingIds },
      isPrivate: false,
      ...(cursor
        ? {
            OR: [
              { createdAt: { lt: cursor.createdAt } },
              { createdAt: cursor.createdAt, id: { lt: cursor.id } },
            ],
          }
        : {}),
    },
    include: placeInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    // One more than a page, to know whether another page follows
    take: limit + 1,
  });

  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return {
    places: page.map(serializePlace),
    nextCursor: rows.length > limit && last ? encodeCursor(last) : null,
  };
}
