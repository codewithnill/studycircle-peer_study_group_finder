// the drawing of the clock. it only draws, and it has no dragging or typing.
// keeping the drawing alone in this file means a new clock style changes this file only.

// the middle of the drawing, and how far the two dots sit from it. the drawing is 300 by 300.
export const CENTER = 150;
export const REACH = 124;
// half a day, counted in minutes. one full turn of this clock is half a day.
const HALF_DAY = 12 * 60;

// finds the spot on the drawing for a time. "reach" is the distance from the middle.
export function spot(minutes: number, reach: number) {
  // the angle, starting at 12 o'clock and turning to the right.
  const angle = ((minutes % HALF_DAY) / HALF_DAY) * 2 * Math.PI;
  // rounding keeps the numbers in the page short.
  return {
    x: Math.round((CENTER + reach * Math.sin(angle)) * 100) / 100,
    y: Math.round((CENTER - reach * Math.cos(angle)) * 100) / 100,
  };
}

type ClockFaceProps = {
  // a unique start for the ids inside the drawing.
  id: string;
  // the start and the end, in minutes since midnight, and the length in minutes.
  start: number;
  end: number;
  length: number;
};

/** the "orbit" clock face: an outer track with a glowing arc, ticks, numbers, and two hands. */
export function ClockFace({ id, start, end, length }: ClockFaceProps) {
  // the two ends of the glowing arc, and the tips of the two hands.
  const from = spot(start, REACH);
  const to = spot(end, REACH);
  const shortTip = spot(start, 62);
  const longTip = spot(end, 100);
  // "1" draws the long way round, needed when the session is longer than 6 hours.
  const isLong = length > HALF_DAY / 2 ? 1 : 0;

  return (
    // screen readers skip the drawing. the dots and the rows already say the times.
    // "pointer-events-none" lets the pointer pass through to the dots.
    <g aria-hidden="true" className="pointer-events-none">
      {/* "defs" holds paints and effects that the shapes below use. */}
      <defs>
        {/* "userSpaceOnUse" measures with the whole drawing, so a very short arc still gets color. */}
        <linearGradient id={`${id}-arc`} gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="0">
          <stop offset="0" stopColor="var(--color-primary)" />
          <stop offset="1" stopColor="var(--color-accent)" />
        </linearGradient>
        {/* a face that is a little lighter near the top. */}
        <radialGradient id={`${id}-face`} cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor="var(--color-surface-raised)" />
          <stop offset="1" stopColor="var(--color-background)" />
        </radialGradient>
        {/* a soft glow: a blurred copy under the sharp shape. */}
        <filter id={`${id}-glow`} filterUnits="userSpaceOnUse" x="0" y="0" width="300" height="300">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* the face and the outer track. */}
      <circle cx={CENTER} cy={CENTER} r={140} fill={`url(#${id}-face)`} />
      <circle cx={CENTER} cy={CENTER} r={REACH} fill="none" strokeWidth={10} className="stroke-line" />
      {/* the glowing arc from the start to the end. */}
      <path d={`M${from.x},${from.y} A${REACH},${REACH} 0 ${isLong} 1 ${to.x},${to.y}`}
        fill="none" stroke={`url(#${id}-arc)`} strokeWidth={10} filter={`url(#${id}-glow)`} />

      {/* sixty small ticks. every fifth one is longer and brighter. */}
      {Array.from({ length: 60 }, (_, index) => {
        const isBig = index % 5 === 0;
        const inner = spot(index * 12, isBig ? 104 : 109);
        const outer = spot(index * 12, 113);
        return (
          <line key={index} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} strokeLinecap="round"
            strokeWidth={isBig ? 2.6 : 1.4} className={isBig ? "stroke-muted" : "stroke-line"} />
        );
      })}

      {/* the short hand points at the start, and the long hand points at the end. */}
      <line x1={CENTER} y1={CENTER} x2={shortTip.x} y2={shortTip.y} strokeWidth={7} strokeLinecap="round" className="stroke-primary" />
      <line x1={CENTER} y1={CENTER} x2={longTip.x} y2={longTip.y} strokeWidth={4} strokeLinecap="round" className="stroke-accent" />

      {/* the numbers come after the hands, so a hand never hides a number. */}
      {Array.from({ length: 12 }, (_, index) => {
        const { x, y } = spot(index * 60, 87);
        return (
          <text key={index} x={x} y={y + 5} textAnchor="middle" fontSize={15} paintOrder="stroke" strokeWidth={4}
            className="fill-foreground stroke-surface font-display font-semibold">
            {index || 12}
          </text>
        );
      })}

      {/* the pin in the middle. */}
      <circle cx={CENTER} cy={CENTER} r={9} className="fill-foreground" />
      <circle cx={CENTER} cy={CENTER} r={3.5} className="fill-background" />
    </g>
  );
}
