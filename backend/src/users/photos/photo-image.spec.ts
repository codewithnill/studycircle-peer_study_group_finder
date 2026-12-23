// borrows the picture library, to look inside the results.
import sharp from 'sharp';
// borrows the tool that makes the check number of a png part.
import { crc32 } from 'node:zlib';
// borrows the function under test and the address builder.
import { processPhoto } from './photo-image';
import { photoUrl } from './photo-kinds';
// borrows the sample pictures and sample files.
import { makePhoto, makePhotoWithGps } from '../../../test/support/sample-photos';
import { PDF, SVG, TXT } from '../../../test/support/sample-files';

// tests of the picture cleaner.
describe('processPhoto', () => {
  // safety: the hidden data, with the gps place, is gone after processing.
  it('removes the gps data', async () => {
    const original = await makePhotoWithGps();
    // first proves that the sample really carries the data.
    expect((await sharp(original).metadata()).exif).toBeDefined();

    const result = await processPhoto(original, 'avatar');

    expect((await sharp(result).metadata()).exif).toBeUndefined();
    expect(result.includes('hidden-owner-name')).toBe(false);
  });

  // every photo becomes a jpeg of the fixed size.
  it.each([
    ['avatar', 512, 512],
    ['cover', 1500, 500],
  ] as const)('saves a %s as a jpeg of the fixed size', async (kind, width, height) => {
    const result = await processPhoto(await makePhoto('png'), kind);
    await expect(sharp(result).metadata()).resolves.toMatchObject({ format: 'jpeg', width, height });
  });

  // safety: other kinds of content are refused before the picture library sees them.
  it.each([
    ['a gif', Buffer.from('GIF89a')],
    ['an svg', SVG],
    ['a text file', TXT],
    ['a pdf', PDF],
  ])('refuses %s', async (_label, content) => {
    await expect(processPhoto(content, 'avatar')).rejects.toThrow('Only PNG and JPEG');
  });

  // a file that is cut off in the middle cannot be read.
  it('refuses a damaged picture', async () => {
    const broken = (await makePhoto('png')).subarray(0, 40);
    await expect(processPhoto(broken, 'avatar')).rejects.toThrow('could not be read');
  });

  // safety: a small file that claims a giant size is refused.
  it('refuses a picture with too many pixels', async () => {
    const picture = await makePhoto('png', 10, 10);
    // a png stores its width and height at bytes 16 and 20. they are changed to 10,000 each.
    picture.writeUInt32BE(10_000, 16);
    picture.writeUInt32BE(10_000, 20);
    // the check number of that part is made again, so the file still looks correct.
    picture.writeUInt32BE(crc32(picture.subarray(12, 29)), 29);

    await expect(processPhoto(picture, 'avatar')).rejects.toThrow('could not be read');
  });

  // the profile reply shows an address, or null.
  it('builds the photo address', () => {
    expect(photoUrl(7, 'avatar', 'abcdef12-3456')).toBe('/api/v1/users/7/avatar?v=abcdef12');
    expect(photoUrl(7, 'cover', null)).toBeNull();
  });
});
