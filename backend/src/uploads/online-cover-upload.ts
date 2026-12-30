// backend/src/uploads/online-cover-upload.ts
// Online ангийн зураг — /api/uploads/online-covers/
import { unlink } from 'fs/promises';
import { join } from 'path';
import { ONLINE_COVERS_DIR } from './uploads.paths';
import { createImageUploadOptions } from './image-upload';

export const ONLINE_COVER_URL_PREFIX = '/api/uploads/online-covers/';

export const onlineCoverUploadOptions = createImageUploadOptions(ONLINE_COVERS_DIR);

/** Зөвхөн өөрсдийн үүсгэсэн UUID нэр — гадны холбоос, "../" зам зэргийг хэзээ ч устгахгүй */
const OWN_FILE = /^[0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif)$/;

/** Манай серверт хадгалсан зураг бол файлын зам, үгүй бол null */
export function onlineCoverPath(url: string | null | undefined): string | null {
  if (!url?.startsWith(ONLINE_COVER_URL_PREFIX)) return null;
  const name = url.slice(ONLINE_COVER_URL_PREFIX.length);
  return OWN_FILE.test(name) ? join(ONLINE_COVERS_DIR, name) : null;
}

export async function removeOnlineCoverFile(url: string | null | undefined) {
  const path = onlineCoverPath(url);
  if (!path) return;
  await unlink(path).catch((err: NodeJS.ErrnoException) => {
    if (err.code !== 'ENOENT') throw err;
  });
}
