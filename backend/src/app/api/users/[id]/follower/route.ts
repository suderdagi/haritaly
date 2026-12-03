import { NextRequest } from 'next/server';
import { acceptFollower, removeFollower } from '@/src/lib/follows';
import { fail, ok, parseId, requireAuth } from '@/src/lib/http';

type Params = { params: Promise<{ id: string }> };

// POST /api/users/:id/follower — approve :id's request to follow you
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id: userId } = requireAuth(req);
    const followerId = parseId((await params).id, 'user ID');

    await acceptFollower(userId, followerId);
    return ok({ userId: followerId });
  } catch (error) {
    return fail(error);
  }
}

// DELETE /api/users/:id/follower — turn down :id's request, or stop them following you
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { id: userId } = requireAuth(req);
    const followerId = parseId((await params).id, 'user ID');

    await removeFollower(userId, followerId);
    return ok({ userId: followerId });
  } catch (error) {
    return fail(error);
  }
}
