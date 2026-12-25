// borrows the shape of one item of the list.
import type { ProfileItem } from "@/lib/profile";

// the ring is a circle of radius 34. this is the length of its edge.
const RING_LENGTH = 2 * Math.PI * 34;

type ProfileProgressProps = {
  items: ProfileItem[];
  // runs when a missing item is pressed.
  onPick: (key: ProfileItem["key"]) => void;
};

// shows how complete the own profile is, and what is still missing.
// a fuller profile helps others decide whether to study together.
export function ProfileProgress({ items, onPick }: ProfileProgressProps) {
  // counts the finished items.
  const done = items.filter((item) => item.done).length;
  // a full profile needs no reminder, so nothing is drawn.
  if (done === items.length) return null;
  // turns the count into a whole percent.
  const percent = Math.round((done / items.length) * 100);

  return (
    <section
      aria-labelledby="progress-title"
      className="flex flex-col gap-5 rounded-2xl border border-primary/40 bg-primary/10 p-6 sm:flex-row sm:items-center"
    >
      {/* the ring. it is decoration, because the title says the same number. */}
      <div aria-hidden="true" className="relative mx-auto h-20 w-20 shrink-0 sm:mx-0">
        {/* turned by a quarter, so the ring starts at the top. */}
        <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
          <circle cx="40" cy="40" r="34" fill="none" strokeWidth="8" className="stroke-line" />
          {/* the dash offset hides the unfinished part of the ring. */}
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - done / items.length)}
            className="stroke-accent transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display text-lg font-bold">
          {percent}%
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <div>
          <h2 id="progress-title" className="font-display text-lg font-semibold">
            Your profile is {percent}% complete
          </h2>
          <p className="text-sm text-muted">A full profile helps group leaders and classmates know you.</p>
        </div>
        <ul className="flex flex-wrap gap-2">
          {items
            .filter((item) => !item.done)
            .map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => onPick(item.key)}
                  className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent"
                >
                  <span aria-hidden="true">+ </span>
                  {item.label}
                </button>
              </li>
            ))}
        </ul>
      </div>
    </section>
  );
}
