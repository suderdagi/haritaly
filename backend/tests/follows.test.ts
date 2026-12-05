/**
 * Integration tests for following. Like api.test.ts, these run the real route handlers against a
 * disposable PostgreSQL database.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import * as register from '@/src/app/api/auth/register/route';
import * as places from '@/src/app/api/places/route';
import * as place from '@/src/app/api/places/[id]/route';
import * as follows from '@/src/app/api/follows/route';
import * as followUser from '@/src/app/api/users/[id]/follow/route';
import * as follower from '@/src/app/api/users/[id]/follower/route';
import * as block from '@/src/app/api/users/[id]/block/route';
import * as profile from '@/src/app/api/users/profile/route';
import * as userProfile from '@/src/app/api/users/[id]/route';
import * as userPlaces from '@/src/app/api/users/[id]/places/route';
import * as userSearch from '@/src/app/api/users/search/route';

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
type Person = { id: number; firstName: string; password?: string };
type Lists = { following: Person[]; followers: Person[]; sent: Person[]; requests: Person[] };

async function signUp(email: string, firstName: string): Promise<TestUser> {
  const res = await register.POST(
    request('/api/auth/register', { method: 'POST', body: { email, password: 'password123', firstName } })
  );
  const json = await res.json();
  return { token: json.data.token, id: json.data.user.id };
}

async function askToFollow(a: TestUser, b: TestUser) {
  const res = await followUser.POST(request(`/api/users/${b.id}/follow`, { method: 'POST', token: a.token }), params(b.id));
  return { status: res.status, data: (await res.json()).data };
}

const unfollow = (a: TestUser, b: TestUser) =>
  followUser.DELETE(request(`/api/users/${b.id}/follow`, { method: 'DELETE', token: a.token }), params(b.id));

const approve = (user: TestUser, who: TestUser) =>
  follower.POST(request(`/api/users/${who.id}/follower`, { method: 'POST', token: user.token }), params(who.id));

const removeFollower = (user: TestUser, who: TestUser) =>
  follower.DELETE(request(`/api/users/${who.id}/follower`, { method: 'DELETE', token: user.token }), params(who.id));

async function lists(user: TestUser): Promise<Lists> {
  const res = await follows.GET(request('/api/follows', { token: user.token }));
  return (await res.json()).data;
}

const names = (people: Person[]) => people.map((p) => p.firstName);

async function savePlace(user: TestUser, name: string) {
  const res = await places.POST(
    request('/api/places', { method: 'POST', token: user.token, body: { name, latitude: 41.03, longitude: 28.98 } })
  );
  return (await res.json()).data.id as number;
}

/** What `viewer` gets when opening `owner`'s places: 200 with places, or 403. */
async function seesPlacesOf(viewer: TestUser, owner: TestUser) {
  const res = await userPlaces.GET(request(`/api/users/${owner.id}/places`, { token: viewer.token }), params(owner.id));
  return res.status === 200;
}

const setPublic = (user: TestUser, isPublic: boolean) =>
  profile.PUT(request('/api/users/profile', { method: 'PUT', token: user.token, body: { isPublic } }));

async function reset() {
  await db.block.deleteMany();
  await db.favorite.deleteMany();
  await db.photo.deleteMany();
  await db.place.deleteMany();
  await db.follow.deleteMany();
  await db.user.deleteMany();
}

let sude: TestUser;
let ali: TestUser;
let ayse: TestUser;
let alisPlace: number;

beforeEach(async () => {
  await reset();
  sude = await signUp('sude@test.com', 'Sude');
  ali = await signUp('ali@test.com', 'Ali');
  ayse = await signUp('ayse@test.com', 'Ayşe');
  alisPlace = await savePlace(ali, 'Moda Sahili');
  await savePlace(sude, 'Kronotrop');
});

afterAll(async () => {
  await reset();
  await db.$disconnect();
});

describe('following a private account', () => {
  it('sends a request, and shows the places only once it is approved', async () => {
    expect(await askToFollow(sude, ali)).toEqual({ status: 200, data: { status: 'PENDING' } });
    expect(await seesPlacesOf(sude, ali)).toBe(false);
    expect(names((await lists(ali)).requests)).toEqual(['Sude']);
    expect(names((await lists(sude)).sent)).toEqual(['Ali']);

    expect((await approve(ali, sude)).status).toBe(200);

    expect(await seesPlacesOf(sude, ali)).toBe(true);
    expect(names((await lists(sude)).following)).toEqual(['Ali']);
    expect(names((await lists(ali)).followers)).toEqual(['Sude']);
    expect((await lists(ali)).requests).toEqual([]);
  });

  it('is one-way: the person you follow does not see your places', async () => {
    await askToFollow(sude, ali);
    await approve(ali, sude);

    expect(await seesPlacesOf(sude, ali)).toBe(true);
    expect(await seesPlacesOf(ali, sude)).toBe(false);
  });

  it('lets the request be turned down or taken back', async () => {
    await askToFollow(sude, ali);
    expect((await removeFollower(ali, sude)).status).toBe(200);
    expect((await lists(ali)).requests).toEqual([]);

    await askToFollow(sude, ali);
    expect((await unfollow(sude, ali)).status).toBe(200);
    expect((await lists(ali)).requests).toEqual([]);
    expect((await approve(ali, sude)).status).toBe(404);
  });

  it('keeps the first request when asked twice', async () => {
    await askToFollow(sude, ali);
    expect((await askToFollow(sude, ali)).data).toEqual({ status: 'PENDING' });
    expect(await db.follow.count()).toBe(1);
  });
});

describe('following a public account', () => {
  it('needs no approval', async () => {
    await setPublic(ali, true);

    expect((await askToFollow(sude, ali)).data).toEqual({ status: 'ACCEPTED' });
    expect(await seesPlacesOf(sude, ali)).toBe(true);
  });

  it('lets in everyone who was waiting when the account goes public', async () => {
    await askToFollow(sude, ali);
    await askToFollow(ayse, ali);

    const res = await setPublic(ali, true);
    expect((await res.json()).data).toMatchObject({ isPublic: true, _count: { followers: 2 } });

    expect(await seesPlacesOf(sude, ali)).toBe(true);
    expect(await seesPlacesOf(ayse, ali)).toBe(true);
  });

  it('keeps approved followers when the account goes private again', async () => {
    await setPublic(ali, true);
    await askToFollow(sude, ali);
    await setPublic(ali, false);

    expect(await seesPlacesOf(sude, ali)).toBe(true);
    expect((await askToFollow(ayse, ali)).data).toEqual({ status: 'PENDING' });
  });
});

describe('ending a follow', () => {
  it('hides the places again when you unfollow', async () => {
    await askToFollow(sude, ali);
    await approve(ali, sude);

    await unfollow(sude, ali);

    expect(await seesPlacesOf(sude, ali)).toBe(false);
    const res = await place.GET(request(`/api/places/${alisPlace}`, { token: sude.token }), params(alisPlace));
    expect(res.status).toBe(403);
  });

  it('hides your places from a follower you remove', async () => {
    await askToFollow(ali, sude);
    await approve(sude, ali);

    expect((await removeFollower(sude, ali)).status).toBe(200);

    expect(await seesPlacesOf(ali, sude)).toBe(false);
    expect((await lists(sude)).followers).toEqual([]);
  });
});

describe('who can follow', () => {
  it('refuses yourself and people who do not exist', async () => {
    expect((await askToFollow(sude, sude)).status).toBe(400);
    expect((await askToFollow(sude, { id: 999_999, token: '' })).status).toBe(404);
  });

  it('refuses either side of a block with the same answer', async () => {
    await block.POST(request(`/api/users/${ali.id}/block`, { method: 'POST', token: sude.token }), params(ali.id));

    expect((await askToFollow(ali, sude)).status).toBe(403);
    expect((await askToFollow(sude, ali)).status).toBe(403);
  });
});

describe('profiles and search', () => {
  it('count approved followers and follows only, and say how you follow each other', async () => {
    await askToFollow(sude, ali);
    await approve(ali, sude);
    await askToFollow(ali, sude); // still waiting for Sude
    await askToFollow(ayse, ali);
    await approve(ali, ayse);

    let res: Response = await userProfile.GET(request(`/api/users/${ali.id}`, { token: sude.token }), params(ali.id));
    const alisProfile = (await res.json()).data;
    expect(alisProfile).toMatchObject({
      firstName: 'Ali',
      isPublic: false,
      _count: { places: 1, followers: 2, following: 0 },
      relation: { youFollow: 'ACCEPTED', followsYou: 'PENDING' },
    });
    expect(alisProfile).not.toHaveProperty('password');

    res = await userSearch.GET(request('/api/users/search?q=ali', { token: sude.token }));
    expect((await res.json()).data).toMatchObject([{ id: ali.id, relation: { youFollow: 'ACCEPTED', followsYou: 'PENDING' } }]);

    res = await profile.GET(request('/api/users/profile', { token: ali.token }));
    expect((await res.json()).data).toMatchObject({ _count: { places: 1, followers: 2, following: 0 } });
  });

  it('never put passwords in the lists', async () => {
    await askToFollow(sude, ali);
    await approve(ali, sude);

    const all = Object.values(await lists(ali)).flat() as Person[];
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((p) => p.password === undefined)).toBe(true);
  });
});

describe('usernames', () => {
  const rename = (user: TestUser, username: string) =>
    profile.PUT(request('/api/users/profile', { method: 'PUT', token: user.token, body: { username } }));

  it('can be changed, typed with an @ or in capitals', async () => {
    const res = await rename(sude, '@Sude.E');
    expect(res.status).toBe(200);
    expect((await res.json()).data.username).toBe('sude.e');
  });

  it('must follow the rules and be free', async () => {
    expect((await rename(sude, 'su')).status).toBe(400);
    expect((await rename(sude, 'sude..e')).status).toBe(400);

    // Ali tries Sude's, made from her name at sign-up
    const res = await rename(ali, 'sude');
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('This username is taken');
  });
});

describe('email addresses', () => {
  const search = async (viewer: TestUser, q: string) => {
    const res = await userSearch.GET(request(`/api/users/search?q=${encodeURIComponent(q)}`, { token: viewer.token }));
    return (await res.json()).data as { id: number; firstName: string; email?: string }[];
  };

  it('find their owner only when typed in full', async () => {
    expect((await search(sude, 'ALI@test.com')).map((p) => p.firstName)).toEqual(['Ali']);
    // Part of an address finds nobody, so addresses can't be collected by searching
    expect(await search(sude, 'test.com')).toEqual([]);
    expect(await search(sude, '@test')).toEqual([]);
  });

  it('are never shown to other people', async () => {
    await askToFollow(sude, ali);
    await approve(ali, sude);

    const found = await search(sude, 'ali');
    const res = await userPlaces.GET(request(`/api/users/${ali.id}/places`, { token: sude.token }), params(ali.id));
    const placeOwner = (await res.json()).data[0].user;
    const profileRes = await userProfile.GET(request(`/api/users/${ali.id}`, { token: sude.token }), params(ali.id));
    const people = [...found, placeOwner, (await profileRes.json()).data, ...Object.values(await lists(ali)).flat()];

    expect(people.length).toBeGreaterThan(3);
    expect(people.every((person) => person.email === undefined)).toBe(true);

    // Your own account still has yours
    const own = await profile.GET(request('/api/users/profile', { token: sude.token }));
    expect((await own.json()).data.email).toBe('sude@test.com');
  });

  it('give way to usernames and full names in search', async () => {
    await profile.PUT(request('/api/users/profile', { method: 'PUT', token: ali.token, body: { lastName: 'Kaya', username: 'kayali' } }));
    expect((await search(sude, '@kay')).map((p) => p.firstName)).toEqual(['Ali']);
    expect((await search(sude, 'ali kay')).map((p) => p.firstName)).toEqual(['Ali']);
    expect(await search(sude, 'ali yılmaz')).toEqual([]);
  });
});
