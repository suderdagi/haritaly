import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { ValidationError } from '@/src/lib/errors';
import { publicUserSelect } from '@/src/lib/selects';
import { relationsWith } from '@/src/lib/follows';
import { getBlockedUserIds } from '@/src/lib/blocks';
import { fail, ok, requireAuth } from '@/src/lib/http';

// GET /api/users/search?q=ayse — find people to follow. Each result says how you and they follow each other.
export async function GET(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';

    if (q.length < 2) {
      throw new ValidationError('Search query must be at least 2 characters');
    }

    // Blocked users (in either direction) never show up in each other's results
    const hiddenIds = [userId, ...(await getBlockedUserIds(userId))];

    const users = await db.user.findMany({
      where: {
        id: { notIn: hiddenIds },
        OR: [
          { email: { contains: q, mode: 'insensitive' } },
          { firstName: { contains: q, mode: 'insensitive' } },
          { lastName: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: publicUserSelect,
      take: 20,
    });

    const relationOf = await relationsWith(userId, users.map((u) => u.id));
    return ok(users.map((user) => ({ ...user, relation: relationOf(user.id) })));
  } catch (error) {
    return fail(error);
  }
}
