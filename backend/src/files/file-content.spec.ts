// borrows the two checks under test.
import { allowedMimeType, contentMatches, zipProblem } from './file-content';
// borrows the tiny sample files.
import { DOCX, JPEG, OLD_OFFICE, PDF, PNG, PPTX, SVG, TXT, ZIP, zipWith } from '../../test/support/sample-files';

// tests of the name ending rule and the real content rule.
describe('file content checks', () => {
  // every allowed type passes with its real bytes.
  it.each([
    ['a.pdf', PDF],
    ['a.PNG', PNG],
    ['a.jpg', JPEG],
    ['a.jpeg', JPEG],
    ['a.docx', DOCX],
    ['a.pptx', PPTX],
    ['a.txt', TXT],
    ['a.zip', ZIP],
  ])('accepts %s with matching content', (name, content) => {
    const mimeType = allowedMimeType(name);
    expect(mimeType).not.toBeNull();
    expect(contentMatches(content, mimeType!)).toBe(true);
  });

  // blocked and unknown endings have no content type at all.
  it.each(['a.svg', 'a.doc', 'a.ppt', 'a.exe', 'a.rar', 'noending', 'a.constructor'])('refuses the ending of %s', (name) => {
    expect(allowedMimeType(name)).toBeNull();
  });

  // safety: renamed files are refused.
  it.each([
    ['a png renamed to .pdf', 'a.pdf', PNG],
    ['a text file renamed to .png', 'a.png', TXT],
    ['a pdf renamed to .txt', 'a.txt', PDF],
    ['a picture renamed to .txt', 'a.txt', PNG],
    ['an old office file renamed to .docx', 'a.docx', OLD_OFFICE],
    ['an svg renamed to .jpg', 'a.jpg', SVG],
    ['a word file renamed to .pptx', 'a.pptx', DOCX],
    ['a plain zip renamed to .docx', 'a.docx', zipWith(['notes.txt'])],
    ['a word file with macros', 'a.docx', zipWith(['[Content_Types].xml', 'word/document.xml', 'word/vbaProject.bin'])],
    ['a cut off zip', 'a.docx', DOCX.subarray(0, 40)],
    ['broken utf-8', 'a.txt', Buffer.from([0x68, 0xff, 0xfe])],
  ])('refuses %s', (_label, name, content) => {
    expect(contentMatches(content, allowedMimeType(name)!)).toBe(false);
  });

  // safety: each unsafe zip is refused with its own reason.
  it.each([
    ['a locked zip', zipWith(['a.txt'], { locked: true }), 'password'],
    ['a zip inside a zip', zipWith(['more/old.zip']), 'archive'],
    ['a program', zipWith(['notes.txt', 'setup.EXE']), 'programs'],
    ['a script with a dot at the end', zipWith(['run.js.']), 'programs'],
    ['a cut off zip', ZIP.subarray(0, 40), 'damaged'],
    ['an empty zip', zipWith([]), 'damaged'],
  ])('refuses %s', (_label, content, word) => {
    expect(zipProblem(content)).toContain(word);
  });
});
