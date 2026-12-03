import { NextRequest } from 'next/server';
import { FeedQuerySchema } from '@/src/lib/validators';
import { getFeed } from '@/src/lib/feed';
import { fail, ok, requireAuth } from '@/src/lib/http';

// GET /api/feed?limit=20 — the places shared by the people you follow, newest first.
// Each page comes with `nextCursor`; send it back as `?cursor=` for the next page. It is null on the last one.
export async function GET(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const query = FeedQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));

    return ok(await getFeed(userId, query));
  } catch (error) {
    return fail(error);
  }
}
