import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { ConflictError, NotFoundError } from '@/src/lib/errors';
import { getOwnedPlace, placeInclude } from '@/src/lib/places';
import { serializePlace } from '@/src/lib/serializers';
import { fail, ok, parseId, requireAuth } from '@/src/lib/http';

type Params = { params: Promise<{ id: string }> };

// Two taps a few hours apart are one visit, not two
const SAME_VISIT_MS = 6 * 60 * 60 * 1000;

const placeWithVisits = async (placeId: number) =>
  serializePlace(await db.place.findUniqueOrThrow({ where: { id: placeId }, include: placeInclude }));

/** POST /api/places/:id/visits — "Yine gittim": the owner went back to the place. Returns the place. */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id: userId } = requireAuth(req);
    const placeId = parseId((await params).id, 'place ID');
    await getOwnedPlace(userId, placeId);

    const latest = await db.visit.findFirst({ where: { placeId }, orderBy: { visitedAt: 'desc' } });
    if (latest && Date.now() - latest.visitedAt.getTime() < SAME_VISIT_MS) {
      throw new ConflictError('This visit is already counted');
    }
    await db.visit.create({ data: { placeId } });
    return ok(await placeWithVisits(placeId), 201);
  } catch (error) {
    return fail(error);
  }
}

/** DELETE /api/places/:id/visits — takes back the latest visit, after a tap made by mistake. Returns the place. */
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { id: userId } = requireAuth(req);
    const placeId = parseId((await params).id, 'place ID');
    await getOwnedPlace(userId, placeId);

    const latest = await db.visit.findFirst({ where: { placeId }, orderBy: { visitedAt: 'desc' } });
    if (!latest) {
      throw new NotFoundError('No visit to take back');
    }
    await db.visit.delete({ where: { id: latest.id } });
    return ok(await placeWithVisits(placeId));
  } catch (error) {
    return fail(error);
  }
}
