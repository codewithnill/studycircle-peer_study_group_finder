// borrows the Link component, for moving to the group page without a full reload.
import Link from "next/link";
// borrows the helper that writes the start time in bangladesh time.
import { formatSessionTime } from "@/lib/session-time";
// borrows the shape of one group of the person. "import type" loads no running code.
import type { MyGroup } from "@/types/dashboard";

// the classes shared by every small rounded label (chip).
const CHIP = "rounded-full border px-3 py-1 text-xs font-semibold";

// the props: the group to show, and the moment the list was loaded.
type MyGroupCardProps = {
  group: MyGroup;
  now: Date;
};

/**
 * one group of the person: title, role, member count, and the next session.
 * safety: the title was typed by a person. react shows it as plain text.
 */
export function MyGroupCard({ group, now }: MyGroupCardProps) {
  return (
    // "relative" lets the title link stretch over the whole card.
    // "focus-within" draws the border when the keyboard reaches the link inside.
    <article className="relative flex h-full min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-6 transition duration-200 focus-within:border-primary focus-within:shadow-glow hover:border-primary/60 hover:shadow-glow">
      <ul className="flex flex-wrap gap-2">
        {/* the role of the person. a leader gets the violet look. */}
        {group.my_role === "leader" ? (
          <li className={`${CHIP} border-primary/40 bg-primary/10 text-foreground`}>Leader</li>
        ) : (
          <li className={`${CHIP} border-line bg-surface-raised text-foreground`}>Member</li>
        )}
        {/* a closed group takes no new members. */}
        {group.status === "closed" && <li className={`${CHIP} border-line bg-background/60 text-muted`}>Closed</li>}
      </ul>

      <div className="flex min-w-0 flex-col gap-1.5">
        <h3 className="font-display text-lg font-semibold wrap-break-word">
          {/* "after:absolute after:inset-0" makes the whole card clickable.
              screen readers still hear only the title as the link name. */}
          <Link href={`/groups/${group.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
            {group.title}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {group.member_count} of {group.max_size} members
        </p>
      </div>

      {/* the next session. "mt-auto" pushes it to the bottom, so cards in one row line up. */}
      <dl className="mt-auto rounded-xl border border-line bg-background/60 p-3">
        <dt className="text-xs text-muted">Next session</dt>
        {group.next_session_at ? (
          <dd className="font-display text-sm font-semibold text-accent">
            {formatSessionTime(group.next_session_at, now)}
          </dd>
        ) : (
          <dd className="font-display text-sm font-semibold text-muted">None planned</dd>
        )}
      </dl>
    </article>
  );
}
