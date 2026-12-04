import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { ValidationError } from '@/src/lib/errors';
import { serializePlace } from '@/src/lib/serializers';
import { getFollowingIds } from '@/src/lib/follows';
import { placeInclude, visibleToViewer } from '@/src/lib/places';
import { fail, ok, requireAuth } from '@/src/lib/http';

// GET /api/places/search?q=kahve — searches the user's places and those of the people they follow: names,
// addresses, cities and the favorite dishes and drinks saved with them
export async function GET(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';

    if (q.length < 2) {
      throw new ValidationError('Search query must be at least 2 characters');
    }

    const followingIds = await getFollowingIds(userId);
    const places = await db.place.findMany({
      where: {
        AND: [
          visibleToViewer(userId, followingIds),
          {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { address: { contains: q, mode: 'insensitive' } },
              { city: { contains: q, mode: 'insensitive' } },
              { favoriteFood: { contains: q, mode: 'insensitive' } },
              { favoriteDrink: { contains: q, mode: 'insensitive' } },
            ],
          },
        ],
      },
      include: placeInclude,
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return ok(places.map(serializePlace));
  } catch (error) {
    return fail(error);
  }
}
