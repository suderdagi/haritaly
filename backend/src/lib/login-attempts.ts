import { NextRequest } from 'next/server';
import { db } from './db';
import { TooManyRequestsError } from './errors';
import { log } from './log';

// Within this window, an email can be tried this many times with a wrong password, and one address
// (a home or office network can have several people) a few times more across all emails
const WINDOW_MS = 15 * 60 * 1000;
const PER_EMAIL = 10;
const PER_ADDRESS = 50;
const KEEP_MS = 24 * 60 * 60 * 1000;

/** Where the request came from, as the hosting platform reports it. */
function addressOf(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || null;
}

const keysFor = (req: NextRequest, email: string) => {
  const address = addressOf(req);
  return { email: `email:${email}`, address: address ? `ip:${address}` : null };
};

/**
 * Stops password guessing: after too many wrong passwords for an email, or from one address, sign-in is
 * refused for a while, even with the right password. Checked before the password, so a refusal says
 * nothing about whether it was right.
 */
export async function ensureSignInAllowed(req: NextRequest, email: string): Promise<void> {
  const keys = keysFor(req, email);
  const since = new Date(Date.now() - WINDOW_MS);
  const [forEmail, fromAddress] = await Promise.all([
    db.loginAttempt.count({ where: { key: keys.email, createdAt: { gte: since } } }),
    keys.address ? db.loginAttempt.count({ where: { key: keys.address, createdAt: { gte: since } } }) : 0,
  ]);
  if (forEmail >= PER_EMAIL || fromAddress >= PER_ADDRESS) {
    // Someone may be guessing passwords. The email is masked in the log and the address isn't written at all.
    log.warn('sign_in_locked', { email, limit: forEmail >= PER_EMAIL ? 'email' : 'address' });
    throw new TooManyRequestsError('Too many sign-in attempts. Try again in 15 minutes.');
  }
}

/** Counts a wrong password against the email and the address, and forgets attempts older than a day. */
export async function recordFailedSignIn(req: NextRequest, email: string): Promise<void> {
  const keys = keysFor(req, email);
  await db.loginAttempt.createMany({
    data: [{ key: keys.email }, ...(keys.address ? [{ key: keys.address }] : [])],
  });
  await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_MS) } } });
}

/** After a successful sign-in, earlier mistakes with that email no longer count. */
export async function clearFailedSignIns(email: string): Promise<void> {
  await db.loginAttempt.deleteMany({ where: { key: `email:${email}` } });
}
