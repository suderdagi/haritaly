import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from './db';
import { NotFoundError, ValidationError } from './errors';

/**
 * Sharing a city map turns it into a web page anyone with the link can open, without the app. The page
 * is built from the owner's shared places in that city each time it is opened, so a new place shows up,
 * and a place that is deleted or made private disappears. Stopping sharing deletes the link for good.
 */

export type MapLanguage = 'tr' | 'en';

// No 0/O, 1/l/I: a link read aloud or typed by hand stays unambiguous
const ALPHABET = '23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const SLUG_LENGTH = 10;

/** A random link part: 10 characters from 56 is about 58 bits, far too many to guess. */
export function newSlug(): string {
  const bytes = randomBytes(SLUG_LENGTH * 2);
  let slug = '';
  // Rejection sampling keeps every character equally likely
  for (const byte of bytes) {
    if (byte < 224) slug += ALPHABET[byte % ALPHABET.length];
    if (slug.length === SLUG_LENGTH) return slug;
  }
  return slug + newSlug().slice(slug.length);
}

/** The cities a user shared, with their links. */
export async function listSharedMaps(userId: number) {
  return prisma.sharedMap.findMany({
    where: { userId },
    select: { slug: true, city: true, language: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Shares one of the user's city maps, or returns the link it already has. A city map needs at least
 * one shared place: a page of only private places would be empty.
 */
export async function shareCityMap(userId: number, city: string, language: MapLanguage) {
  const existing = await prisma.sharedMap.findUnique({ where: { userId_city: { userId, city } } });
  if (existing) return existing;

  const places = await prisma.place.count({ where: { userId, city, isPrivate: false } });
  if (places === 0) {
    throw new ValidationError('You have no shared places in this city');
  }

  // A new slug colliding with an old one is astronomically unlikely, but costs nothing to handle
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.sharedMap.create({ data: { userId, city, language, slug: newSlug() } });
    } catch (error) {
      const duplicate = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
      if (!duplicate || attempt >= 2) throw error;
      // Two taps at once: the other request already shared this city
      const raced = await prisma.sharedMap.findUnique({ where: { userId_city: { userId, city } } });
      if (raced) return raced;
    }
  }
}

/** Stops sharing: the link stops working. Only the owner can do it. */
export async function stopSharing(userId: number, slug: string) {
  const { count } = await prisma.sharedMap.deleteMany({ where: { slug, userId } });
  if (count === 0) {
    throw new NotFoundError('Shared map not found');
  }
}

/** One place on a public map: what a visitor needs, nothing about the owner's account. */
export interface PublicPlace {
  name: string;
  category: string | null;
  address: string | null;
  notes: string | null;
  favoriteFood: string | null;
  favoriteDrink: string | null;
  latitude: number;
  longitude: number;
  photo: string | null;
}

/**
 * What the public page shows for a link, or null when the link doesn't work: it never existed or its
 * owner stopped sharing. Only the owner's name and bio are shown, never their email address.
 */
export async function getPublicMap(slug: string) {
  const shared = await prisma.sharedMap.findUnique({
    where: { slug },
    include: { user: { select: { firstName: true, lastName: true, bio: true } } },
  });
  if (!shared) return null;

  const places = await prisma.place.findMany({
    where: { userId: shared.userId, city: shared.city, isPrivate: false },
    include: { photos: { orderBy: { uploadedAt: 'asc' }, take: 1 } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  return {
    city: shared.city,
    language: (shared.language === 'tr' ? 'tr' : 'en') as MapLanguage,
    owner: shared.user,
    places: places.map(
      (p): PublicPlace => ({
        name: p.name,
        category: p.category,
        address: p.address,
        notes: p.notes,
        favoriteFood: p.favoriteFood,
        favoriteDrink: p.favoriteDrink,
        latitude: Number(p.latitude),
        longitude: Number(p.longitude),
        photo: p.photos[0]?.url ?? null,
      })
    ),
  };
}

export type PublicMap = NonNullable<Awaited<ReturnType<typeof getPublicMap>>>;

/**
 * Where each place sits on the map drawing, as percentages of its width and height, north up. Longitude
 * is squeezed by the cosine of the latitude so distances keep their real proportions; `pad` keeps
 * markers off the edges. A single place, or several in one spot, sit in the middle. With `gap`,
 * markers closer than that are nudged apart until each number can be read, the way a printed map
 * moves labels; they stay as close to their real spot as that allows.
 */
export function projectPlaces(
  places: { latitude: number; longitude: number }[],
  { width, height, pad, gap = 0 }: { width: number; height: number; pad: number; gap?: number }
) {
  if (places.length === 0) return [];
  const midLatitude = places.reduce((sum, p) => sum + p.latitude, 0) / places.length;
  const squeeze = Math.cos((midLatitude * Math.PI) / 180);
  const xs = places.map((p) => p.longitude * squeeze);
  const ys = places.map((p) => -p.latitude);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(
    (width - 2 * pad) / Math.max(maxX - minX, 1e-9),
    (height - 2 * pad) / Math.max(maxY - minY, 1e-9)
  );
  const points = places.map((_, i) => ({
    x: width / 2 + (xs[i] - (minX + maxX) / 2) * scale,
    y: height / 2 + (ys[i] - (minY + maxY) / 2) * scale,
  }));

  if (gap > 0) spread(points, gap, { width, height, margin: pad / 2 });
  return points.map((p) => ({ x: (p.x / width) * 100, y: (p.y / height) * 100 }));
}

/** Pushes overlapping markers apart, a little at a time, keeping them inside the drawing. */
function spread(
  points: { x: number; y: number }[],
  gap: number,
  { width, height, margin }: { width: number; height: number; margin: number }
) {
  for (let round = 0; round < 80; round++) {
    let moved = false;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        let dx = points[j].x - points[i].x;
        let dy = points[j].y - points[i].y;
        let distance = Math.hypot(dx, dy);
        if (distance >= gap) continue;
        if (distance < 1e-6) {
          // Exactly the same spot: part them along an angle that differs for every pair
          const angle = (i + j) * 2.399963;
          [dx, dy, distance] = [Math.cos(angle), Math.sin(angle), 1];
        }
        const push = (gap - distance) / 2;
        const [ux, uy] = [dx / distance, dy / distance];
        points[i].x -= ux * push;
        points[i].y -= uy * push;
        points[j].x += ux * push;
        points[j].y += uy * push;
        moved = true;
      }
    }
    for (const p of points) {
      p.x = Math.min(Math.max(p.x, margin), width - margin);
      p.y = Math.min(Math.max(p.y, margin), height - margin);
    }
    if (!moved) return;
  }
}
