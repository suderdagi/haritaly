import { NextRequest } from 'next/server';
import { db } from '@/src/lib/db';
import { AuthenticationError, ConflictError } from '@/src/lib/errors';
import { DeleteAccountSchema, UpdateProfileSchema } from '@/src/lib/validators';
import { accountSelect } from '@/src/lib/selects';
import { isUsernameTaken } from '@/src/lib/usernames';
import { deleteAccount } from '@/src/lib/account';
import { followCounts } from '@/src/lib/follows';
import { fail, ok, requireAuth } from '@/src/lib/http';

const profileSelect = {
  ...accountSelect,
  createdAt: true,
  _count: { select: { places: true, ...followCounts } },
} as const;

export async function GET(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const user = await db.user.findUnique({ where: { id: userId }, select: profileSelect });

    // The account was deleted, for example on another phone: the sign-in it gave this one is over too,
    // and a 401 sends the app back to the login screen
    if (!user) {
      throw new AuthenticationError('Invalid or expired token');
    }

    return ok(user);
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const data = UpdateProfileSchema.parse(await req.json());

    const user = await db
      .$transaction(async (tx) => {
        if (data.isPublic) {
          // Going public lets in everyone who was waiting, as if the account had been public all along
          await tx.follow.updateMany({ where: { followedId: userId, status: 'PENDING' }, data: { status: 'ACCEPTED' } });
        }
        return tx.user.update({ where: { id: userId }, data, select: profileSelect });
      })
      .catch((error) => {
        if (isUsernameTaken(error)) throw new ConflictError('This username is taken');
        throw error;
      });
    return ok(user);
  } catch (error) {
    return fail(error);
  }
}

// DELETE /api/users/profile { password } — permanently delete the account and everything in it
export async function DELETE(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    const { password } = DeleteAccountSchema.parse(await req.json());

    await deleteAccount(userId, password);
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
