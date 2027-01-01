// this file draws the "exam countdown" part of the study hub.

// borrows the Link component, for moving to the group page without a full reload.
import Link from "next/link";
// borrows the shared colors, card look, icons, and heading of the study hub.
import { CARD_HOVER, COLOR_CARD, CountUp, HubIcon, SectionHeading, STAT_COLORS, tint } from "@/components/dashboard/hub-look";
// borrows the exam date helpers. all of them count days in bangladesh time.
import { formatExamDate, getExamCountdown, todayInBangladesh } from "@/lib/exam-date";
// borrows the shape of one group. "import type" loads no running code.
import type { MyGroup } from "@/types/dashboard";

// how many exams are shown.
const EXAMS_SHOWN = 3;

// the props: every group of the person, and the moment the list was loaded.
type ExamCountdownProps = {
  groups: MyGroup[];
  now: Date;
};

/**
 * picks the color of a card from the days left: amber for up to 14 days, cyan up to 21, and violet for later.
 */
function colorFor(days: number): string {
  if (days <= 14) return STAT_COLORS.amber;
  if (days <= 21) return STAT_COLORS.cyan;
  return STAT_COLORS.violet;
}

/**
 * the nearest exams of the groups of the person, soonest first.
 * it helps a student see which group needs study time first.
 */
export function ExamCountdown({ groups, now }: ExamCountdownProps) {
  const today = todayInBangladesh(now);

  // keeps only exams from today on. dates like "2026-12-30" sort correctly as plain text.
  // the "is" part tells typescript that "exam_date" is never null after this step.
  const exams = groups
    .filter((group): group is MyGroup & { exam_date: string } => group.exam_date !== null && group.exam_date >= today)
    .sort((first, second) => first.exam_date.localeCompare(second.exam_date))
    .slice(0, EXAMS_SHOWN);

  // nothing to count down, so the whole section is left out.
  if (exams.length === 0) return null;

  return (
    <section aria-labelledby="exams-title" className="flex flex-col gap-4">
      <SectionHeading id="exams-title" color={STAT_COLORS.amber} icon="flag" title="Exam countdown" />

      {/* one column on phones, three from 640px. */}
      <ul className="grid gap-4 sm:grid-cols-3">
        {exams.map((group) => {
          // the words are "Today", "Tomorrow", or a count like "14 days left".
          const words = getExamCountdown(group.exam_date, now);
          // "parseInt" reads the number at the start of the text. "not a number" means today or tomorrow.
          const count = Number.parseInt(words, 10);
          const days = Number.isNaN(count) ? (words === "Today" ? 0 : 1) : count;

          return (
            <li key={group.id} className="min-w-0">
              <Link href={`/groups/${group.id}`} style={tint(colorFor(days))} className={`${COLOR_CARD} ${CARD_HOVER} flex h-full flex-col`}>
                {/* a large faded calendar in the corner. it is decoration only. */}
                <span aria-hidden="true" className="pointer-events-none absolute -top-4 -right-4 rotate-12 text-[rgba(var(--c),0.14)]">
                  <HubIcon name="calendar" className="h-28 w-28" />
                </span>

                {/* the colored band with the days left. */}
                <span className="flex items-center gap-3 border-b border-[rgba(var(--c),0.3)] bg-linear-to-r from-[rgba(var(--c),0.3)] to-[rgba(var(--c),0.04)] px-5 py-4">
                  {Number.isNaN(count) ? (
                    <span className="font-display text-4xl font-bold text-[rgb(var(--c))]">{words}</span>
                  ) : (
                    <>
                      <span className="font-display text-5xl leading-none font-bold text-[rgb(var(--c))]">
                        <CountUp value={count} />
                      </span>
                      {/* "w-12" makes the two words stand on two lines. */}
                      <span className="w-12 font-display text-xs font-bold tracking-widest uppercase">days left</span>
                    </>
                  )}
                </span>

                <span className="px-5 pt-3 font-display font-semibold wrap-break-word">{group.title}</span>
                <span className="px-5 text-xs text-muted">{group.subject.name}</span>
                {/* "mt-auto" keeps the date at the bottom, so cards in one row line up. */}
                <span className="mt-auto flex items-center gap-2 px-5 py-4 text-xs font-semibold text-[rgb(var(--c))]">
                  <HubIcon name="calendar" />
                  Exam on {formatExamDate(group.exam_date)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
