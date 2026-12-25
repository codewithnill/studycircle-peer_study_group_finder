// borrows the ReactNode type from react, for the shapes inside a drawing.
import type { ReactNode } from "react";
// borrows the helper that reads the name ending of a file.
import { extensionOf } from "@/lib/group-files";

// the five kinds of drawing. several name endings share one kind.
type FileKind = "document" | "image" | "slides" | "text" | "archive";

// which drawing and which short label each name ending gets.
const FILE_TYPES: Record<string, { kind: FileKind; label: string }> = {
  pdf: { kind: "document", label: "PDF" },
  docx: { kind: "document", label: "DOCX" },
  pptx: { kind: "slides", label: "PPTX" },
  png: { kind: "image", label: "PNG" },
  jpg: { kind: "image", label: "JPEG" },
  jpeg: { kind: "image", label: "JPEG" },
  txt: { kind: "text", label: "TXT" },
  zip: { kind: "archive", label: "ZIP" },
};

// the lines of each drawing, on a 24 x 24 grid.
const SHAPES: Record<FileKind, ReactNode> = {
  // a sheet with a folded corner and two lines.
  document: (
    <>
      <path d="M6 3h8l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v4h4M8 13h6M8 17h4" />
    </>
  ),
  // a frame with a sun and a hill.
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m5 18 5-5 3 3 3-3 4 4" />
    </>
  ),
  // a screen on a stand.
  slides: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M12 16v4M8 20h8M8 12V9M12 12V8M16 12v-2" />
    </>
  ),
  // a packed box with a lid.
  archive: (
    <>
      <rect x="3" y="4" width="18" height="5" rx="1.5" />
      <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4" />
    </>
  ),
  // a sheet with many lines of text.
  text: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
};

/**
 * gives the short type word of a file, for example "PDF".
 */
export function fileTypeLabel(fileName: string): string {
  // an unknown ending gets the plain word "File".
  return FILE_TYPES[extensionOf(fileName)]?.label ?? "File";
}

/**
 * a violet square with a drawing that fits the type of the file.
 * aria-hidden, because the type is also written in words beside it.
 */
export function FileTypeIcon({ fileName }: { fileName: string }) {
  // an unknown ending gets the plain sheet drawing.
  const kind = FILE_TYPES[extensionOf(fileName)]?.kind ?? "document";

  return (
    <div
      aria-hidden="true"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-accent"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        // "currentColor" means the lines take the color of the text around them.
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        {SHAPES[kind]}
      </svg>
    </div>
  );
}
