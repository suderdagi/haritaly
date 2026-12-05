/**
 * The year in review: what someone saved, where, when and how often they went back, counted in their own
 * time zone. Runs against the test database.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { isTimeZone, monthStart } from '@/src/lib/time-zones';
import * as register from '@/src/app/api/auth/register/route';
import * as places from '@/src/app/api/places/route';
import * as visits from '@/src/app/api/places/[id]/visits/route';
import * as favorite from '@/src/app/api/places/[id]/favorite/route';
import * as followUser from '@/src/app/api/users/[id]/follow/route';
import * as follower from '@/src/app/api/users/[id]/follower/route';
import * as recap from '@/src/app/api/recap/route';

process.env.JWT_SECRET ??= 'test-secret';

function request(path: string, opts: { method?: string; token?: string; body?: unknown } = {}) {
  return new NextRequest(`http://localhost${path}`, {
    method: opts.method ?? 'GET',
    headers: { 'content-type': 'application/json', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
}

const params = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });
type TestUser = { token: string; id: number };

async function signUp(email: string, firstName: string): Promise<TestUser> {
  const res = await register.POST(request('/api/auth/register', { method: 'POST', body: { email, password: 'password123', firstName } }));
  const json = await res.json();
  return { token: json.data.token, id: json.data.user.id };
}

/** Saves a place and moves its saving time to `savedAt` */
async function savePlace(
  user: TestUser,
  savedAt: string,
  fields: { name: string; city?: string; category?: string; isPrivate?: boolean }
): Promise<number> {
  const res = await places.POST(
    request('/api/places', { method: 'POST', token: user.token, body: { latitude: 41.03, longitude: 28.98, ...fields } })
  );
  const { id } = (await res.json()).data;
  await db.place.update({ where: { id }, data: { createdAt: new Date(savedAt) } });
  return id;
}

/** "Yine gittim" on each of the given days */
async function wentBack(user: TestUser, placeId: number, days: string[]) {
  for (const day of days) {
    const res = await visits.POST(request(`/api/places/${placeId}/visits`, { method: 'POST', token: user.token }), params(placeId));
    expect(res.status).toBe(201);
    const latest = await db.visit.findFirstOrThrow({ where: { placeId }, orderBy: { id: 'desc' } });
    await db.visit.update({ where: { id: latest.id }, data: { visitedAt: new Date(day) } });
  }
}

async function getRecap(user: TestUser | null, query: string) {
  const res = await recap.GET(request(`/api/recap?${query}`, { token: user?.token }));
  return { status: res.status, json: await res.json() };
}

async function reset() {
  await db.visit.deleteMany();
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
  sude = await signUp('sude@test.com', 'Sude');
  ali = await signUp('ali@test.com', 'Ali');
});

afterAll(async () => {
  await reset();
  await db.$disconnect();
});

describe('time zones', () => {
  it('starts a month at midnight in the given zone', () => {
    expect(monthStart(2026, 0, 'UTC').toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(monthStart(2026, 0, 'Europe/Istanbul').toISOString()).toBe('2025-12-31T21:00:00.000Z');
    // The thirteenth month is January of the next year
    expect(monthStart(2026, 12, 'Europe/Istanbul').toISOString()).toBe('2026-12-31T21:00:00.000Z');
  });

  it('follows clock changes', () => {
    // New York is on winter time on 1 March and on summer time on 1 April
    expect(monthStart(2026, 2, 'America/New_York').toISOString()).toBe('2026-03-01T05:00:00.000Z');
    expect(monthStart(2026, 3, 'America/New_York').toISOString()).toBe('2026-04-01T04:00:00.000Z');
    expect(monthStart(2026, 9, 'Europe/Berlin').toISOString()).toBe('2026-09-30T22:00:00.000Z');
    expect(monthStart(2026, 10, 'Europe/Berlin').toISOString()).toBe('2026-10-31T23:00:00.000Z');
  });

  it('knows real zone names only', () => {
    expect(isTimeZone('Europe/Istanbul')).toBe(true);
    expect(isTimeZone('UTC')).toBe(true);
    expect(isTimeZone('Mars/Olympus_Mons')).toBe(false);
    expect(isTimeZone('')).toBe(false);
  });
});

describe('GET /api/recap', () => {
  it('counts the places saved during the year by month, city and category', async () => {
    const first = await savePlace(sude, '2026-01-15T10:00:00Z', { name: 'Kronotrop', city: 'İstanbul', category: 'Cafe' });
    await savePlace(sude, '2026-03-03T10:00:00Z', { name: 'Moda Sahili', city: 'İstanbul', category: 'Park', isPrivate: true });
    await savePlace(sude, '2026-03-20T10:00:00Z', { name: 'Anıtkabir', city: 'Ankara', category: 'Attraction' });
    await savePlace(sude, '2026-08-08T10:00:00Z', { name: 'Yeni yer' });
    // A place from the year before and someone else's place stay out
    await savePlace(sude, '2025-11-02T10:00:00Z', { name: 'Eski yer', city: 'İzmir', category: 'Cafe' });
    await savePlace(ali, '2026-05-05T10:00:00Z', { name: 'Ali’nin yeri', city: 'Bursa', category: 'Cafe' });

    const { status, json } = await getRecap(sude, 'year=2026&timeZone=Europe/Istanbul');
    expect(status).toBe(200);
    const data = json.data;
    expect(data.year).toBe(2026);
    expect(data.places).toBe(4);
    expect(data.months).toEqual([1, 0, 2, 0, 0, 0, 0, 1, 0, 0, 0, 0]);
    // A place without a known city counts as a place but not as a city
    expect(data.cities).toEqual([
      { city: 'İstanbul', places: 2 },
      { city: 'Ankara', places: 1 },
    ]);
    // Ties in alphabetical order; a place without a category counts as "Other"
    expect(data.categories).toEqual([
      { category: 'Attraction', places: 1 },
      { category: 'Cafe', places: 1 },
      { category: 'Other', places: 1 },
      { category: 'Park', places: 1 },
    ]);
    expect(data.firstPlace).toEqual({
      id: first,
      name: 'Kronotrop',
      category: 'Cafe',
      isPrivate: false,
      savedAt: '2026-01-15T10:00:00.000Z',
    });
    expect(data.mostVisited).toBeNull();
    expect(data.visits).toBe(0);
  });

  it('starts the year at the user’s own midnight', async () => {
    // 22:30 in London on New Year's Eve is already half past one on New Year's Day in İstanbul
    await savePlace(sude, '2025-12-31T22:30:00Z', { name: 'Yılbaşı', city: 'İstanbul' });

    const istanbul = (await getRecap(sude, 'year=2026&timeZone=Europe/Istanbul')).json.data;
    expect(istanbul.places).toBe(1);
    expect(istanbul.months[0]).toBe(1);

    const london = (await getRecap(sude, 'year=2026&timeZone=Europe/London')).json.data;
    expect(london.places).toBe(0);
    const lastYear = (await getRecap(sude, 'year=2025&timeZone=Europe/London')).json.data;
    expect(lastYear.months[11]).toBe(1);

    // Without a time zone the year follows UTC
    expect((await getRecap(sude, 'year=2025')).json.data.places).toBe(1);
  });

  it('finds the place the user went back to most', async () => {
    const kronotrop = await savePlace(sude, '2026-02-01T10:00:00Z', { name: 'Kronotrop', category: 'Cafe' });
    const moda = await savePlace(sude, '2025-06-01T10:00:00Z', { name: 'Moda Sahili', category: 'Park', isPrivate: true });
    await wentBack(sude, kronotrop, ['2026-03-01T10:00:00Z', '2026-04-01T10:00:00Z']);
    // Going back to last year's place counts, a visit from the year before doesn't
    await wentBack(sude, moda, ['2025-12-01T10:00:00Z', '2026-05-01T10:00:00Z', '2026-06-01T10:00:00Z', '2026-07-01T10:00:00Z']);

    let data = (await getRecap(sude, 'year=2026&timeZone=Europe/Istanbul')).json.data;
    expect(data.visits).toBe(5);
    expect(data.mostVisited).toEqual({ id: moda, name: 'Moda Sahili', category: 'Park', isPrivate: true, visits: 3 });

    // As often as each other: the one visited last wins
    await wentBack(sude, kronotrop, ['2026-09-01T10:00:00Z']);
    data = (await getRecap(sude, 'year=2026&timeZone=Europe/Istanbul')).json.data;
    expect(data.mostVisited).toMatchObject({ id: kronotrop, visits: 3 });
  });

  it('counts the year’s favorites, follows and photos', async () => {
    const sudesPlace = await savePlace(sude, '2026-04-01T10:00:00Z', { name: 'Kronotrop' });
    const alisPlace = await savePlace(ali, '2026-04-01T10:00:00Z', { name: 'Anıtkabir' });
    const mert = await signUp('mert@test.com', 'Mert');

    // Sude and Ali follow each other; Mert's request is still waiting
    await followUser.POST(request(`/api/users/${sude.id}/follow`, { method: 'POST', token: ali.token }), params(sude.id));
    await follower.POST(request(`/api/users/${ali.id}/follower`, { method: 'POST', token: sude.token }), params(ali.id));
    await followUser.POST(request(`/api/users/${ali.id}/follow`, { method: 'POST', token: sude.token }), params(ali.id));
    await follower.POST(request(`/api/users/${sude.id}/follower`, { method: 'POST', token: ali.token }), params(sude.id));
    await followUser.POST(request(`/api/users/${sude.id}/follow`, { method: 'POST', token: mert.token }), params(sude.id));

    // Each keeps the other's place in favorites, and Sude her own
    await favorite.POST(request(`/api/places/${alisPlace}/favorite`, { method: 'POST', token: sude.token }), params(alisPlace));
    await favorite.POST(request(`/api/places/${sudesPlace}/favorite`, { method: 'POST', token: sude.token }), params(sudesPlace));
    await favorite.POST(request(`/api/places/${sudesPlace}/favorite`, { method: 'POST', token: ali.token }), params(sudesPlace));

    await db.photo.createMany({
      data: [
        { placeId: sudesPlace, url: 'https://example.com/1.jpg', uploadedAt: new Date('2026-04-01T10:00:00Z') },
        { placeId: sudesPlace, url: 'https://example.com/2.jpg', uploadedAt: new Date('2026-04-02T10:00:00Z') },
        { placeId: alisPlace, url: 'https://example.com/3.jpg', uploadedAt: new Date('2026-04-01T10:00:00Z') },
      ],
    });
    // Everything happened in 2026
    const during2026 = new Date('2026-05-01T10:00:00Z');
    await db.follow.updateMany({ data: { createdAt: during2026 } });
    await db.favorite.updateMany({ data: { createdAt: during2026 } });

    const data = (await getRecap(sude, 'year=2026&timeZone=Europe/Istanbul')).json.data;
    expect(data).toMatchObject({ photos: 2, favorites: 2, favoritedByOthers: 1, newFollowers: 1, newFollowing: 1 });

    // None of it counts for another year
    const empty = (await getRecap(sude, 'year=2025&timeZone=Europe/Istanbul')).json.data;
    expect(empty).toMatchObject({ places: 0, photos: 0, favorites: 0, favoritedByOthers: 0, newFollowers: 0, newFollowing: 0 });
  });

  it('is empty for a year with nothing in it', async () => {
    const { status, json } = await getRecap(sude, 'year=2024&timeZone=Europe/Istanbul');
    expect(status).toBe(200);
    expect(json.data).toEqual({
      year: 2024,
      places: 0,
      months: Array(12).fill(0),
      cities: [],
      categories: [],
      firstPlace: null,
      mostVisited: null,
      visits: 0,
      photos: 0,
      favorites: 0,
      favoritedByOthers: 0,
      newFollowers: 0,
      newFollowing: 0,
    });
  });

  it('needs a signed-in user, a year and a real time zone', async () => {
    expect((await getRecap(null, 'year=2026')).status).toBe(401);
    for (const query of ['', 'year=abc', 'year=1999', 'year=2026.5']) {
      const { status, json } = await getRecap(sude, query);
      expect(status).toBe(400);
      expect(json.error).toBe('Invalid year');
    }
    const { status, json } = await getRecap(sude, 'year=2026&timeZone=Mars/Olympus_Mons');
    expect(status).toBe(400);
    expect(json.error).toBe('Unknown time zone');
  });
});
