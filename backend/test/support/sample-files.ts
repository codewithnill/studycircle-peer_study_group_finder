// builds tiny sample files for the upload tests, so no binary files are kept in git.

// the fixed first bytes of each kind of file, followed by a little filler.
export const PDF = Buffer.from('%PDF-1.7\nsample\n%%EOF\n');
export const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
export const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0xff, 0xd9]);
export const TXT = Buffer.from('hello বাংলা\r\nsecond line\n', 'utf8');
export const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
// the first bytes of the old .doc and .ppt formats.
export const OLD_OFFICE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

// builds a zip file that holds empty entries with the given names.
// only the parts that the content check reads are filled in.
export function zipWith(names: string[], options: { locked?: boolean } = {}): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;

  for (const name of names) {
    const nameBytes = Buffer.from(name);
    // the header in front of each entry.
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(nameBytes.length, 26);
    // the record of the same entry in the list at the end.
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    // the first flag bit marks a thing that is locked with a password.
    central.writeUInt16LE(options.locked ? 1 : 0, 8);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);

    locals.push(local, nameBytes);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length;
  }

  const centralBytes = Buffer.concat(centrals);
  // the end record: how many entries there are, and where the list starts.
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(names.length, 8);
  end.writeUInt16LE(names.length, 10);
  end.writeUInt32LE(centralBytes.length, 12);
  end.writeUInt32LE(offset, 16);

  return Buffer.concat([...locals, centralBytes, end]);
}

export const ZIP = zipWith(['notes.txt', 'week1/graphs.pdf']);
export const DOCX = zipWith(['[Content_Types].xml', 'word/document.xml']);
export const PPTX = zipWith(['[Content_Types].xml', 'ppt/presentation.xml']);