// borrows the Link component, for moving to the group page without a full reload.
import Link from "next/link";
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
      <h2 id="exams-title" className="font-display text-2xl font-bold tracking-tight">
        Exam countdown
      </h2>

      {/* one column on phones, three from 640px. */}
      <ul className="grid gap-4 sm:grid-cols-3">
        {exams.map((group) => (
          <li key={group.id} className="min-w-0">
            <Link
              href={`/groups/${group.id}`}
              className="flex h-full flex-col gap-1 rounded-2xl border border-line bg-surface/70 p-5 transition duration-200 hover:border-primary/60 hover:shadow-glow"
            >
              <span className="font-display text-xl font-bold text-accent">
                {getExamCountdown(group.exam_date, now)}
              </span>
              <span className="font-display font-semibold wrap-break-word">{group.title}</span>
              <span className="text-xs text-muted">{formatExamDate(group.exam_date)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
