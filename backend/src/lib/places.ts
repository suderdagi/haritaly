import { prisma } from './db';
import { publicUserSelect } from './selects';
import { canSeePlacesOf } from './follows';
import { AuthorizationError, NotFoundError } from './errors';

/** Prisma filter for places a viewer may see: their own, and the shared (not private) ones of people they follow. */
export function visibleToViewer(viewerId: number, followingIds: number[]) {
  return {
    OR: [{ userId: viewerId }, { userId: { in: followingIds }, isPrivate: false }],
  };
}

export const placeInclude = {
  photos: true,
  user: { select: publicUserSelect },
  // How often the owner went back, and the latest time: enough for "Been 3 times · last Dec 5"
  _count: { select: { visits: true } },
  visits: { select: { visitedAt: true }, orderBy: { visitedAt: 'desc' }, take: 1 },
} as const;

/** A place is visible to its owner and to the owner's followers. */
export async function getVisiblePlace(viewerId: number, placeId: number) {
  const place = await prisma.place.findUnique({ where: { id: placeId }, include: placeInclude });

  if (!place) {
    throw new NotFoundError('Place not found');
  }

  if (place.userId !== viewerId) {
    // A private place looks the same as a missing one to everybody but its owner
    if (place.isPrivate) {
      throw new NotFoundError('Place not found');
    }
    if (!(await canSeePlacesOf(viewerId, place.userId))) {
      throw new AuthorizationError('You can only view places saved by you or people you follow');
    }
  }

  return place;
}

export async function getOwnedPlace(ownerId: number, placeId: number) {
  const place = await prisma.place.findUnique({ where: { id: placeId } });

  if (!place) {
    throw new NotFoundError('Place not found');
  }
  if (place.userId !== ownerId) {
    throw new AuthorizationError('You can only change your own places');
  }

  return place;
}
