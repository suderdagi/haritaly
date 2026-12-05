type DecimalLike = { toString(): string } | number;

function toNumber(value: DecimalLike): number {
  return typeof value === 'number' ? value : Number(value.toString());
}

/** How often the owner went back to a place after saving it, and when last. */
export type Revisits = { count: number; lastAt: Date | null };

/**
 * Prisma returns Decimal objects for coordinates; the API exposes plain numbers.
 * Places no longer have ratings, so an old value still in the database is left out.
 * Loaded with `placeInclude`, a place also says how often its owner went back (`revisits`).
 */
export function serializePlace<
  T extends {
    latitude: DecimalLike;
    longitude: DecimalLike;
    rating?: unknown;
    _count?: { visits: number };
    visits?: { visitedAt: Date }[];
  },
>(
  place: T
): Omit<T, 'latitude' | 'longitude' | 'rating' | '_count' | 'visits'> & {
  latitude: number;
  longitude: number;
  revisits?: Revisits;
} {
  const { latitude, longitude, rating, _count, visits, ...rest } = place;
  void rating;
  return {
    ...rest,
    latitude: toNumber(latitude),
    longitude: toNumber(longitude),
    ...(visits ? { revisits: { count: _count?.visits ?? visits.length, lastAt: visits[0]?.visitedAt ?? null } } : {}),
  };
}
