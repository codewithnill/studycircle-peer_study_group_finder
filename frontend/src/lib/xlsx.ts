// a very small writer for excel files (.xlsx). no package is needed.
// an .xlsx file is a zip file that holds a few xml files (xml is text with tags, like html).

// the table used to work out the "crc", a check number that every file inside a zip must carry.
const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  // repeats the standard step once for each of the 8 bits.
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

// works out the check number of some bytes.
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// writes numbers as bytes, smallest byte first, as the zip rules ask. each item is [value, byte count].
function numbers(...items: [number, number][]): number[] {
  return items.flatMap(([value, size]) => Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 0xff));
}

// packs text files into one zip, without compression, because the report is tiny.
function zip(files: [string, string][]): Blob {
  const encoder = new TextEncoder();
  const body: number[] = [];
  const directory: number[] = [];

  for (const [name, text] of files) {
    const nameBytes = encoder.encode(name);
    const data = encoder.encode(text);
    // the facts shared by both headers: version, flags, method 0, time, date (1 january 1980), crc, sizes, name length.
    const facts = numbers(
      [20, 2], [0x0800, 2], [0, 2], [0, 2], [0x21, 2],
      [crc32(data), 4], [data.length, 4], [data.length, 4], [nameBytes.length, 2], [0, 2],
    );
    const offset = body.length;
    // the header in front of the file, then the name, then the content.
    body.push(...numbers([0x04034b50, 4]), ...facts, ...nameBytes, ...data);
    // the entry in the list at the end of the zip.
    directory.push(
      ...numbers([0x02014b50, 4], [20, 2]), ...facts,
      ...numbers([0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]), ...nameBytes,
    );
  }

  // the closing record says how many files there are and where the list starts.
  const end = numbers(
    [0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2],
    [directory.length, 4], [body.length, 4], [0, 2],
  );
  return new Blob([new Uint8Array([...body, ...directory, ...end])], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

// makes typed text safe inside xml.
function escapeXml(text: string): string {
  return (
    text
      // removes hidden control characters that xml does not allow.
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  );
}

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const OFFICE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

/**
 * builds an excel file with one sheet from rows of text.
 * safety: every cell is written as plain text ("inlineStr"), so a name like "=1+1" never runs as a formula.
 */
export function buildXlsx(sheetName: string, rows: string[][]): Blob {
  // turns every row into xml cells.
  const sheetRows = rows
    .map(
      (row) =>
        `<row>${row.map((cell) => `<c t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`).join("")}</row>`,
    )
    .join("");

  // the five small files that excel needs.
  return zip([
    [
      "[Content_Types].xml",
      `${XML_HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TYPE}.worksheet+xml"/></Types>`,
    ],
    [
      "_rels/.rels",
      `${XML_HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      "xl/workbook.xml",
      `${XML_HEAD}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheets><sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `${XML_HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${OFFICE}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    ],
    [
      "xl/worksheets/sheet1.xml",
      // the column widths make the names and words readable at once.
      `${XML_HEAD}<worksheet xmlns="${MAIN}"><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="2" width="40" customWidth="1"/><col min="3" max="4" width="16" customWidth="1"/></cols><sheetData>${sheetRows}</sheetData></worksheet>`,
    ],
  ]);
}
