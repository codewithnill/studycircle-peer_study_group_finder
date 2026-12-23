// borrows the longest file name the database can hold.
import { FILE_NAME_MAX_LENGTH } from './files.constants';

// the name used when nothing safe is left of the given name.
const FALLBACK_NAME = 'file';

// cleans the name the sender gave, so it is safe to store and to show.
// safety: this name is only a label. it is never used as a path on disk.
export function cleanFileName(rawName: string): string {
  // keeps only the part after the last slash or backslash.
  const lastPart = rawName.split(/[\\/]/).pop() ?? '';
  const cleaned = lastPart
    // makes letters that can be written two ways use one way. this matters for bangla.
    .normalize('NFC')
    // removes control characters, and hidden marks that can reverse how a name looks.
    .replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, '')
    // removes characters that windows does not allow in a file name.
    .replace(/[<>:"|?*]/g, '')
    // removes spaces and dots from the start and spaces from the end.
    .replace(/^[\s.]+|\s+$/g, '');

  if (!cleaned) {
    return FALLBACK_NAME;
  }
  return shortenKeepingEnding(cleaned, FILE_NAME_MAX_LENGTH);
}

// cuts a long name but keeps its ending, such as ".pdf".
function shortenKeepingEnding(name: string, maxLength: number): string {
  // "Array.from" splits by whole characters, so an emoji is never cut in half.
  const characters = Array.from(name);
  if (characters.length <= maxLength) {
    return name;
  }
  // finds the ending, if it is a short one.
  const dot = name.lastIndexOf('.');
  const ending = dot > 0 && name.length - dot <= 10 ? name.slice(dot) : '';
  return characters.slice(0, maxLength - ending.length).join('') + ending;
}

// builds the header that tells the browser to save the file instead of opening it.
export function attachmentHeader(fileName: string): string {
  // old browsers read only plain english characters, so others become "_".
  const plain = fileName.replace(/[^\x20-\x7e]|["\\]/g, '_');
  // new browsers read this second form, which can hold any language.
  const encoded = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  // safety: "attachment" stops the browser from running the file inside the site.
  return `attachment; filename="${plain}"; filename*=UTF-8''${encoded}`;
}