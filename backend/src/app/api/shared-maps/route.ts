import { NextRequest } from 'next/server';
import { ShareMapSchema } from '@/src/lib/validators';
import { listSharedMaps, shareCityMap } from '@/src/lib/shared-maps';
import { fail, ok, requireAuth } from '@/src/lib/http';

/** The page a shared map opens: /m/<slug> on this site. */
const pageUrl = (req: NextRequest, slug: string) => `${req.nextUrl.origin}/m/${slug}`;

// GET /api/shared-maps — the city maps you shared, with their links
export async function GET(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const maps = await listSharedMaps(userId);
    return ok(maps.map((map) => ({ ...map, url: pageUrl(req, map.slug) })));
  } catch (error) {
    return fail(error);
  }
}

// POST /api/shared-maps { city, language } — share one of your city maps as a web page anyone with the
// link can open. Sharing a city again returns the link it already has.
export async function POST(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const { city, language } = ShareMapSchema.parse(await req.json());

    const map = await shareCityMap(userId, city, language);
    return ok({ slug: map.slug, city: map.city, language: map.language, url: pageUrl(req, map.slug) });
  } catch (error) {
    return fail(error);
  }
}
