import { NextRequest } from 'next/server';
import { ValidationError } from '@/src/lib/errors';
import { removeProfilePhoto, setProfilePhoto } from '@/src/lib/profile';
import { fail, ok, requireAuth } from '@/src/lib/http';

// POST /api/users/profile/photo — multipart/form-data with one `photo` field; replaces the profile photo
// and returns the profile
export async function POST(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);

    // A body that isn't a form (JSON, or nothing) has no photo in it either
    const photo = (await req.formData().catch(() => null))?.get('photo');
    if (!(photo instanceof File)) {
      throw new ValidationError('No photo provided');
    }

    return ok(await setProfilePhoto(userId, photo));
  } catch (error) {
    return fail(error);
  }
}

// DELETE /api/users/profile/photo — removes the photo, so the profile shows initials again
export async function DELETE(req: NextRequest) {
  try {
    const { id: userId } = requireAuth(req);
    return ok(await removeProfilePhoto(userId));
  } catch (error) {
    return fail(error);
  }
}
