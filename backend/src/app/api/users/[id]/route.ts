import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { NotFoundError } from '@/src/lib/errors';
import { publicUserSelect } from '@/src/lib/selects';
import { isBlockedEitherWay } from '@/src/lib/blocks';
import { followCounts, relationsWith } from '@/src/lib/follows';
import { fail, ok, parseId, requireAuth } from '@/src/lib/http';

// GET /api/users/:id — someone's profile: who they are, how many places they share, their followers
// and follows, and how you and they follow each other
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: viewerId } = requireAuth(req);
    const userId = parseId((await params).id, 'user ID');

    // A blocked profile looks the same as a missing one
    if (await isBlockedEitherWay(viewerId, userId)) {
      throw new NotFoundError('User not found');
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        ...publicUserSelect,
        _count: {
          select: {
            // Others only learn how many places are shared, not how many are private
            places: viewerId === userId ? true : { where: { isPrivate: false } },
            ...followCounts,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const relationOf = await relationsWith(viewerId, [userId]);
    return ok({ ...user, relation: relationOf(userId) });
  } catch (error) {
    return fail(error);
  }
}
