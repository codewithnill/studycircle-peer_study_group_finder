// borrows the table of allowed name endings and their content types.
import { ALLOWED_FILE_TYPES } from './files.constants';

// these functions look at the real bytes of a file.
// the name ending is chosen by the sender, so it can never be trusted alone.

// the fixed first bytes that each kind of file starts with.
const PDF_START = Buffer.from('%PDF-');
const PNG_START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_START = Buffer.from([0xff, 0xd8, 0xff]);
const ZIP_START = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

// the marks inside a zip file. a docx and a pptx are zip files with special names inside.
const ZIP_END_MARK = 0x06054b50;
const ZIP_ENTRY_MARK = 0x02014b50;
// the smallest sizes of those two records, in bytes.
const ZIP_END_SIZE = 22;
const ZIP_ENTRY_SIZE = 46;
// the end record can be followed by a comment of at most this many bytes.
const ZIP_MAX_COMMENT = 65_535;

// gives the name ending in small letters, or an empty text when there is none.
export function extensionOf(fileName: string): string {
  // finds the last dot in the name.
  const dot = fileName.lastIndexOf('.');
  return dot === -1 ? '' : fileName.slice(dot + 1).toLowerCase();
}

// gives the content type for an allowed name ending, or null for any other ending.
export function allowedMimeType(fileName: string): string | null {
  const extension = extensionOf(fileName);
  // "hasOwn" stops words such as "constructor" from being read as a list entry.
  return Object.hasOwn(ALLOWED_FILE_TYPES, extension) ? ALLOWED_FILE_TYPES[extension] : null;
}

// checks whether the file begins with the given bytes.
function startsWith(content: Buffer, start: Buffer): boolean {
  return content.subarray(0, start.length).equals(start);
}

// reads the list of names inside a zip file, without unpacking anything.
// safety: nothing is unpacked, so a "zip bomb" (a tiny file that grows huge) cannot fill the memory.
function zipEntryNames(content: Buffer): string[] {
  // the end record sits near the end of the file, so the search goes backwards.
  const lowest = Math.max(0, content.length - ZIP_END_SIZE - ZIP_MAX_COMMENT);
  let end = content.length - ZIP_END_SIZE;
  while (end >= lowest && content.readUInt32LE(end) !== ZIP_END_MARK) {
    end -= 1;
  }
  // no end record means this is not a complete zip file.
  if (end < lowest) {
    return [];
  }

  // the end record says how many names there are, and where the list starts.
  const count = content.readUInt16LE(end + 10);
  let offset = content.readUInt32LE(end + 16);
  const names: string[] = [];

  // reads one record for each name.
  for (let index = 0; index < count; index += 1) {
    // safety: a damaged file must not make the code read past the last byte.
    if (offset + ZIP_ENTRY_SIZE > content.length || content.readUInt32LE(offset) !== ZIP_ENTRY_MARK) {
      return [];
    }
    // three lengths: the name, an extra part and a comment.
    const nameLength = content.readUInt16LE(offset + 28);
    const extraLength = content.readUInt16LE(offset + 30);
    const commentLength = content.readUInt16LE(offset + 32);
    names.push(content.toString('utf8', offset + ZIP_ENTRY_SIZE, offset + ZIP_ENTRY_SIZE + nameLength));
    // jumps to the next record.
    offset += ZIP_ENTRY_SIZE + nameLength + extraLength + commentLength;
  }
  return names;
}

// checks for a word or slide file: a zip file that holds the expected main part.
function isOfficeFile(content: Buffer, mainPart: string): boolean {
  if (!startsWith(content, ZIP_START)) {
    return false;
  }
  const names = zipEntryNames(content);
  return (
    names.includes('[Content_Types].xml') &&
    names.includes(mainPart) &&
    // safety: "vbaProject.bin" holds macros (small programs). a file with macros is refused.
    !names.some((name) => name.toLowerCase().endsWith('vbaproject.bin'))
  );
}

// checks for plain text: correct utf-8 letters and no hidden control bytes.
function isPlainText(content: Buffer): boolean {
  try {
    // "fatal" makes the decoder stop with an error on any broken letter.
    const text = new TextDecoder('utf-8', { fatal: true }).decode(content);
    // "\p{Cc}" means any control character. tabs, new lines and page breaks are fine.
    // every other control character means the file holds binary data.
    return !/[^\P{Cc}\t\n\f\r]/u.test(text);
  } catch {
    return false;
  }
}

// answers the question: do the bytes really fit this content type?
export function contentMatches(content: Buffer, mimeType: string): boolean {
  switch (mimeType) {
    case ALLOWED_FILE_TYPES['pdf']:
      return startsWith(content, PDF_START);
    case ALLOWED_FILE_TYPES['png']:
      return startsWith(content, PNG_START);
    case ALLOWED_FILE_TYPES['jpg']:
      return startsWith(content, JPEG_START);
    case ALLOWED_FILE_TYPES['docx']:
      return isOfficeFile(content, 'word/document.xml');
    case ALLOWED_FILE_TYPES['pptx']:
      return isOfficeFile(content, 'ppt/presentation.xml');
    case ALLOWED_FILE_TYPES['txt']:
      // a pdf can look like text, so it is ruled out first.
      return !startsWith(content, PDF_START) && isPlainText(content);
    default:
      return false;
  }
}