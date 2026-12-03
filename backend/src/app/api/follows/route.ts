import { NextRequest } from 'next/server';
import { listFollows } from '@/src/lib/follows';
import { fail, ok, requireAuth } from '@/src/lib/http';

// GET /api/follows — who you follow, who follows you, and the requests waiting either way
export async function GET(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    return ok(await listFollows(userId));
  } catch (error) {
    return fail(error);
  }
}
