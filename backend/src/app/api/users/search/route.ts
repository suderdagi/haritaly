import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { ValidationError } from '@/src/lib/errors';
import { publicUserSelect } from '@/src/lib/selects';
import { relationsWith } from '@/src/lib/follows';
import { getBlockedUserIds } from '@/src/lib/blocks';
import { fail, ok, requireAuth } from '@/src/lib/http';

/**
 * GET /api/users/search?q=ayse — find people to follow, by name ("ayşe k"), username ("@ayse") or their exact
 * email address. Part of an address finds nobody, and results never include addresses, so the search can't
 * be used to collect them. Each result says how you and they follow each other.
 */
export async function GET(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';

    if (q.length < 2) {
      throw new ValidationError('Search query must be at least 2 characters');
    }

    // Blocked users (in either direction) never show up in each other's results
    const hiddenIds = [userId, ...(await getBlockedUserIds(userId))];

    // Every word has to match: "sude erd" finds Sude Erdağı
    const words = q.split(/\s+/).slice(0, 4);
    const users = await db.user.findMany({
      where: {
        id: { notIn: hiddenIds },
        OR: [
          { email: { equals: q, mode: 'insensitive' } },
          {
            AND: words.map((word) => ({
              OR: [
                { firstName: { contains: word, mode: 'insensitive' as const } },
                { lastName: { contains: word, mode: 'insensitive' as const } },
                { username: { startsWith: word.replace(/^@/, '').toLowerCase() } },
              ],
            })),
          },
        ],
      },
      select: publicUserSelect,
      orderBy: [{ firstName: 'asc' }, { id: 'asc' }],
      take: 20,
    });

    const relationOf = await relationsWith(userId, users.map((u) => u.id));
    return ok(users.map((user) => ({ ...user, relation: relationOf(user.id) })));
  } catch (error) {
    return fail(error);
  }
}
