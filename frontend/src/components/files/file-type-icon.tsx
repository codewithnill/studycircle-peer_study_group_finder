// borrows the helper that reads the name ending of a file.
import { extensionOf } from "@/lib/group-files";

// how one file type looks: the word shown to people, the short letters on the icon, and its color.
type FileLook = {
  label: string;
  letters: string;
  color: string;
};

// each color is written as full class names, because tailwind only finds names that are written in full.
const RED = "border-red-400/35 bg-red-400/10 text-red-400";
const BLUE = "border-blue-400/35 bg-blue-400/10 text-blue-400";
const ORANGE = "border-orange-400/35 bg-orange-400/10 text-orange-400";
const GREEN = "border-green-400/35 bg-green-400/10 text-green-400";
const PINK = "border-pink-400/35 bg-pink-400/10 text-pink-400";
const GRAY = "border-slate-400/35 bg-slate-400/10 text-slate-400";
const YELLOW = "border-yellow-400/35 bg-yellow-400/10 text-yellow-400";

// the look of each name ending. "jpg" and "jpeg" are the same format, so they look the same.
const FILE_TYPES: Record<string, FileLook> = {
  pdf: { label: "PDF", letters: "PDF", color: RED },
  docx: { label: "DOCX", letters: "DOC", color: BLUE },
  pptx: { label: "PPTX", letters: "PPT", color: ORANGE },
  png: { label: "PNG", letters: "PNG", color: GREEN },
  jpg: { label: "JPEG", letters: "JPG", color: PINK },
  jpeg: { label: "JPEG", letters: "JPG", color: PINK },
  txt: { label: "TXT", letters: "TXT", color: GRAY },
  zip: { label: "ZIP", letters: "ZIP", color: YELLOW },
};

// the look of an ending that is not in the list.
const UNKNOWN_FILE: FileLook = { label: "File", letters: "FILE", color: GRAY };

// finds the look of a file from its name.
function lookOf(fileName: string): FileLook {
  return FILE_TYPES[extensionOf(fileName)] ?? UNKNOWN_FILE;
}

/**
 * gives the short type word of a file, for example "PDF".
 */
export function fileTypeLabel(fileName: string): string {
  return lookOf(fileName).label;
}

/**
 * a colored square with a sheet of paper and the letters of the type.
 * the letters matter, because color alone does not help a color-blind person.
 * aria-hidden, because the type is also written in words beside it.
 */
export function FileTypeIcon({ fileName }: { fileName: string }) {
  const { letters, color } = lookOf(fileName);

  return (
    <div aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${color}`}>
      {/* "currentColor" means the drawing takes the text color of the square. */}
      <svg viewBox="0 0 28 28" fill="none" className="h-7 w-7">
        {/* the sheet of paper, then its folded corner. */}
        <g stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round">
          <path d="M7 2h10l6 6v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
          <path d="M17 2v6h6" />
        </g>
        {/* the colored band that holds the letters. */}
        <rect x="2" y="13" width="24" height="10" rx="2" fill="currentColor" />
        {/* the letters use the dark page color, so they stand out on the band. */}
        <text x="14" y="20.7" textAnchor="middle" fontSize="7.5" fontWeight="700" className="fill-background">
          {letters}
        </text>
      </svg>
    </div>
  );
}
