import { FollowStatus } from '@prisma/client';
import { prisma } from './db';
import { publicUserSelect } from './selects';
import { isBlockedEitherWay } from './blocks';
import { AuthorizationError, NotFoundError, ValidationError } from './errors';

/**
 * Following is one-way: following someone shows you the places they share, and they don't see yours
 * unless they follow you too. A follow waits for approval (PENDING) unless the followed account is
 * public. Every account starts private, so nobody's places reach a stranger without their say.
 */

/** How one person follows another, from the follower's side. */
export type FollowState = 'NONE' | FollowStatus;

const key = (followerId: number, followedId: number) => ({ followerId_followedId: { followerId, followedId } });

/** The people a user follows, approved follows only: the people whose shared places they see. */
export async function getFollowingIds(userId: number): Promise<number[]> {
  const follows = await prisma.follow.findMany({
    where: { followerId: userId, status: FollowStatus.ACCEPTED },
    select: { followedId: true },
  });
  return follows.map((f) => f.followedId);
}

/** Whether `viewerId` sees the shared places of `ownerId`: their own, or someone they follow. */
export async function canSeePlacesOf(viewerId: number, ownerId: number): Promise<boolean> {
  if (viewerId === ownerId) return true;
  const follow = await prisma.follow.findUnique({ where: key(viewerId, ownerId), select: { status: true } });
  return follow?.status === FollowStatus.ACCEPTED;
}

/** Follow someone: right away if their account is public, otherwise as a request they approve. */
export async function follow(followerId: number, followedId: number) {
  if (followerId === followedId) {
    throw new ValidationError('You cannot follow yourself');
  }

  const target = await prisma.user.findUnique({ where: { id: followedId }, select: { isPublic: true } });
  if (!target) {
    throw new NotFoundError('User not found');
  }

  // Same message whichever side blocked, so nobody can find out they were blocked
  if (await isBlockedEitherWay(followerId, followedId)) {
    throw new AuthorizationError('You cannot follow this user');
  }

  // Following twice keeps the follow or request already there
  const created = await prisma.follow.upsert({
    where: key(followerId, followedId),
    create: { followerId, followedId, status: target.isPublic ? FollowStatus.ACCEPTED : FollowStatus.PENDING },
    update: {},
  });
  return { status: created.status };
}

/** Stop following someone, or take back a request they haven't answered. */
export async function unfollow(followerId: number, followedId: number) {
  await prisma.follow.deleteMany({ where: { followerId, followedId } });
}

/** Approve someone's request to follow you. */
export async function acceptFollower(userId: number, followerId: number) {
  const request = await prisma.follow.findUnique({ where: key(followerId, userId) });
  if (!request) {
    throw new NotFoundError('Follow request not found');
  }
  if (request.status === FollowStatus.PENDING) {
    await prisma.follow.update({ where: key(followerId, userId), data: { status: FollowStatus.ACCEPTED } });
  }
}

/** Turn down someone's request to follow you, or stop them following you. */
export async function removeFollower(userId: number, followerId: number) {
  await prisma.follow.deleteMany({ where: { followerId, followedId: userId } });
}

/** Everything the People tab shows: who you follow, who follows you, and the requests either way. */
export async function listFollows(userId: number) {
  const [outgoing, incoming] = await Promise.all([
    prisma.follow.findMany({
      where: { followerId: userId },
      include: { followed: { select: publicUserSelect } },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.follow.findMany({
      where: { followedId: userId },
      include: { follower: { select: publicUserSelect } },
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  const accepted = (f: { status: FollowStatus }) => f.status === FollowStatus.ACCEPTED;
  const pending = (f: { status: FollowStatus }) => f.status === FollowStatus.PENDING;

  return {
    following: outgoing.filter(accepted).map((f) => ({ ...f.followed, since: f.updatedAt })),
    sent: outgoing.filter(pending).map((f) => ({ ...f.followed, since: f.createdAt })),
    followers: incoming.filter(accepted).map((f) => ({ ...f.follower, since: f.updatedAt })),
    requests: incoming.filter(pending).map((f) => ({ ...f.follower, since: f.createdAt })),
  };
}

/** How the viewer and each of `userIds` follow each other, for search results and profiles. */
export async function relationsWith(viewerId: number, userIds: number[]) {
  const follows = await prisma.follow.findMany({
    where: {
      OR: [
        { followerId: viewerId, followedId: { in: userIds } },
        { followedId: viewerId, followerId: { in: userIds } },
      ],
    },
    select: { followerId: true, followedId: true, status: true },
  });

  return (id: number): { youFollow: FollowState; followsYou: FollowState } => ({
    youFollow: follows.find((f) => f.followerId === viewerId && f.followedId === id)?.status ?? 'NONE',
    followsYou: follows.find((f) => f.followedId === viewerId && f.followerId === id)?.status ?? 'NONE',
  });
}

/** Approved followers and follows, for `_count` in a user select. */
export const followCounts = {
  followers: { where: { status: FollowStatus.ACCEPTED } },
  following: { where: { status: FollowStatus.ACCEPTED } },
} as const;
