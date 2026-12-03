import { NextRequest } from 'next/server';
import { stopSharing } from '@/src/lib/shared-maps';
import { fail, ok, requireAuth } from '@/src/lib/http';

// DELETE /api/shared-maps/:slug — stop sharing a city map; its link stops working
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { id: userId } = requireAuth(req);
    const { slug } = await params;

    await stopSharing(userId, slug);
    return ok({ slug });
  } catch (error) {
    return fail(error);
  }
}
