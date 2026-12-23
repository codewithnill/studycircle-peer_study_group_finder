// borrows the two functions under test.
import { attachmentHeader, cleanFileName } from './file-name';

// tests of the file name cleaner and the download header.
describe('file names', () => {
  // safety: folder parts and unsafe characters are removed.
  it.each([
    ['../../etc/passwd', 'passwd'],
    ['C:\\temp\\notes.pdf', 'notes.pdf'],
    ['.env', 'env'],
    ['a<b>:"c"|?*.txt', 'abc.txt'],
    ['bad\r\nname\u202e.pdf', 'badname.pdf'],
    ['   ', 'file'],
    ['নোট.pdf', 'নোট.pdf'],
  ])('cleans %j', (raw, expected) => {
    expect(cleanFileName(raw)).toBe(expected);
  });

  // a long name is cut to the column size and keeps its ending.
  it('keeps the ending of a very long name', () => {
    const name = cleanFileName(`${'a'.repeat(300)}.pdf`);
    expect(name).toHaveLength(255);
    expect(name.endsWith('.pdf')).toBe(true);
  });

  // the header always says "attachment" and holds both name forms.
  it('builds an attachment header', () => {
    expect(attachmentHeader("ক's.pdf")).toBe(
      `attachment; filename="_'s.pdf"; filename*=UTF-8''%E0%A6%95%27s.pdf`,
    );
  });
});