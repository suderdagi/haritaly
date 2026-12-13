/**
 * Integration tests for profile photos: uploading, replacing and removing one, and that a photo link is no
 * longer taken. Like api.test.ts, these run the real route handlers against a disposable PostgreSQL
 * database; with no Blob store connected, photos go to public/uploads on local disk.
 */
import { existsSync } from 'fs';
import path from 'path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { deletePhotoFiles } from '@/src/lib/storage';
import * as register from '@/src/app/api/auth/register/route';
import * as profile from '@/src/app/api/users/profile/route';
import * as photo from '@/src/app/api/users/profile/photo/route';
import * as userProfile from '@/src/app/api/users/[id]/route';

process.env.JWT_SECRET ??= 'test-secret';

type TestUser = { token: string; id: number };

function request(urlPath: string, opts: { method?: string; token?: string; body?: unknown } = {}) {
  return new NextRequest(`http://localhost${urlPath}`, {
    method: opts.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
}

async function signUp(email: string, firstName: string): Promise<TestUser> {
  const res = await register.POST(
    request('/api/auth/register', { method: 'POST', body: { email, password: 'password123', firstName } })
  );
  const json = await res.json();
  return { token: json.data.token, id: json.data.user.id };
}

// A JPEG's first bytes are enough for the server's check
const jpeg = () =>
  new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 2, 3])], 'me.jpg', {
    type: 'image/jpeg',
  });

async function upload(user: TestUser | null, file?: File) {
  const form = new FormData();
  if (file) form.append('photo', file);
  const res = await photo.POST(
    new NextRequest('http://localhost/api/users/profile/photo', {
      method: 'POST',
      headers: user ? { authorization: `Bearer ${user.token}` } : {},
      body: form,
    })
  );
  return { status: res.status, json: await res.json() };
}

const removePhoto = async (user: TestUser) => {
  const res = await photo.DELETE(request('/api/users/profile/photo', { method: 'DELETE', token: user.token }));
  return { status: res.status, json: await res.json() };
};

const onDisk = (url: string) => existsSync(path.join(process.cwd(), 'public', url));
const storedPhoto = async (user: TestUser) =>
  (await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { profilePicture: true } })).profilePicture;

let sude: TestUser;
let ali: TestUser;

async function reset() {
  const left = await db.user.findMany({ where: { profilePicture: { not: null } }, select: { profilePicture: true } });
  await deletePhotoFiles(left.map((u) => u.profilePicture!));
  // Places, follows and everything else a user has go with them (ON DELETE CASCADE)
  await db.user.deleteMany();
}

beforeEach(async () => {
  await reset();
  sude = await signUp('sude@test.com', 'Sude');
  ali = await signUp('ali@test.com', 'Ali');
});

afterAll(async () => {
  await reset();
  await db.$disconnect();
});

describe('profile photos', () => {
  it('uploads a photo that the profile and other people see', async () => {
    const { status, json } = await upload(sude, jpeg());

    expect(status).toBe(200);
    const url = json.data.profilePicture;
    expect(url).toMatch(/^\/uploads\/[0-9a-f-]{36}\.jpg$/);
    expect(onDisk(url)).toBe(true);
    // The same shape as GET /api/users/profile, so the app can show it right away
    expect(json.data).toMatchObject({ id: sude.id, email: 'sude@test.com', _count: { places: 0 } });

    const seenByAli = await userProfile.GET(request(`/api/users/${sude.id}`, { token: ali.token }), {
      params: Promise.resolve({ id: String(sude.id) }),
    });
    expect((await seenByAli.json()).data.profilePicture).toBe(url);
  });

  it('replaces the old photo and deletes its file', async () => {
    const first = (await upload(sude, jpeg())).json.data.profilePicture;
    const second = (await upload(sude, jpeg())).json.data.profilePicture;

    expect(second).not.toBe(first);
    expect(onDisk(first)).toBe(false);
    expect(onDisk(second)).toBe(true);
    expect(await storedPhoto(sude)).toBe(second);
  });

  it('removes the photo and its file', async () => {
    const url = (await upload(sude, jpeg())).json.data.profilePicture;

    const { status, json } = await removePhoto(sude);
    expect(status).toBe(200);
    expect(json.data.profilePicture).toBeNull();
    expect(onDisk(url)).toBe(false);

    // Removing it again is harmless
    expect((await removePhoto(sude)).status).toBe(200);
  });

  it('refuses a file that is not an image, and a request without a photo', async () => {
    const page = new File(['<html><body>hi</body></html>'], 'me.jpg', { type: 'image/jpeg' });
    const notImage = await upload(sude, page);
    expect(notImage.status).toBe(400);
    expect(notImage.json.error).toBe('Only JPEG, PNG, WEBP or HEIC images are allowed');

    const empty = await upload(sude);
    expect(empty.status).toBe(400);
    expect(empty.json.error).toBe('No photo provided');

    const asJson = await photo.POST(
      request('/api/users/profile/photo', { method: 'POST', token: sude.token, body: { photo: 'https://example.com/a.jpg' } })
    );
    expect(asJson.status).toBe(400);
    expect(await storedPhoto(sude)).toBeNull();
  });

  it('needs a signed-in user', async () => {
    expect((await upload(null, jpeg())).status).toBe(401);
  });

  it('ignores a photo link sent with a profile update', async () => {
    const res = await profile.PUT(
      request('/api/users/profile', {
        method: 'PUT',
        token: sude.token,
        body: { bio: 'Kahve ve deniz', profilePicture: 'https://tracker.example.com/pixel.png' },
      })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.bio).toBe('Kahve ve deniz');
    expect(json.data.profilePicture).toBeNull();
    expect(await storedPhoto(sude)).toBeNull();
  });

  it('deletes the photo file with the account', async () => {
    const url = (await upload(sude, jpeg())).json.data.profilePicture;

    const res = await profile.DELETE(
      request('/api/users/profile', { method: 'DELETE', token: sude.token, body: { password: 'password123' } })
    );

    expect(res.status).toBe(200);
    expect(onDisk(url)).toBe(false);
  });
});
