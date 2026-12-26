// this file writes a very small pdf file by hand, so no extra package is needed.
// a pdf is a list of numbered parts, followed by a table that says where each part starts.
// each page here holds one picture that fills the whole sheet.

// the size of an a4 sheet in "points", the unit of pdf (72 points are one inch).
const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

// turns a drawing into the bytes of a jpeg picture.
function toJpeg(canvas: HTMLCanvasElement): Uint8Array {
  // the browser gives the picture as text ("base64"). the part after the comma is the picture.
  const text = atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
  // each letter of the decoded text is one byte.
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
}

/** makes a pdf file with one page for each drawing. */
export function buildPdf(pages: HTMLCanvasElement[]): Blob {
  const encoder = new TextEncoder();
  // the pieces of the file, in order.
  const chunks: Uint8Array[] = [];
  // where each numbered part starts, counted in bytes.
  const offsets: number[] = [];
  let length = 0;

  // adds text or bytes to the end of the file.
  function add(piece: string | Uint8Array) {
    const bytes = typeof piece === "string" ? encoder.encode(piece) : piece;
    chunks.push(bytes);
    length += bytes.length;
  }

  // adds one numbered part. "data" is an optional block of bytes inside it.
  function part(number: number, info: string, data?: Uint8Array) {
    offsets[number] = length;
    add(`${number} 0 obj\n${info}\n`);
    if (data) {
      add("stream\n");
      add(data);
      add("\nendstream\n");
    }
    add("endobj\n");
  }

  add("%PDF-1.4\n");
  // part 1 is the start of the document, and part 2 is the list of pages.
  part(1, "<< /Type /Catalog /Pages 2 0 R >>");
  // every page needs three parts: the page, its drawing order, and its picture.
  const pageNumbers = pages.map((_, index) => 3 + index * 3);
  part(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pageNumbers.map((n) => `${n} 0 R`).join(" ")}] >>`);

  pages.forEach((canvas, index) => {
    const page = pageNumbers[index];
    part(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}] /Resources << /XObject << /Im0 ${page + 2} 0 R >> >> /Contents ${page + 1} 0 R >>`);
    // "cm" stretches the picture over the sheet, and "Do" draws it.
    const order = encoder.encode(`q ${A4_WIDTH} 0 0 ${A4_HEIGHT} 0 0 cm /Im0 Do Q`);
    part(page + 1, `<< /Length ${order.length} >>`, order);
    const jpeg = toJpeg(canvas);
    // "DCTDecode" tells the reader that the bytes are a jpeg.
    part(page + 2, `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  });

  // the table of positions. every line must be exactly 20 bytes long.
  const tableStart = length;
  const count = offsets.length;
  add(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let number = 1; number < count; number++) add(`${String(offsets[number]).padStart(10, "0")} 00000 n \n`);
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${tableStart}\n%%EOF`);

  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}
