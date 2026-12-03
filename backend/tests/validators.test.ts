import { describe, expect, it } from 'vitest';
import { CreatePlaceSchema, FeedQuerySchema, NearbyQuerySchema, RegisterSchema } from '@/src/lib/validators';
import { encodeCursor } from '@/src/lib/feed';

describe('RegisterSchema', () => {
  it('normalizes the email', () => {
    const result = RegisterSchema.parse({ email: '  Sude@Example.COM ', password: 'secret123' });
    expect(result.email).toBe('sude@example.com');
  });

  it('rejects short passwords', () => {
    expect(RegisterSchema.safeParse({ email: 'a@b.com', password: '123' }).success).toBe(false);
  });
});

describe('CreatePlaceSchema', () => {
  const valid = { name: 'Moda Sahili', latitude: 40.98, longitude: 29.02 };

  it('accepts a minimal place', () => {
    expect(CreatePlaceSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects invalid coordinates', () => {
    expect(CreatePlaceSchema.safeParse({ ...valid, latitude: 120 }).success).toBe(false);
  });

  it('rejects unknown categories', () => {
    expect(CreatePlaceSchema.safeParse({ ...valid, category: 'Spaceship' }).success).toBe(false);
  });

  it('drops a rating sent by an older client', () => {
    expect(CreatePlaceSchema.parse({ ...valid, rating: 4 })).not.toHaveProperty('rating');
  });
});

describe('NearbyQuerySchema', () => {
  it('parses query string values and applies the default radius', () => {
    const q = NearbyQuerySchema.parse({ lat: '41.03', lng: '28.98' });
    expect(q).toMatchObject({ lat: 41.03, lng: 28.98, radius: 5000 });
  });
});

describe('FeedQuerySchema', () => {
  it('reads back the cursor the feed sends', () => {
    const last = { createdAt: new Date('2026-12-03T15:42:38.123Z'), id: 42 };
    expect(FeedQuerySchema.parse({ cursor: encodeCursor(last) }).cursor).toEqual(last);
  });

  it('pages by 20 by default and by 50 at most', () => {
    expect(FeedQuerySchema.parse({}).limit).toBe(20);
    expect(FeedQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
  });
});
