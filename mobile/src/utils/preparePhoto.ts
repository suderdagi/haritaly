import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImageManipulatorContext } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import type { PhotoUpload } from '@/src/api/places';

// Phone photos are often several megabytes. Shrinking them before upload keeps every request well
// under the server's 4.5 MB body limit on Vercel, saves mobile data and makes them load faster for friends.
const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.7;

// Avatars are at most 88 pt wide on screen (264 px on a 3x display), so this leaves room to spare
const PROFILE_SIDE = 512;

/** Renders the edits as a JPEG file (which also converts HEIC) and frees the native image memory. */
async function saveJpeg(context: ImageManipulatorContext, name: string): Promise<PhotoUpload> {
  const image = await context.renderAsync();
  try {
    const result = await image.saveAsync({ compress: JPEG_QUALITY, format: SaveFormat.JPEG });
    return { uri: result.uri, type: 'image/jpeg', name };
  } finally {
    // Free the native image memory right away instead of waiting for garbage collection
    image.release();
    context.release();
  }
}

/** Resizes the photo (keeping its aspect ratio) and re-encodes it as JPEG. */
export async function preparePhoto(asset: ImagePickerAsset, index: number): Promise<PhotoUpload> {
  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > MAX_SIDE) {
    context.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  return saveJpeg(context, `photo-${index + 1}.jpg`);
}

/**
 * A profile photo: the middle square of the picture, at most 512 px wide. The picker already crops to a
 * square; this also covers a picture that comes back uncropped.
 */
export async function prepareProfilePhoto(asset: ImagePickerAsset): Promise<PhotoUpload> {
  const side = Math.min(asset.width, asset.height);
  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width !== asset.height) {
    context.crop({
      originX: Math.floor((asset.width - side) / 2),
      originY: Math.floor((asset.height - side) / 2),
      width: side,
      height: side,
    });
  }
  if (side > PROFILE_SIDE) {
    context.resize({ width: PROFILE_SIDE, height: PROFILE_SIDE });
  }
  return saveJpeg(context, 'profile.jpg');
}
