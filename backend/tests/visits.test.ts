/**
 * "Yine gittim": an owner marks going back to a saved place; whoever can see the place sees how often.
 * Runs against the test database.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import * as register from '@/src/app/api/auth/register/route';
import * as places from '@/src/app/api/places/route';
import * as place from '@/src/app/api/places/[id]/route';
import * as visits from '@/src/app/api/places/[id]/visits/route';
import * as followUser from '@/src/app/api/users/[id]/follow/route';
import * as follower from '@/src/app/api/users/[id]/follower/route';
import * as feed from '@/src/app/api/feed/route';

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
type Revisits = { count: number; lastAt: string | null };

async function signUp(email: string, firstName: string): Promise<TestUser> {
  const res = await register.POST(request('/api/auth/register', { method: 'POST', body: { email, password: 'password123', firstName } }));
  const json = await res.json();
  return { token: json.data.token, id: json.data.user.id };
}

const wentAgain = (user: TestUser, placeId: number) =>
  visits.POST(request(`/api/places/${placeId}/visits`, { method: 'POST', token: user.token }), params(placeId));
const takeBack = (user: TestUser, placeId: number) =>
  visits.DELETE(request(`/api/places/${placeId}/visits`, { method: 'DELETE', token: user.token }), params(placeId));

async function revisitsSeenBy(user: TestUser, placeId: number): Promise<Revisits> {
  const res = await place.GET(request(`/api/places/${placeId}`, { token: user.token }), params(placeId));
  return (await res.json()).data.revisits;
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
let kronotrop: number;

beforeEach(async () => {
  await reset();
  sude = await signUp('sude@test.com', 'Sude');
  ali = await signUp('ali@test.com', 'Ali');
  const res = await places.POST(
    request('/api/places', { method: 'POST', token: sude.token, body: { name: 'Kronotrop', latitude: 41.03, longitude: 28.98 } })
  );
  kronotrop = (await res.json()).data.id;
  // Ali follows Sude
  await followUser.POST(request(`/api/users/${sude.id}/follow`, { method: 'POST', token: ali.token }), params(sude.id));
  await follower.POST(request(`/api/users/${ali.id}/follower`, { method: 'POST', token: sude.token }), params(ali.id));
});

afterAll(async () => {
  await reset();
  await db.$disconnect();
});

describe('going back to a place', () => {
  it('starts at none and counts each visit the owner marks', async () => {
    expect(await revisitsSeenBy(sude, kronotrop)).toEqual({ count: 0, lastAt: null });

    const res = await wentAgain(sude, kronotrop);
    expect(res.status).toBe(201);
    const { revisits } = (await res.json()).data;
    expect(revisits.count).toBe(1);
    expect(Date.now() - Date.parse(revisits.lastAt)).toBeLessThan(60_000);
  });

  it('counts two taps on the same day once', async () => {
    await wentAgain(sude, kronotrop);
    const res = await wentAgain(sude, kronotrop);
    expect(res.status).toBe(409);
    expect((await revisitsSeenBy(sude, kronotrop)).count).toBe(1);
  });

  it('counts a new day as a new visit', async () => {
    await db.visit.create({ data: { placeId: kronotrop, visitedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000) } });
    expect((await wentAgain(sude, kronotrop)).status).toBe(201);
    expect((await revisitsSeenBy(sude, kronotrop)).count).toBe(2);
  });

  it('takes back the latest visit after a mistaken tap', async () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 3600 * 1000);
    await db.visit.create({ data: { placeId: kronotrop, visitedAt: twoDaysAgo } });
    await wentAgain(sude, kronotrop);

    const res = await takeBack(sude, kronotrop);
    expect(res.status).toBe(200);
    expect((await res.json()).data.revisits).toEqual({ count: 1, lastAt: twoDaysAgo.toISOString() });

    await takeBack(sude, kronotrop);
    expect((await takeBack(sude, kronotrop)).status).toBe(404);
  });

  it('is marked by the owner only, and shown to followers', async () => {
    expect((await wentAgain(ali, kronotrop)).status).toBe(403);
    expect((await takeBack(ali, kronotrop)).status).toBe(403);

    await wentAgain(sude, kronotrop);
    expect((await revisitsSeenBy(ali, kronotrop)).count).toBe(1);

    const res = await feed.GET(request('/api/feed', { token: ali.token }));
    expect((await res.json()).data.places[0].revisits.count).toBe(1);
  });

  it('goes away with the place', async () => {
    await wentAgain(sude, kronotrop);
    await place.DELETE(request(`/api/places/${kronotrop}`, { method: 'DELETE', token: sude.token }), params(kronotrop));
    expect(await db.visit.count()).toBe(0);
  });
});
