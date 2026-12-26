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

// the looks of the cells. each number is a place in the "cellXfs" list of the styles file below.
const STYLE = { plain: 0, label: 1, heading: 2, boxed: 3, centred: 4 };

// the styles file. it lists the fonts, fills (background colours), borders and the mixes of them.
const STYLES =
  `${XML_HEAD}<styleSheet xmlns="${MAIN}">` +
  // font 0 is normal and font 1 is bold.
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  // excel requires the first two fills to be these. fill 2 is the light grey of the headings.
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/></patternFill></fill></fills>' +
  // border 0 is nothing and border 1 is a thin grey line on all four sides.
  '<borders count="2"><border/><border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom></border></borders>' +
  '<cellStyleXfs count="1"><xf/></cellStyleXfs>' +
  // the five mixes, in the same order as the numbers in STYLE.
  '<cellXfs count="5"><xf/><xf fontId="1" applyFont="1"/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
  '<xf borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left"/></xf>' +
  '<xf borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs></styleSheet>';

// writes one cell. a number stays a number, so excel can add and sort it.
function cellXml(value: string | number, style: number): string {
  // "s" is the place of the look in the styles file.
  if (typeof value === "number") return `<c s="${style}"><v>${value}</v></c>`;
  // safety: text is written as "inlineStr", so a name like "=1+1" never runs as a formula.
  return `<c s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

/**
 * builds an excel file with one sheet.
 * "facts" are label and value pairs at the top. "columns" and "rows" make the table below them.
 */
export function buildXlsx(
  sheetName: string,
  facts: [string, string | number][],
  columns: string[],
  rows: (string | number)[][],
): Blob {
  // the heading row comes after the facts and one empty row. excel counts rows from 1.
  const headingRow = facts.length + 2;
  // the filter covers the heading and every row, in the 4 columns a to d.
  const lastRow = headingRow + rows.length;

  // each fact has a bold label and a plain value.
  const factRows = facts.map(([label, value]) => `<row>${cellXml(label, STYLE.label)}<c t="inlineStr"><is><t>${escapeXml(String(value))}</t></is></c></row>`);
  // the grey heading row of the table.
  const heading = `<row>${columns.map((name) => cellXml(name, STYLE.heading)).join("")}</row>`;
  // the third column (the year) sits in the middle of its cell.
  const tableRows = rows.map((row) => `<row>${row.map((cell, i) => cellXml(cell, i === 2 ? STYLE.centred : STYLE.boxed)).join("")}</row>`);
  // puts the parts together, with one empty row between the facts and the table.
  const sheetRows = [...factRows, "<row/>", heading, ...tableRows].join("");

  // the six small files that excel needs.
  return zip([
    [
      "[Content_Types].xml",
      `${XML_HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TYPE}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/></Types>`,
    ],
    [
      "_rels/.rels",
      `${XML_HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      "xl/workbook.xml",
      // the "defined name" is a hidden note that tells excel where the filter is.
      `${XML_HEAD}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheets><sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${escapeXml(sheetName)}'!$A$${headingRow}:$D$${lastRow}</definedName></definedNames></workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `${XML_HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${OFFICE}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${OFFICE}/styles" Target="styles.xml"/></Relationships>`,
    ],
    ["xl/styles.xml", STYLES],
    [
      "xl/worksheets/sheet1.xml",
      // in order: print on one page width, column widths, cells, filter buttons, then a4 paper.
      `${XML_HEAD}<worksheet xmlns="${MAIN}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="2" width="36" customWidth="1"/><col min="3" max="4" width="14" customWidth="1"/></cols><sheetData>${sheetRows}</sheetData><autoFilter ref="A${headingRow}:D${lastRow}"/><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" fitToWidth="1" fitToHeight="0"/></worksheet>`,
    ],
  ]);
}
