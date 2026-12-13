import { prisma } from './db';
import { AuthenticationError } from './errors';
import { followCounts } from './follows';
import { accountSelect } from './selects';
import { deletePhotoFiles, savePhoto, validatePhoto } from './storage';

/** The signed-in user's own profile, as GET /api/users/profile returns it. */
export const profileSelect = {
  ...accountSelect,
  createdAt: true,
  _count: { select: { places: true, ...followCounts } },
} as const;

/** The current photo, or an error that sends the app back to sign-in when the account is gone. */
async function currentPhoto(userId: number): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { profilePicture: true } });
  // Deleted on another phone: the sign-in this one holds is over too
  if (!user) throw new AuthenticationError('Invalid or expired token');
  return user.profilePicture;
}

/**
 * Replaces the profile photo with an uploaded image. The server checks and stores the file itself, like
 * place photos: a profile picture is never a link to another site, which could change after the fact
 * or show that site who opened a profile.
 */
export async function setProfilePhoto(userId: number, file: File) {
  await validatePhoto(file);
  const previous = await currentPhoto(userId);

  const url = await savePhoto(file, 'avatars');
  let user;
  try {
    user = await prisma.user.update({ where: { id: userId }, data: { profilePicture: url }, select: profileSelect });
  } catch (error) {
    // Nothing points at the new file, so it doesn't stay behind
    await deletePhotoFiles([url]);
    throw error;
  }

  if (previous) await deletePhotoFiles([previous]);
  return user;
}

/** Removes the profile photo; the profile shows initials again. */
export async function removeProfilePhoto(userId: number) {
  const previous = await currentPhoto(userId);
  const user = await prisma.user.update({ where: { id: userId }, data: { profilePicture: null }, select: profileSelect });

  if (previous) await deletePhotoFiles([previous]);
  return user;
}
