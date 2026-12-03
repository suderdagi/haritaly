import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { AuthorizationError, NotFoundError } from '@/src/lib/errors';
import { serializePlace } from '@/src/lib/serializers';
import { canSeePlacesOf } from '@/src/lib/follows';
import { isBlockedEitherWay } from '@/src/lib/blocks';
import { placeInclude } from '@/src/lib/places';
import { fail, ok, parseId, requireAuth } from '@/src/lib/http';

// GET /api/users/:id/places — the shared places of someone you follow (or all of your own), newest first.
// `?city=İstanbul` keeps only the places in that city: one of their city maps.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: viewerId } = requireAuth(req);
    const userId = parseId((await params).id, 'user ID');
    const isSelf = userId === viewerId;
    const city = req.nextUrl.searchParams.get('city')?.trim() || undefined;

    if (!isSelf) {
      // A blocked profile looks the same as a missing one
      if (await isBlockedEitherWay(viewerId, userId)) {
        throw new NotFoundError('User not found');
      }
      if (!(await canSeePlacesOf(viewerId, userId))) {
        throw new AuthorizationError('Follow this person to see their places');
      }
    }

    const places = await db.place.findMany({
      where: { userId, ...(isSelf ? {} : { isPrivate: false }), ...(city ? { city } : {}) },
      include: placeInclude,
      orderBy: { createdAt: 'desc' },
    });

    return ok(places.map(serializePlace));
  } catch (error) {
    return fail(error);
  }
}
