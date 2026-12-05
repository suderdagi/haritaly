import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { db } from '@/src/lib/db';
import { hashPassword } from '@/src/lib/auth';
import { generateToken } from '@/src/lib/jwt';
import { RegisterSchema } from '@/src/lib/validators';
import { ConflictError } from '@/src/lib/errors';
import { accountSelect } from '@/src/lib/selects';
import { isUsernameTaken, nextFreeUsername, usernameFromName } from '@/src/lib/usernames';
import { fail, ok } from '@/src/lib/http';

/** The first username made from `base` that nobody has. */
async function freeUsername(base: string): Promise<string> {
  const taken = await db.user.findMany({ where: { username: { startsWith: base } }, select: { username: true } });
  return nextFreeUsername(base, new Set(taken.map((user) => user.username)));
}

export async function POST(req: NextRequest) {
  try {
    const { email, password, firstName, lastName } = RegisterSchema.parse(await req.json());

    const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      throw new ConflictError('This email is already registered');
    }

    const data = {
      email,
      password: await hashPassword(password),
      firstName: firstName || null,
      lastName: lastName || null,
    };
    // A username made from the name, which the owner can change later. Someone signing up with the
    // same name at the same moment can take it first; then the next free one is used.
    const base = usernameFromName(firstName, lastName);
    let user;
    for (let attempt = 0; !user; attempt++) {
      user = await db.user
        .create({ data: { ...data, username: await freeUsername(base) }, select: accountSelect })
        .catch((error) => {
          if (isUsernameTaken(error) && attempt < 4) return undefined;
          // A double tap sends the form twice: the first request has just created the account
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            throw new ConflictError('This email is already registered');
          }
          throw error;
        });
    }

    const token = generateToken({ id: user.id, email: user.email });
    return ok({ user, token }, 201);
  } catch (error) {
    return fail(error);
  }
}
