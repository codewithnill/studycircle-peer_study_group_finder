// the math of placing a cover photo, and the step that cuts out the chosen part.
// all numbers are in the pixels of the chosen picture, so they do not change with the screen size.

// the shape of the cover box on every screen: 4 wide, 1 high.
export const COVER_RATIO = 4;
// the most the photo can be zoomed in.
export const MAX_ZOOM = 4;

// the size of the file that is sent. it is the size the server saves (3 wide, 1 high).
const OUTPUT_WIDTH = 1500;
const OUTPUT_HEIGHT = 500;

// the chosen place: how far zoomed in, and which point of the picture is in the middle.
export type Crop = { zoom: number; x: number; y: number };
export type Size = { width: number; height: number };

// keeps a number between a lowest and a highest value.
function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

// the part of the picture that shows in the box: its size and its top left corner.
export function getView(size: Size, crop: Crop) {
  // at zoom 1 the picture just fills the box. a higher zoom shows a smaller part.
  const width = Math.min(size.width, size.height * COVER_RATIO) / crop.zoom;
  const height = width / COVER_RATIO;
  return { width, height, left: crop.x - width / 2, top: crop.y - height / 2 };
}

// keeps the zoom in range, and stops the picture from leaving an empty strip in the box.
export function fitCrop(size: Size, crop: Crop): Crop {
  const zoom = clamp(crop.zoom, 1, MAX_ZOOM);
  const view = getView(size, { ...crop, zoom });
  return {
    zoom,
    x: clamp(crop.x, view.width / 2, size.width - view.width / 2),
    y: clamp(crop.y, view.height / 2, size.height - view.height / 2),
  };
}

// draws the chosen part on a canvas (a drawing board in memory) and turns it into a JPEG file.
// the server cuts every cover to 3 by 1, and the page shows the middle 4 by 1 strip of that.
// so the chosen part is drawn exactly in that middle strip. the thin strips above and below never show.
export async function makeCoverFile(image: HTMLImageElement, crop: Crop): Promise<File> {
  const size = { width: image.naturalWidth, height: image.naturalHeight };
  const view = getView(size, crop);
  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_WIDTH;
  canvas.height = OUTPUT_HEIGHT;
  const board = canvas.getContext("2d");
  if (!board) throw new Error("This browser cannot prepare the photo.");
  // a dark base, because a JPEG has no see-through parts.
  board.fillStyle = "#0b1020";
  board.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
  // how much the chosen part grows or shrinks to become 1500 wide.
  const scale = OUTPUT_WIDTH / view.width;
  const margin = (OUTPUT_HEIGHT - OUTPUT_WIDTH / COVER_RATIO) / 2;
  board.drawImage(image, -view.left * scale, margin - view.top * scale, size.width * scale, size.height * scale);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) throw new Error("This browser cannot prepare the photo.");
  return new File([blob], "cover.jpg", { type: "image/jpeg" });
}
