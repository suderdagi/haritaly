/**
 * Integration tests for shared city maps. Like api.test.ts, these run the real route handlers against a
 * disposable PostgreSQL database.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import * as register from '@/src/app/api/auth/register/route';
import * as places from '@/src/app/api/places/route';
import * as profile from '@/src/app/api/users/profile/route';
import * as sharedMaps from '@/src/app/api/shared-maps/route';
import * as sharedMap from '@/src/app/api/shared-maps/[slug]/route';
import { getPublicMap, newSlug, projectPlaces } from '@/src/lib/shared-maps';

process.env.JWT_SECRET ??= 'test-secret';

function request(path: string, opts: { method?: string; token?: string; body?: unknown } = {}) {
  return new NextRequest(`https://haritaly.test${path}`, {
    method: opts.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
}

type TestUser = { token: string; id: number };

async function signUp(email: string, firstName: string, lastName?: string): Promise<TestUser> {
  const res = await register.POST(
    request('/api/auth/register', { method: 'POST', body: { email, password: 'password123', firstName, lastName } })
  );
  const json = await res.json();
  return { token: json.data.token, id: json.data.user.id };
}

async function savePlace(user: TestUser, name: string, extra: Record<string, unknown> = {}) {
  const res = await places.POST(
    request('/api/places', {
      method: 'POST',
      token: user.token,
      body: { name, latitude: 41.03, longitude: 28.98, city: 'İstanbul', ...extra },
    })
  );
  return (await res.json()).data.id as number;
}

async function share(user: TestUser, city: string, language = 'tr') {
  const res = await sharedMaps.POST(
    request('/api/shared-maps', { method: 'POST', token: user.token, body: { city, language } })
  );
  return { status: res.status, data: (await res.json()).data };
}

const stop = (user: TestUser, slug: string) =>
  sharedMap.DELETE(request(`/api/shared-maps/${slug}`, { method: 'DELETE', token: user.token }), {
    params: Promise.resolve({ slug }),
  });

async function reset() {
  await db.sharedMap.deleteMany();
  await db.favorite.deleteMany();
  await db.photo.deleteMany();
  await db.place.deleteMany();
  await db.follow.deleteMany();
  await db.user.deleteMany();
}

let sude: TestUser;
let ali: TestUser;

beforeEach(async () => {
  await reset();
  sude = await signUp('sude@test.com', 'Sude', 'Erdağı');
  ali = await signUp('ali@test.com', 'Ali');
});

afterAll(async () => {
  await reset();
  await db.$disconnect();
});

describe('sharing a city map', () => {
  it('needs signing in', async () => {
    const res = await sharedMaps.POST(request('/api/shared-maps', { method: 'POST', body: { city: 'İstanbul' } }));
    expect(res.status).toBe(401);
  });

  it('gives a link to a page on this site, and the same link when shared again', async () => {
    await savePlace(sude, 'Kronotrop');

    const first = await share(sude, 'İstanbul');
    expect(first.status).toBe(200);
    expect(first.data).toMatchObject({ city: 'İstanbul', language: 'tr' });
    expect(first.data.url).toBe(`https://haritaly.test/m/${first.data.slug}`);

    const again = await share(sude, 'İstanbul', 'en');
    expect(again.data.slug).toBe(first.data.slug);

    const res = await sharedMaps.GET(request('/api/shared-maps', { token: sude.token }));
    expect((await res.json()).data).toMatchObject([{ city: 'İstanbul', slug: first.data.slug }]);
  });

  it('refuses a city with no shared places', async () => {
    await savePlace(sude, 'Secret garden', { isPrivate: true });

    expect((await share(sude, 'İstanbul')).status).toBe(400);
    expect((await share(sude, 'Paris')).status).toBe(400);
  });

  it('lets only the owner stop sharing, and the link stops working', async () => {
    await savePlace(sude, 'Kronotrop');
    const { data } = await share(sude, 'İstanbul');

    expect((await stop(ali, data.slug)).status).toBe(404);
    expect(await getPublicMap(data.slug)).not.toBeNull();

    expect((await stop(sude, data.slug)).status).toBe(200);
    expect(await getPublicMap(data.slug)).toBeNull();
  });

  it('goes away with the account', async () => {
    await savePlace(sude, 'Kronotrop');
    const { data } = await share(sude, 'İstanbul');

    await profile.DELETE(request('/api/users/profile', { method: 'DELETE', token: sude.token, body: { password: 'password123' } }));

    expect(await getPublicMap(data.slug)).toBeNull();
  });
});

describe('the public map', () => {
  it("shows the owner's shared places in that city as they are now, newest first", async () => {
    await savePlace(sude, 'Kronotrop', { notes: 'Sessiz', favoriteDrink: 'Filtre kahve', category: 'Cafe' });
    const { data } = await share(sude, 'İstanbul');
    await savePlace(sude, 'Moda Sahili', { category: 'Park' });
    await savePlace(sude, 'Secret garden', { isPrivate: true });
    await savePlace(sude, 'Kuğulu Park', { city: 'Ankara' });
    await savePlace(ali, 'Ali’s café');

    const map = await getPublicMap(data.slug);
    expect(map).toMatchObject({ city: 'İstanbul', language: 'tr', owner: { firstName: 'Sude', lastName: 'Erdağı' } });
    expect(map!.places.map((p) => p.name)).toEqual(['Moda Sahili', 'Kronotrop']);
    expect(map!.places[1]).toMatchObject({ notes: 'Sessiz', favoriteDrink: 'Filtre kahve', latitude: 41.03, photo: null });
  });

  it('never tells who the owner is beyond their name and bio', async () => {
    await savePlace(sude, 'Kronotrop');
    const { data } = await share(sude, 'İstanbul');

    const text = JSON.stringify(await getPublicMap(data.slug));
    expect(text).not.toContain('sude@test.com');
    expect(text).not.toContain('password');
    expect(text).not.toMatch(/"(userId|id)":/);
  });

  it('is null for a link that never existed', async () => {
    expect(await getPublicMap('nothinghere')).toBeNull();
  });
});

describe('links and drawing', () => {
  it('makes unambiguous, unpredictable slugs', () => {
    const slugs = Array.from({ length: 200 }, newSlug);
    expect(new Set(slugs).size).toBe(200);
    expect(slugs.every((s) => /^[2-9a-km-zA-HJ-NP-Z]{10}$/.test(s))).toBe(true);
  });

  it('places markers north up, inside the padding, and a single place in the middle', () => {
    const box = { width: 400, height: 250, pad: 25 };
    const [north, south] = projectPlaces(
      [
        { latitude: 41.04, longitude: 28.98 },
        { latitude: 41.0, longitude: 28.98 },
      ],
      box
    );
    expect(north.y).toBeLessThan(south.y);
    expect(north.y).toBeCloseTo(10);
    expect(south.y).toBeCloseTo(90);
    expect(projectPlaces([{ latitude: 41, longitude: 29 }], box)).toEqual([{ x: 50, y: 50 }]);
  });

  it('moves markers apart until their numbers can be read', () => {
    const box = { width: 400, height: 300, pad: 30, gap: 24 };
    const spots = [
      { latitude: 41.0256, longitude: 28.9741 },
      { latitude: 41.0257, longitude: 28.9742 },
      { latitude: 41.0257, longitude: 28.9742 },
      { latitude: 40.98, longitude: 29.03 },
    ];
    const px = projectPlaces(spots, box).map((p) => ({ x: (p.x / 100) * 400, y: (p.y / 100) * 300 }));
    for (let i = 0; i < px.length; i++) {
      for (let j = i + 1; j < px.length; j++) {
        expect(Math.hypot(px[i].x - px[j].x, px[i].y - px[j].y)).toBeGreaterThanOrEqual(23.9);
      }
    }
    expect(px.every((p) => p.x >= 15 && p.x <= 385 && p.y >= 15 && p.y <= 285)).toBe(true);
  });
});
