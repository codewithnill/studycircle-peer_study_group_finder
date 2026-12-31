// "use client" must be the very first line. the growing bar and the counting number run in the browser.
"use client";

// borrows the shared flat button classes, for the picture of the "ask to join" button.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small coloured letter square of the group cards.
import { Tile } from "@/components/admin/table-parts";
// borrows the same pieces that the real group card on "find groups" is made of, so both look the same.
import {
  CARD_HOVER,
  COLOR_CARD,
  CountUp,
  GrowingBar,
  HubIcon,
  STAT_COLORS,
  Tag,
  tint,
  TopStrip,
} from "@/components/dashboard/hub-look";
// borrows the round name circle, which shows two letters when there is no photo.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the helpers that write the exam date and count the days left.
import { formatExamDate, getExamCountdown } from "@/lib/exam-date";

// the exam date of the example group. the days left are counted from it, so the number stays true.
const EXAM_DATE = "2027-03-31";

// the example group card at the top of the landing page. it looks like a card on "find groups",
// but it is not a link, so pressing it does nothing. the group and the person are made up.
export function GroupDemoCard() {
  return (
    // "tint" gives the card its violet color, the color of in person groups.
    <article
      style={tint(STAT_COLORS.violet)}
      className={`${COLOR_CARD} ${CARD_HOVER} flex min-w-0 cursor-default flex-col gap-4 p-5`}
    >
      {/* the colored line along the top. */}
      <TopStrip />

      {/* the subject square, then the title and the subject name. */}
      <div className="flex min-w-0 items-start gap-3">
        {/* "seed" picks the color of the square. 4 is pink. */}
        <Tile name="Calculus" seed={4} />
        <div className="min-w-0">
          {/* h2, because the page h1 is above. */}
          <h2 className="font-display font-semibold wrap-break-word">Limits and continuity Notes Exchange</h2>
          <p className="text-xs text-muted">Calculus</p>
        </div>
      </div>

      {/* the mode and level labels. */}
      <ul className="flex flex-wrap items-center gap-2 *:flex">
        <li>
          <Tag color={STAT_COLORS.violet} icon="place">
            In person
          </Tag>
        </li>
        <li>
          <Tag color={STAT_COLORS.green}>Beginner</Tag>
        </li>
      </ul>

      {/* the topic, the goal, the topics list, and the meeting place. */}
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="truncate text-sm font-semibold text-[rgb(var(--c))]">Limits and continuity for Calculus</p>
        <p className="text-sm leading-relaxed text-muted">
          Goal: Build a strong base in Calculus and feel ready for the exam, with special care for limits and
          continuity.
        </p>
        {/* the topics start on their own line. "mt-3.5" leaves one empty line above them. */}
        <p className="mt-3.5 text-sm leading-relaxed text-muted">
          Topics: Limits and continuity, derivatives, and integrals.
        </p>
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
          <span className="text-[rgb(var(--c))]">
            <HubIcon name="place" />
          </span>
          {/* screen readers hear what the next words are. */}
          <span className="sr-only">Location:</span>
          Student Center, discussion lounge
        </p>
      </div>

      {/* the leader. "userId" picks the color of the circle. */}
      <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
        <UserAvatar userId={2} name="Anjali Mirza" src={null} className="h-7 w-7 text-[10px]" />
        <span>
          Led by <span className="font-semibold text-foreground">Anjali Mirza</span>
        </span>
      </div>

      {/* how full the group is. the number counts up and the bar grows when the card comes on screen. */}
      <div className="text-xs text-muted">
        <p className="flex justify-between gap-2">
          <span>
            <span className="font-semibold text-foreground">
              <CountUp value={29} />
            </span>{" "}
            of 30 members
          </span>
          <span className="font-semibold text-emerald-400">1 seat left</span>
        </p>
        <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
          {/* 29 of 30, as a share of 100. */}
          <GrowingBar percent={(29 / 30) * 100} className="bg-accent" />
        </div>
      </div>

      {/* the exam box, in amber. */}
      <div
        style={tint(STAT_COLORS.amber)}
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[rgba(var(--c),0.3)] bg-[rgba(var(--c),0.08)] px-3 py-2"
      >
        <span className="flex items-center gap-2 text-xs text-muted">
          <span className="text-[rgb(var(--c))]">
            <HubIcon name="flag" />
          </span>
          Exam on {formatExamDate(EXAM_DATE)}
        </span>
        {/* "suppressHydrationWarning" allows the browser to show a newer count than the one made on the server. */}
        <span suppressHydrationWarning className="font-display text-sm font-semibold text-[rgb(var(--c))]">
          {getExamCountdown(EXAM_DATE)}
        </span>
      </div>

      {/* the join button is only a picture of a button (a <span>, not a <button>), so pressing it does nothing.
          "select-none" stops its words from being selected like normal text. */}
      <span className={`${flatButtonStyles({ variant: "primary" })} w-full cursor-default select-none`}>
        {/* a person with a plus sign: someone asking to join. */}
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <circle cx="9" cy="7" r="4" />
          <path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6" />
        </svg>
        Ask to join
      </span>
    </article>
  );
}
