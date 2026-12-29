// borrows only the type of the object that a @Transform() function receives.
import type { TransformFnParams } from 'class-transformer';

// turns a text into one single line.
// safety: an email header (like the subject) ends at a new line. text after a new line could become
// a new header, for example a hidden extra receiver. this is called "header injection".
export function toOneLine(value: string): string {
  return (
    value
      // every control character (new line, tab, and so on) and the two unicode line breaks become one space.
      .replace(/[\p{Cc}\u2028\u2029]+/gu, ' ')
      .trim()
  );
}

// the same rule in the shape that @Transform() needs. other kinds of values pass through, so the checks can refuse them.
export const oneLine = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? toOneLine(value) : value;

// safety: turns the characters that html reads as code into harmless text,
// so a message with "<script>" or a fake link is shown as typed and never runs.
export function escapeHtml(value: string): string {
  return (
    value
      // "&" goes first, or the "&" of the later replacements would be changed again.
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  );
}
