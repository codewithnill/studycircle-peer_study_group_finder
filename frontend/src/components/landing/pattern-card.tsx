// borrows the ReactNode type from react: "anything react can draw". each pattern below is one such drawing.
import type { ReactNode } from "react";

// the names of the nine patterns. typescript then refuses a pattern name with a typo.
export type CardPattern =
  | "search"
  | "join"
  | "together"
  | "rings"
  | "dots"
  | "squares"
  | "stripes"
  | "ripple"
  | "waves";

// the three colors a card can have.
export type CardTone = "violet" | "cyan" | "amber";

// the classes for each color: the color of the drawing, and the border and glow when the mouse is over the card.
// the class names are written in full, because tailwind finds classes by reading the files.
const TONES: Record<CardTone, { art: string; hover: string }> = {
  violet: {
    art: "text-primary",
    hover: "hover:border-primary hover:shadow-[0_0_26px_rgb(139_92_246/0.35)]",
  },
  cyan: {
    art: "text-accent",
    hover: "hover:border-accent hover:shadow-[0_0_26px_rgb(34_211_238/0.35)]",
  },
  amber: {
    art: "text-amber-400",
    hover: "hover:border-amber-400 hover:shadow-[0_0_26px_rgb(251_191_36/0.35)]",
  },
};

// the points of the three "how it works" drawings, as [left, top] places on a 300 x 200 drawing board.
// search: a few loose points, one for each group that was not picked.
const LOOSE_POINTS = [
  [178, 30],
  [214, 66],
  [196, 100],
  [282, 22],
  [286, 104],
  [150, 62],
];
// join: four points that are already a group.
const GROUP_POINTS = [
  [246, 26],
  [284, 58],
  [262, 100],
  [214, 62],
];
// study together: six points, and every point is linked to every other point.
const CIRCLE_POINTS = [
  [226, 16],
  [272, 34],
  [284, 82],
  [250, 116],
  [204, 106],
  [184, 58],
];

// makes the list 0, 1, 2 and so on, so a shape can be repeated without writing it many times.
function count(total: number): number[] {
  return Array.from({ length: total }, (_, index) => index);
}

// makes the places of a small triangle of shapes in the corner: many near the corner, fewer further away.
function corner(columns: number, rows: number, limit: number) {
  // every column and row pair is made first, then the pairs too far from the corner are dropped.
  return count(columns).flatMap((x) =>
    count(rows)
      .filter((y) => x + y < limit)
      .map((y) => ({ x, y })),
  );
}

// every pattern, written as svg shapes in the code, so no picture file is needed.
// "currentColor" takes the text color of the drawing, so one shape works in all three colors.
const PATTERNS: Record<CardPattern, ReactNode> = {
  // one found group under a magnifying glass, among loose points.
  search: (
    <>
      {LOOSE_POINTS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={3} fill="currentColor" opacity={0.4} />
      ))}
      <path d="M214 66 178 30M282 22 248 62" stroke="currentColor" strokeOpacity={0.2} />
      <circle cx={248} cy={62} r={24} fill="none" stroke="currentColor" strokeOpacity={0.75} strokeWidth={2.5} />
      <circle cx={248} cy={62} r={7} fill="currentColor" />
      <path d="M265 79 284 98" stroke="currentColor" strokeOpacity={0.75} strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  // one new point reaching a group, with a dashed line because the request is not approved yet.
  join: (
    <>
      <path
        d="M246 26 284 58 262 100 214 62ZM246 26 262 100"
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeWidth={1.3}
      />
      {GROUP_POINTS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill="currentColor" />
      ))}
      <path d="M150 44 214 62" stroke="currentColor" strokeWidth={1.6} strokeDasharray="4 5" />
      <circle cx={150} cy={44} r={11} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} />
      <circle cx={150} cy={44} r={5} fill="currentColor" />
    </>
  ),
  // a full study circle.
  together: (
    <>
      {CIRCLE_POINTS.flatMap(([x, y], first) =>
        // each point is linked only to the points after it, so no line is drawn twice.
        CIRCLE_POINTS.slice(first + 1).map(([x2, y2]) => (
          <line key={`${x}-${y}-${x2}-${y2}`} x1={x} y1={y} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={0.28} />
        )),
      )}
      {CIRCLE_POINTS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={5} fill="currentColor" />
      ))}
    </>
  ),
  // four rings around the top right corner, thinner and lighter as they grow.
  rings: (
    <g fill="none" stroke="currentColor">
      <circle cx={300} cy={0} r={28} strokeOpacity={0.5} strokeWidth={10} />
      <circle cx={300} cy={0} r={52} strokeOpacity={0.32} strokeWidth={7} />
      <circle cx={300} cy={0} r={76} strokeOpacity={0.2} strokeWidth={5} />
      <circle cx={300} cy={0} r={100} strokeOpacity={0.12} strokeWidth={3} />
    </g>
  ),
  // dots that fade away from the corner.
  dots: (
    <>
      {corner(9, 8, 8).map(({ x, y }) => (
        <circle
          key={`${x}-${y}`}
          cx={292 - x * 14}
          cy={y * 14 + 10}
          r={2.2}
          fill="currentColor"
          opacity={Math.max(0, 0.75 - (x + y) * 0.09)}
        />
      ))}
    </>
  ),
  // small rounded squares that fade away from the corner.
  squares: (
    <>
      {corner(6, 5, 5).map(({ x, y }) => (
        <rect
          key={`${x}-${y}`}
          x={280 - x * 22}
          y={y * 22 + 8}
          width={16}
          height={16}
          rx={3}
          fill="currentColor"
          opacity={Math.max(0.04, 0.45 - (x + y) * 0.09)}
        />
      ))}
    </>
  ),
  // slanted stripes across the corner.
  stripes: (
    <>
      {count(7).map((k) => (
        <line
          key={k}
          x1={200 + k * 18}
          y1={-10}
          x2={320 + k * 18}
          y2={110}
          stroke="currentColor"
          strokeOpacity={Math.max(0.05, 0.34 - k * 0.04)}
          strokeWidth={7}
        />
      ))}
    </>
  ),
  // circles spreading from one spot, like the sound of a bell.
  ripple: (
    <g fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx={262} cy={36} r={7} strokeOpacity={0.9} />
      <circle cx={262} cy={36} r={20} strokeOpacity={0.5} />
      <circle cx={262} cy={36} r={34} strokeOpacity={0.3} />
      <circle cx={262} cy={36} r={50} strokeOpacity={0.18} />
      <circle cx={262} cy={36} r={68} strokeOpacity={0.1} />
    </g>
  ),
  // five wavy lines, like messages moving back and forth.
  waves: (
    <>
      {count(5).map((k) => (
        <path
          key={k}
          d={`M150 ${18 + k * 14}q20 -14 40 0t40 0t40 0t40 0`}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.5 - k * 0.08}
          strokeWidth={3}
        />
      ))}
    </>
  ),
};

// these patterns cover the corner even on a tall card, so they are allowed to be cut at the left side.
// the others are complete drawings, so they are always shown whole.
const CUT_TO_FIT: CardPattern[] = ["rings", "dots", "squares", "stripes", "ripple"];

// one card of the landing page: a drawing in the top right corner, with the title and text low in the card.
export function PatternCard({
  pattern,
  tone,
  title,
  text,
}: {
  pattern: CardPattern;
  tone: CardTone;
  title: string;
  text: string;
}) {
  return (
    // relative and overflow-hidden keep the drawing inside the rounded corners.
    // justify-end puts the words low in the card. the hover change takes 0.2 seconds.
    <div
      className={`relative flex h-full min-h-36 flex-col justify-end overflow-hidden rounded-2xl border border-line bg-surface/70 p-6 transition duration-200 sm:min-h-52 ${TONES[tone].hover}`}
    >
      {/* the drawing. it is only decoration, so aria-hidden tells screen readers to skip it.
          it is fainter on phones, where the words sit closer to it.
          "xMaxYMin" holds the drawing in the top right corner. "slice" fills the card and cuts the rest,
          while "meet" shows the whole drawing. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 300 200"
        preserveAspectRatio={CUT_TO_FIT.includes(pattern) ? "xMaxYMin slice" : "xMaxYMin meet"}
        className={`absolute inset-0 h-full w-full opacity-45 sm:opacity-100 ${TONES[tone].art}`}
      >
        {PATTERNS[pattern]}
      </svg>
      {/* "relative" puts the words above the drawing. the top padding keeps room for it. */}
      <div className="relative flex flex-col gap-2 pt-6 sm:pt-14">
        <h3 className="font-display text-lg font-semibold text-foreground">{title}</h3>
        <p className="text-sm leading-relaxed text-muted">{text}</p>
      </div>
    </div>
  );
}
