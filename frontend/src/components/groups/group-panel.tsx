// this file holds the frame and the square icon box that the cards of the group page share.

// ReactNode is the type for "anything react can draw".
import type { ReactNode } from "react";
// borrows the color helper, the icons, and the top color strip of the study hub.
import { HubIcon, tint, TopStrip } from "@/components/dashboard/hub-look";

// the name of one icon that the study hub can draw.
type IconName = Parameters<typeof HubIcon>[0]["name"];

// a small square with an icon. its color comes from "color". the icon is decoration only.
export function IconBox({ color, icon }: { color: string; icon: IconName }) {
  return (
    <span
      aria-hidden="true"
      style={tint(color)}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[rgba(var(--c),0.4)] bg-[rgba(var(--c),0.16)] text-[rgb(var(--c))]"
    >
      <HubIcon name={icon} className="h-5 w-5" />
    </span>
  );
}

type GroupPanelProps = {
  color: string;
  icon: IconName;
  title: string;
  // the id of the heading, so the section is named by it.
  titleId: string;
  // optional content on the right of the heading, for example a count.
  aside?: ReactNode;
  // extra classes for the outer card, for example how wide it is.
  className?: string;
  children: ReactNode;
};

// a card with a colored top line, a heading row, and the content under it.
export function GroupPanel({ color, icon, title, titleId, aside, className = "", children }: GroupPanelProps) {
  return (
    <section
      aria-labelledby={titleId}
      style={tint(color)}
      className={`relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-[rgba(var(--c),0.35)] bg-surface bg-[radial-gradient(120%_80%_at_100%_0%,rgba(var(--c),0.16),transparent_60%)] shadow-[0_16px_34px_-22px_rgba(var(--c),0.8)] ${className}`}
    >
      <TopStrip />
      {/* the heading row, with a thin line under it. */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 pt-6 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <IconBox color={color} icon={icon} />
          <h2 id={titleId} className="font-display text-lg font-semibold">
            {title}
          </h2>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}
