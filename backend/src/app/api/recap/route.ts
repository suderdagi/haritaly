import { NextRequest } from 'next/server';
import { RecapQuerySchema } from '@/src/lib/validators';
import { yearInReview } from '@/src/lib/recap';
import { fail, ok, requireAuth } from '@/src/lib/http';

// GET /api/recap?year=2026&timeZone=Europe/Istanbul — the signed-in user's year on Haritaly
export async function GET(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const { year, timeZone } = RecapQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
    return ok(await yearInReview(userId, year, timeZone));
  } catch (error) {
    return fail(error);
  }
}
