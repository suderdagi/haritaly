/**
 * Integration tests for the feed. Like api.test.ts, these run the real route handlers against a
 * disposable PostgreSQL database.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import * as register from '@/src/app/api/auth/register/route';
import * as places from '@/src/app/api/places/route';
import * as friends from '@/src/app/api/friends/route';
import * as accept from '@/src/app/api/friends/[id]/accept/route';
import * as block from '@/src/app/api/users/[id]/block/route';
import * as feed from '@/src/app/api/feed/route';

process.env.JWT_SECRET ??= 'test-secret';

function request(path: string, opts: { method?: string; token?: string; body?: unknown } = {}) {
  return new NextRequest(`http://localhost${path}`, {
    method: opts.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
}

const params = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });

type TestUser = { token: string; id: number };
type FeedPage = { places: { id: number; name: string; userId: number }[]; nextCursor: string | null };

async function signUp(email: string, firstName: string): Promise<TestUser> {
  const res = await register.POST(
    request('/api/auth/register', { method: 'POST', body: { email, password: 'password123', firstName } })
  );
  const json = await res.json();
  return { token: json.data.token, id: json.data.user.id };
}

async function makeFriends(a: TestUser, b: TestUser) {
  const res = await friends.POST(request('/api/friends', { method: 'POST', token: a.token, body: { receiverId: b.id } }));
  const requestId = (await res.json()).data.id;
  await accept.POST(request(`/api/friends/${requestId}/accept`, { method: 'POST', token: b.token }), params(requestId));
}

async function savePlace(user: TestUser, name: string, extra: Record<string, unknown> = {}) {
  const res = await places.POST(
    request('/api/places', {
      method: 'POST',
      token: user.token,
      body: { name, latitude: 41.03, longitude: 28.98, ...extra },
    })
  );
  return (await res.json()).data.id as number;
}

async function getFeed(user: TestUser, query = ''): Promise<{ status: number; page: FeedPage }> {
  const res = await feed.GET(request(`/api/feed${query}`, { token: user.token }));
  return { status: res.status, page: (await res.json()).data };
}

/** Every place in the feed, following the cursor page by page. */
async function readWholeFeed(user: TestUser, limit: number) {
  const names: string[] = [];
  let cursor: string | null = null;
  do {
    const { page } = await getFeed(user, `?limit=${limit}${cursor ? `&cursor=${cursor}` : ''}`);
    names.push(...page.places.map((p) => p.name));
    cursor = page.nextCursor;
  } while (cursor);
  return names;
}

async function reset() {
  await db.block.deleteMany();
  await db.favorite.deleteMany();
  await db.photo.deleteMany();
  await db.place.deleteMany();
  await db.friendship.deleteMany();
  await db.user.deleteMany();
}

let sude: TestUser;
let ali: TestUser;
let ayse: TestUser;

beforeEach(async () => {
  await reset();
  sude = await signUp('sude@test.com', 'Sude');
  ali = await signUp('ali@test.com', 'Ali');
  ayse = await signUp('ayse@test.com', 'Ayşe');
});

afterAll(async () => {
  await reset();
  await db.$disconnect();
});

describe('feed', () => {
  it('requires authentication', async () => {
    const res = await feed.GET(request('/api/feed'));
    expect(res.status).toBe(401);
  });

  it('is empty without friends', async () => {
    await savePlace(ali, 'Kronotrop');

    const { status, page } = await getFeed(sude);
    expect(status).toBe(200);
    expect(page).toEqual({ places: [], nextCursor: null });
  });

  it("shows friends' shared places newest first, without your own, private or strangers' places", async () => {
    await makeFriends(sude, ali);
    await savePlace(ali, 'Moda Sahili');
    await savePlace(sude, 'Kronotrop');
    await savePlace(ali, 'Galata Kulesi');
    await savePlace(ali, 'Secret garden', { isPrivate: true });
    await savePlace(ayse, 'Maçka Parkı'); // Ayşe is not Sude's friend

    const { page } = await getFeed(sude);
    expect(page.places.map((p) => p.name)).toEqual(['Galata Kulesi', 'Moda Sahili']);
    expect(page.places[0]).toMatchObject({ userId: ali.id, user: { firstName: 'Ali' } });
    expect(page.places[0]).not.toHaveProperty('user.password');
    expect(page.nextCursor).toBeNull();
  });

  it('pages through every place exactly once, even places saved in the same millisecond', async () => {
    await makeFriends(sude, ali);
    await makeFriends(sude, ayse);
    for (const [user, name] of [
      [ali, 'One'],
      [ayse, 'Two'],
      [ali, 'Three'],
      [ayse, 'Four'],
      [ali, 'Five'],
    ] as const) {
      await savePlace(user, name);
    }
    // Three places with the same timestamp: only their IDs tell them apart
    const sameMoment = new Date('2026-12-01T12:00:00.000Z');
    await db.place.updateMany({ where: { name: { in: ['Two', 'Three', 'Four'] } }, data: { createdAt: sameMoment } });
    await db.place.updateMany({ where: { name: 'One' }, data: { createdAt: new Date('2026-11-30T12:00:00.000Z') } });

    expect(await readWholeFeed(sude, 2)).toEqual(['Five', 'Four', 'Three', 'Two', 'One']);
    expect(await readWholeFeed(sude, 1)).toEqual(['Five', 'Four', 'Three', 'Two', 'One']);
  });

  it('continues after the last place you saw when a friend saves a new one in between', async () => {
    await makeFriends(sude, ali);
    for (const name of ['One', 'Two', 'Three']) await savePlace(ali, name);

    const first = await getFeed(sude, '?limit=2');
    expect(first.page.places.map((p) => p.name)).toEqual(['Three', 'Two']);

    await savePlace(ali, 'Four');

    const second = await getFeed(sude, `?limit=2&cursor=${first.page.nextCursor}`);
    expect(second.page.places.map((p) => p.name)).toEqual(['One']);
    expect(second.page.nextCursor).toBeNull();
  });

  it("drops someone's places once either of you blocks the other", async () => {
    await makeFriends(sude, ali);
    await makeFriends(sude, ayse);
    await savePlace(ali, 'Moda Sahili');
    await savePlace(ayse, 'Maçka Parkı');

    await block.POST(request(`/api/users/${ali.id}/block`, { method: 'POST', token: sude.token }), params(ali.id));
    await block.POST(request(`/api/users/${sude.id}/block`, { method: 'POST', token: ayse.token }), params(sude.id));

    const { page } = await getFeed(sude);
    expect(page.places).toEqual([]);
  });

  it('rejects a cursor it did not make', async () => {
    await makeFriends(sude, ali);
    for (const cursor of ['abc', '1764770400000', '-5.3', '1764770400000.9999999999']) {
      const { status } = await getFeed(sude, `?cursor=${cursor}`);
      expect(status).toBe(400);
    }
  });
});
