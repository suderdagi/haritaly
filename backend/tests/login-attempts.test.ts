/**
 * Password guessing: wrong passwords are counted per email and per address, and too many in 15 minutes
 * shut sign-in for a while. Runs against the test database.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import * as register from '@/src/app/api/auth/register/route';
import * as login from '@/src/app/api/auth/login/route';

process.env.JWT_SECRET ??= 'test-secret';

const RIGHT = 'password123';

function signIn(email: string, password: string, address?: string) {
  return login.POST(
    new NextRequest('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(address ? { 'x-forwarded-for': `${address}, 10.0.0.1` } : {}) },
      body: JSON.stringify({ email, password }),
    })
  );
}

async function guess(times: number, email: string, address?: string) {
  for (let i = 0; i < times; i++) expect((await signIn(email, 'wrong-password', address)).status).toBe(401);
}

async function reset() {
  await db.loginAttempt.deleteMany();
  await db.place.deleteMany();
  await db.user.deleteMany();
}

beforeEach(async () => {
  await reset();
  await register.POST(
    new NextRequest('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'sude@test.com', password: RIGHT, firstName: 'Sude' }),
    })
  );
});

afterAll(async () => {
  await reset();
  await db.$disconnect();
});

describe('sign-in attempts', () => {
  it('shut an email for a while after 10 wrong passwords, even for the right one', async () => {
    await guess(10, 'sude@test.com');
    const res = await signIn('sude@test.com', RIGHT);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe('Too many sign-in attempts. Try again in 15 minutes.');
  });

  it('are forgotten after a successful sign-in', async () => {
    await guess(9, 'sude@test.com');
    expect((await signIn('sude@test.com', RIGHT)).status).toBe(200);
    await guess(9, 'sude@test.com');
    expect((await signIn('sude@test.com', RIGHT)).status).toBe(200);
  });

  it('only count the last 15 minutes', async () => {
    const earlier = new Date(Date.now() - 20 * 60 * 1000);
    await db.loginAttempt.createMany({ data: Array.from({ length: 10 }, () => ({ key: 'email:sude@test.com', createdAt: earlier })) });
    expect((await signIn('sude@test.com', RIGHT)).status).toBe(200);
  });

  it('shut one address that tries many emails, and only that address', async () => {
    for (let i = 0; i < 50; i++) {
      expect((await signIn(`guess${i}@test.com`, 'wrong-password', '203.0.113.7')).status).toBe(401);
    }
    expect((await signIn('sude@test.com', RIGHT, '203.0.113.7')).status).toBe(429);
    expect((await signIn('sude@test.com', RIGHT, '198.51.100.4')).status).toBe(200);
  });
});
