import { NextRequest } from 'next/server';
import { follow, unfollow } from '@/src/lib/follows';
import { fail, ok, parseId, requireAuth } from '@/src/lib/http';

type Params = { params: Promise<{ id: string }> };

// POST /api/users/:id/follow — follow someone. Returns { status }: ACCEPTED right away for a public
// account, PENDING while a private one decides.
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id: userId } = requireAuth(req);
    const followedId = parseId((await params).id, 'user ID');

    return ok(await follow(userId, followedId));
  } catch (error) {
    return fail(error);
  }
}

// DELETE /api/users/:id/follow — stop following someone, or take back a request
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { id: userId } = requireAuth(req);
    const followedId = parseId((await params).id, 'user ID');

    await unfollow(userId, followedId);
    return ok({ userId: followedId });
  } catch (error) {
    return fail(error);
  }
}
