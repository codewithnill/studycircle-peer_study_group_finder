// borrows the type of the upload folder names.
import type { StorageArea } from '../../storage/storage.service';

// the settings of the two kinds of photo, in one place.

// the biggest allowed upload: 5 MB for both photos.
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

// the most pixels a picture may have (50 million).
// safety: a tiny file can unpack into a huge picture and fill the memory. this limit stops that.
export const MAX_PHOTO_PIXELS = 50_000_000;

// how many uploads, and how many views, one internet address may make in one minute.
export const PHOTO_UPLOADS_PER_MINUTE = 5;
export const PHOTO_VIEWS_PER_MINUTE = 300;

// the two kinds of photo.
export type PhotoKind = 'avatar' | 'cover';

// for each kind: the folder, the database column, and the saved size in pixels.
export const PHOTO_KINDS = {
  avatar: { area: 'profile-photos', column: 'avatarPath', width: 512, height: 512 },
  cover: { area: 'cover-photos', column: 'coverPath', width: 1500, height: 500 },
} as const satisfies Record<PhotoKind, { area: StorageArea; column: string; width: number; height: number }>;

// 400: the request had no photo.
export const PHOTO_REQUIRED_MESSAGE = 'Please choose a photo to upload';
// 400: the bytes are not a png or a jpeg picture.
export const PHOTO_TYPE_NOT_ALLOWED_MESSAGE = 'Only PNG and JPEG photos are allowed';
// 400: the picture is damaged, or has too many pixels.
export const PHOTO_UNREADABLE_MESSAGE = 'This photo could not be read. It may be damaged or too large in pixels';
// 404: the same reply for no photo, no account, and a hidden account.
export const PHOTO_NOT_FOUND_MESSAGE = 'This photo does not exist';

// builds the address of a photo for a profile reply, or null when there is no photo.
export function photoUrl(userId: number, kind: PhotoKind, storedName: string | null | undefined): string | null {
  if (!storedName) {
    return null;
  }
  // "v" is a short piece of the random name. a new photo gives a new address, so the browser loads it again.
  return `/api/v1/users/${userId}/${kind}?v=${storedName.slice(0, 8)}`;
}
