// builds real pictures for the photo tests, so no picture files are kept in git.
// borrows the picture library.
import sharp from 'sharp';

// makes a plain coloured picture of the given size and type.
export function makePhoto(format: 'png' | 'jpeg', width = 800, height = 600): Promise<Buffer> {
  const picture = sharp({ create: { width, height, channels: 3, background: '#3366cc' } });
  return (format === 'png' ? picture.png() : picture.jpeg()).toBuffer();
}

// makes a jpeg that carries hidden data, including a gps place, like a phone photo does.
export function makePhotoWithGps(): Promise<Buffer> {
  return sharp({ create: { width: 800, height: 600, channels: 3, background: '#3366cc' } })
    .jpeg()
    .withExif({
      IFD0: { Copyright: 'hidden-owner-name' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '23/1 48/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '90/1 24/1 0/1' },
    })
    .toBuffer();
}
