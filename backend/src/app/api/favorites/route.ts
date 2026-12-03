import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { serializePlace } from '@/src/lib/serializers';
import { getFollowingIds } from '@/src/lib/follows';
import { placeInclude, visibleToViewer } from '@/src/lib/places';
import { fail, ok, requireAuth } from '@/src/lib/http';

// GET /api/favorites — the user's favorite places, newest first
export async function GET(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const followingIds = await getFollowingIds(userId);

    const favorites = await db.favorite.findMany({
      // A place silently leaves favorites when you stop following its owner or they make it private
      where: { userId, place: visibleToViewer(userId, followingIds) },
      include: { place: { include: placeInclude } },
      orderBy: { createdAt: 'desc' },
    });

    return ok(favorites.map((f) => ({ ...serializePlace(f.place), isFavorite: true })));
  } catch (error) {
    return fail(error);
  }
}
