import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';
import { del, put } from '@vercel/blob';
import { ValidationError } from './errors';
import { log } from './log';

const MAX_SIZE_BYTES = 5 * 1024 * 1024;

type ImageType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/heic';

const EXTENSIONS: Record<ImageType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
};

const NOT_AN_IMAGE = 'Only JPEG, PNG, WEBP or HEIC images are allowed';

// HEIC files are ISO media files: an "ftyp" box whose brand says which kind. Photos from an iPhone are "heic".
const HEIC_BRANDS = ['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx', 'mif1', 'msf1'];

/**
 * Reads the image format from a file's first bytes. The type a client declares is only a claim: any file
 * can be sent as "image/jpeg". The bytes decide whether it is stored, and the type it is served with.
 */
export function sniffImageType(bytes: Uint8Array): ImageType | null {
  const text = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (text(0, 8) === '\x89PNG\r\n\x1a\n') return 'image/png';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return 'image/webp';
  if (text(4, 8) === 'ftyp' && HEIC_BRANDS.includes(text(8, 12))) return 'image/heic';
  return null;
}

async function imageTypeOf(file: File): Promise<ImageType | null> {
  return sniffImageType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
}

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

/**
 * Where photos are stored:
 * - Vercel Blob when a Blob store is connected to the project (production). Vercel's file system
 *   is read-only and reset on every deployment, so files can't be kept on disk there.
 *   Newer stores are connected with BLOB_STORE_ID and the SDK signs in with the deployment's
 *   OIDC token; older ones get a BLOB_READ_WRITE_TOKEN. The SDK handles both.
 * - public/uploads on local disk otherwise (development and tests).
 */
const useBlobStorage = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

export async function validatePhoto(file: File): Promise<void> {
  if (!(await imageTypeOf(file))) {
    throw new ValidationError(NOT_AN_IMAGE);
  }
  if (file.size > MAX_SIZE_BYTES) {
    throw new ValidationError('Each photo must be smaller than 5 MB');
  }
}

/**
 * Stores the photo and returns its URL: an absolute Blob URL, or `/uploads/<file>` on local disk.
 * Files are renamed with a random UUID, so user-supplied file names are never used
 * and the URL can't be guessed. `folder` groups the files in the Blob store (place photos, profile photos).
 */
export async function savePhoto(file: File, folder = 'photos'): Promise<string> {
  const type = await imageTypeOf(file);
  if (!type) {
    throw new ValidationError(NOT_AN_IMAGE);
  }
  const fileName = `${randomUUID()}.${EXTENSIONS[type]}`;

  if (useBlobStorage()) {
    // The Blob store has to be created with "Public" access (see README)
    const blob = await put(`${folder}/${fileName}`, file, { access: 'public', contentType: type });
    return blob.url;
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, fileName), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${fileName}`;
}

/**
 * Deletes stored photo files after their database rows are gone.
 * Errors are logged instead of thrown: a leftover file must never block deleting a place or an account.
 */
export async function deletePhotoFiles(urls: string[]): Promise<void> {
  const blobUrls = urls.filter((url) => /^https?:\/\//.test(url));
  const localFiles = urls
    .filter((url) => url.startsWith('/uploads/'))
    // basename() keeps the path inside UPLOAD_DIR even if a stored value were tampered with
    .map((url) => path.join(UPLOAD_DIR, path.basename(url)));

  try {
    if (blobUrls.length > 0 && useBlobStorage()) {
      await del(blobUrls);
    }
    await Promise.all(localFiles.map((file) => unlink(file).catch(() => undefined)));
  } catch (error) {
    log.error('photo_delete_failed', { error, files: urls.length });
  }
}
