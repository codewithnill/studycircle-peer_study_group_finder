// this file draws the "about this group" card of the group page.

// borrows the colors of the study hub and the helper that sets one.
import { STAT_COLORS, tint } from "@/components/dashboard/hub-look";
// borrows the card frame and the square icon box of the group page.
import { GroupPanel, IconBox } from "@/components/groups/group-panel";
// borrows the shape of a group. "import type" loads no running code.
import type { GroupDetails } from "@/types/group";

// writes the day a group was made in bangladesh time, for example "22 December 2026".
const CREATED_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/**
 * shows the words the leader wrote about the group, and three facts under them.
 * safety: the words come from another person. react shows them as plain text, so they never run as code.
 */
export function GroupAboutCard({ group, className }: { group: GroupDetails; className?: string }) {
  const isOnline = group.mode === "online";
  // the three small boxes. online is always cyan and in person is always violet (design system, part 5).
  const facts = [
    { label: "Level", value: group.level?.name ?? "Any level", icon: "check", color: STAT_COLORS.green },
    {
      label: "Study mode",
      value: isOnline ? "Online" : "In person",
      icon: isOnline ? "online" : "place",
      color: isOnline ? STAT_COLORS.cyan : STAT_COLORS.violet,
    },
    { label: "Created", value: CREATED_FORMAT.format(new Date(group.created_at)), icon: "calendar", color: STAT_COLORS.amber },
  ] as const;

  return (
    <GroupPanel color={STAT_COLORS.cyan} icon="book" title="About this group" titleId="about-title" className={className}>
      {/* "flex-1" lets this part grow, so the boxes stay at the bottom. whitespace-pre-line keeps the typed line breaks. */}
      <p className="flex-1 px-6 py-6 text-base leading-loose wrap-break-word whitespace-pre-line">{group.description}</p>
      {/* "dl" is a list of name and value pairs. one column on a phone, three from 640px. */}
      <dl className="grid gap-3 px-6 pb-6 sm:grid-cols-3">
        {facts.map((fact) => (
          <div
            key={fact.label}
            style={tint(fact.color)}
            className="flex min-w-0 items-center gap-3 rounded-lg border border-[rgba(var(--c),0.3)] bg-[rgba(var(--c),0.08)] p-3"
          >
            <IconBox color={fact.color} icon={fact.icon} />
            <div className="min-w-0">
              <dt className="text-xs text-muted">{fact.label}</dt>
              <dd className="text-sm font-semibold wrap-break-word">{fact.value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </GroupPanel>
  );
}
