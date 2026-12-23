// borrows the error for a bad request (400).
import { BadRequestException } from '@nestjs/common';
// borrows "sharp", a library that reads, resizes and re-saves pictures.
import sharp from 'sharp';
// borrows the check of the first bytes of a file, the same one the group files use.
import { contentMatches } from '../../files/file-content';
// borrows the sizes, the pixel limit and the messages.
import {
  MAX_PHOTO_PIXELS,
  PHOTO_KINDS,
  PHOTO_TYPE_NOT_ALLOWED_MESSAGE,
  PHOTO_UNREADABLE_MESSAGE,
  PhotoKind,
} from './photo-kinds';

// turns an uploaded picture into a clean jpeg of a fixed size.
export async function processPhoto(content: Buffer, kind: PhotoKind): Promise<Buffer> {
  // safety: only real png and jpeg bytes reach the picture library. the file name is not trusted.
  if (!contentMatches(content, 'image/png') && !contentMatches(content, 'image/jpeg')) {
    throw new BadRequestException(PHOTO_TYPE_NOT_ALLOWED_MESSAGE);
  }
  // the size that this kind of photo is saved in.
  const { width, height } = PHOTO_KINDS[kind];

  try {
    return (
      await sharp(content, { limitInputPixels: MAX_PHOTO_PIXELS })
        // phones often store a photo sideways with a note saying how to turn it. this turns it first.
        .rotate()
        // fills the fixed size and cuts off the extra edges, keeping the centre.
        .resize(width, height, { fit: 'cover', position: 'centre' })
        // jpeg has no see-through parts, so they become white.
        .flatten({ background: '#ffffff' })
        // safety: the picture is written again from its pixels. hidden data, such as the gps place
        // where it was taken, is not copied, because sharp drops it unless it is asked to keep it.
        .jpeg({ quality: 85 })
        .toBuffer()
    );
  } catch {
    // a damaged or too large picture is a problem of the request, not of the server.
    throw new BadRequestException(PHOTO_UNREADABLE_MESSAGE);
  }
}
