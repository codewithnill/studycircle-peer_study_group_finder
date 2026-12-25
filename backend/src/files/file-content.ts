// borrows the table of allowed types, the blocked endings inside a zip, and the zip messages.
import {
  ALLOWED_FILE_TYPES,
  FILE_ZIP_BROKEN_MESSAGE,
  FILE_ZIP_NESTED_MESSAGE,
  FILE_ZIP_PASSWORD_MESSAGE,
  FILE_ZIP_PROGRAM_MESSAGE,
  ZIP_BLOCKED_ARCHIVE_ENDINGS,
  ZIP_BLOCKED_PROGRAM_ENDINGS,
} from './files.constants';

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

// what the list of a zip file says about one thing inside it.
type ZipEntry = { name: string; locked: boolean };

// reads the list of things inside a zip file, without unpacking anything.
// "complete" is true only when the list fills all the space up to the end record.
// safety: nothing is unpacked, so a "zip bomb" (a tiny file that grows huge) cannot fill the memory.
function readZipList(content: Buffer): { entries: ZipEntry[]; complete: boolean } {
  // the answer for a list that cannot be read.
  const unreadable = { entries: [], complete: false };
  // the end record sits near the end of the file, so the search goes backwards.
  const lowest = Math.max(0, content.length - ZIP_END_SIZE - ZIP_MAX_COMMENT);
  let end = content.length - ZIP_END_SIZE;
  while (end >= lowest && content.readUInt32LE(end) !== ZIP_END_MARK) {
    end -= 1;
  }
  // no end record means this is not a complete zip file.
  if (end < lowest) {
    return unreadable;
  }

  // the end record says how many names there are, and where the list starts.
  const count = content.readUInt16LE(end + 10);
  let offset = content.readUInt32LE(end + 16);
  const entries: ZipEntry[] = [];

  // reads one record for each name.
  for (let index = 0; index < count; index += 1) {
    // safety: a damaged file must not make the code read past the last byte.
    if (offset + ZIP_ENTRY_SIZE > content.length || content.readUInt32LE(offset) !== ZIP_ENTRY_MARK) {
      return unreadable;
    }
    // three lengths: the name, an extra part and a comment.
    const nameLength = content.readUInt16LE(offset + 28);
    const extraLength = content.readUInt16LE(offset + 30);
    const commentLength = content.readUInt16LE(offset + 32);
    entries.push({
      name: content.toString('utf8', offset + ZIP_ENTRY_SIZE, offset + ZIP_ENTRY_SIZE + nameLength),
      // the first bit of the "flags" number means "locked with a password".
      locked: (content.readUInt16LE(offset + 8) & 1) === 1,
    });
    // jumps to the next record.
    offset += ZIP_ENTRY_SIZE + nameLength + extraLength + commentLength;
  }
  // safety: a wrong count could leave some things out of the check. then this is false.
  return { entries, complete: offset === end };
}

// gives the reason why a zip file is refused, or null when it may be shared.
// safety: only the names and the lock mark are read. this is not a virus scan.
export function zipProblem(content: Buffer): string | null {
  // a zip that does not start like a zip is refused.
  if (!startsWith(content, ZIP_START)) {
    return FILE_ZIP_BROKEN_MESSAGE;
  }
  const { entries, complete } = readZipList(content);
  if (!complete || entries.length === 0) {
    return FILE_ZIP_BROKEN_MESSAGE;
  }

  // looks at every thing in the list.
  for (const entry of entries) {
    if (entry.locked) {
      return FILE_ZIP_PASSWORD_MESSAGE;
    }
    // safety: windows ignores dots and spaces at the end of a name, so "a.exe." is still a program.
    const ending = extensionOf(entry.name.replace(/[. ]+$/, ''));
    if (ZIP_BLOCKED_ARCHIVE_ENDINGS.has(ending)) {
      return FILE_ZIP_NESTED_MESSAGE;
    }
    // "vbaProject.bin" is the place where an office file keeps its macros (small programs).
    if (ZIP_BLOCKED_PROGRAM_ENDINGS.has(ending) || entry.name.toLowerCase().endsWith('vbaproject.bin')) {
      return FILE_ZIP_PROGRAM_MESSAGE;
    }
  }
  return null;
}

// checks for a word or slide file: a zip file that holds the expected main part.
function isOfficeFile(content: Buffer, mainPart: string): boolean {
  if (!startsWith(content, ZIP_START)) {
    return false;
  }
  const names = readZipList(content).entries.map((entry) => entry.name);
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
    case ALLOWED_FILE_TYPES['zip']:
      return zipProblem(content) === null;
    default:
      return false;
  }
}