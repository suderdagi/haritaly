/**
 * Unit tests for photo storage: which backend is chosen, and that files are cleaned up.
 * The Vercel Blob SDK is mocked, so no network or Vercel account is needed.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@vercel/blob', () => ({
  put: vi.fn(async (pathname: string) => ({ url: `https://store.public.blob.vercel-storage.com/${pathname}` })),
  del: vi.fn(async () => undefined),
}));

const { put, del } = await import('@vercel/blob');
const { savePhoto, deletePhotoFiles, sniffImageType, validatePhoto } = await import('@/src/lib/storage');

// The first bytes of each format, followed by a little filler
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d];
const WEBP = [...'RIFF'].map((c) => c.charCodeAt(0)).concat([0x24, 0, 0, 0], [...'WEBP'].map((c) => c.charCodeAt(0)));
const HEIC = [0, 0, 0, 0x18].concat([...'ftypheic'].map((c) => c.charCodeAt(0)));
const bytes = (header: number[]) => new Uint8Array([...header, 1, 2, 3]);

const photo = (header = JPEG, type = 'image/jpeg') => new File([bytes(header)], 'cafe.jpg', { type });

afterEach(() => {
  delete process.env.BLOB_STORE_ID;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  vi.clearAllMocks();
});

describe('savePhoto', () => {
  it('uses Vercel Blob when the store is connected with BLOB_STORE_ID (OIDC)', async () => {
    process.env.BLOB_STORE_ID = 'store_123';

    const url = await savePhoto(photo());

    expect(put).toHaveBeenCalledOnce();
    expect(url).toMatch(/^https:\/\/.+\/photos\/[0-9a-f-]{36}\.jpg$/);
  });

  it('uses Vercel Blob when a read-write token is set', async () => {
    process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_test';

    await savePhoto(photo());

    expect(put).toHaveBeenCalledOnce();
  });

  it('falls back to local disk when no store is connected', async () => {
    const url = await savePhoto(photo());

    expect(put).not.toHaveBeenCalled();
    expect(url).toMatch(/^\/uploads\/[0-9a-f-]{36}\.jpg$/);
    await deletePhotoFiles([url]);
  });
});

describe('checking that a photo is an image', () => {
  it('recognizes JPEG, PNG, WEBP and HEIC from their first bytes', () => {
    expect(sniffImageType(bytes(JPEG))).toBe('image/jpeg');
    expect(sniffImageType(bytes(PNG))).toBe('image/png');
    expect(sniffImageType(bytes(WEBP))).toBe('image/webp');
    expect(sniffImageType(bytes(HEIC))).toBe('image/heic');
  });

  it('rejects other files even when they are sent as images', async () => {
    const page = new File(['<html><script>alert(1)</script></html>'], 'cafe.jpg', { type: 'image/jpeg' });
    const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], 'cafe.png', { type: 'image/png' });

    await expect(validatePhoto(page)).rejects.toThrow('Only JPEG, PNG, WEBP or HEIC images are allowed');
    await expect(validatePhoto(svg)).rejects.toThrow('Only JPEG, PNG, WEBP or HEIC images are allowed');
    await expect(savePhoto(page)).rejects.toThrow('Only JPEG, PNG, WEBP or HEIC images are allowed');
    expect(put).not.toHaveBeenCalled();
  });

  it('accepts real images up to 5 MB', async () => {
    await expect(validatePhoto(photo(PNG, 'image/png'))).resolves.toBeUndefined();

    const big = new File([bytes(JPEG), new Uint8Array(5 * 1024 * 1024)], 'big.jpg', { type: 'image/jpeg' });
    await expect(validatePhoto(big)).rejects.toThrow('Each photo must be smaller than 5 MB');
  });

  it('stores a photo as what its bytes say, not what the client declared', async () => {
    process.env.BLOB_STORE_ID = 'store_123';

    const url = await savePhoto(photo(PNG, 'image/jpeg'), 'avatars');

    expect(url).toMatch(/\/avatars\/[0-9a-f-]{36}\.png$/);
    expect(put).toHaveBeenCalledWith(expect.stringMatching(/^avatars\//), expect.anything(), {
      access: 'public',
      contentType: 'image/png',
    });
  });
});

describe('deletePhotoFiles', () => {
  it('deletes Blob files and ignores local files that are already gone', async () => {
    process.env.BLOB_STORE_ID = 'store_123';
    const blobUrl = 'https://store.public.blob.vercel-storage.com/photos/a.jpg';

    await deletePhotoFiles([blobUrl, '/uploads/missing.jpg']);

    expect(del).toHaveBeenCalledWith([blobUrl]);
  });
});
