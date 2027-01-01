// "use client" must be the very first line. the photos are loaded in the browser.
"use client";

// borrows ReactNode, the type for "anything React can draw".
import type { ReactNode } from "react";
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the card look and the colors of the study hub.
import { CARD_HOVER, COLOR_CARD, STAT_COLORS, tint, TopStrip } from "@/components/dashboard/hub-look";
// borrows the round picture.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the hook that downloads a private photo.
import { usePhoto } from "@/hooks/use-photo";
// borrows the shapes of the two profiles.
import type { OwnProfile, PublicProfile } from "@/types/profile";
// borrows the shared drawn tick, so every tick looks the same.
import { CheckIcon } from "@/components/ui/icons";

// how many shared subject names are written in the small box.
const NAMES_SHOWN = 3;

// each box has its own color. color is decoration only, because the words give the answer.
const BOX_COLORS = { department: STAT_COLORS.violet, year: STAT_COLORS.amber, subjects: STAT_COLORS.cyan };

// what one box says.
type Fact = {
  // true when both people have the same thing. only then the box gets the color.
  isMatch: boolean;
  value: ReactNode;
  note: string;
};

// the link shown when the own profile is missing a value.
const addYours = (
  <Link href="/profile" className="text-accent underline underline-offset-4">
    Add yours
  </Link>
);

// compares one value, like the department or the year, of the two people.
function compare(mine: string | null, theirs: string | null, name: string): Fact {
  // a missing value is not the same as a different value, so it has its own words.
  if (!theirs) return { isMatch: false, value: "Not added", note: `${name} has not added it yet` };
  if (!mine) return { isMatch: false, value: addYours, note: `${name}: ${theirs}` };
  // capital letters and outer spaces do not count.
  if (mine.trim().toLowerCase() === theirs.trim().toLowerCase()) {
    return { isMatch: true, value: "Same", note: `Both in ${theirs}` };
  }
  return { isMatch: false, value: "Different", note: `You: ${mine} · ${name}: ${theirs}` };
}

// compares the two lists of subjects.
function compareSubjects(me: OwnProfile, them: PublicProfile): Fact {
  if (them.subjects.length === 0) return { isMatch: false, value: "Not added", note: `${them.name} has not added any yet` };
  if (me.subjects.length === 0) return { isMatch: false, value: addYours, note: "Then shared subjects show here" };
  // a "set" answers "is this id in the list?" quickly.
  const mine = new Set(me.subjects.map((subject) => subject.id));
  const shared = them.subjects.filter((subject) => mine.has(subject.id)).map((subject) => subject.name);
  if (shared.length === 0) return { isMatch: false, value: "None in common", note: "You can still study together" };
  // long lists are cut, so the box stays small.
  const more = shared.length - NAMES_SHOWN;
  const names = shared.slice(0, NAMES_SHOWN).join(", ");
  return { isMatch: true, value: `${shared.length} in common`, note: more > 0 ? `${names} and ${more} more` : names };
}

// the drawing lines of the three small icons.
const ICONS = {
  department: "M3 9l9-5 9 5-9 5zM7 11.5V16c3 3 7 3 10 0v-4.5",
  year: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  subjects: "M4 5h7v15H4zM13 5h7v15h-7z",
};

// one box with an icon, a label, a short answer and a note.
function Box({ icon, label, fact }: { icon: keyof typeof ICONS; label: string; fact: Fact }) {
  return (
    // a matching box gets the colored card. a different one stays quiet.
    <div
      style={tint(BOX_COLORS[icon])}
      className={`${fact.isMatch ? COLOR_CARD : "relative overflow-hidden rounded-2xl border border-line bg-background/60"} ${CARD_HOVER} flex min-w-0 items-center gap-4 p-4`}
    >
      {fact.isMatch && <TopStrip />}
      <span
        // the icon is decoration, so screen readers skip it.
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[rgba(var(--c),0.4)] bg-[rgba(var(--c),0.16)] text-[rgb(var(--c))]"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={ICONS[icon]} />
        </svg>
      </span>
      {/* "dl" is a list of names and values, a good fit for a label with its answer. */}
      <dl className="min-w-0 wrap-break-word">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className={`text-lg font-semibold ${fact.isMatch ? "text-[rgb(var(--c))]" : ""}`}>
          {fact.value}
          {/* a drawn tick after "Same". */}
          {fact.value === "Same" && <CheckIcon className="ml-1 inline h-4 w-4" />}
        </dd>
        <dd className="text-xs text-muted">{fact.note}</dd>
      </dl>
    </div>
  );
}

// "You and them": shows at a glance what the two students have in common.
export function YouAndThem({ me, them }: { me: OwnProfile; them: PublicProfile }) {
  // downloads both photos. a null address sends no request.
  const myPhoto = usePhoto(me.avatar_url);
  const theirPhoto = usePhoto(them.avatar_url);

  // the three answers.
  const department = compare(me.department, them.department, them.name);
  const year = compare(
    me.academic_year === null ? null : `year ${me.academic_year}`,
    them.academic_year === null ? null : `year ${them.academic_year}`,
    them.name,
  );
  const subjects = compareSubjects(me, them);
  // counts the boxes that match.
  const count = [department, year, subjects].filter((fact) => fact.isMatch).length;

  return (
    <section aria-labelledby="match-title" style={tint(STAT_COLORS.violet)} className={COLOR_CARD}>
      <TopStrip />
      <div className="flex flex-wrap items-center gap-4 px-6 pt-6">
        <div className="flex shrink-0">
          <UserAvatar userId={me.id} name={me.name} src={myPhoto} className="h-14 w-14 text-base ring-4 ring-surface" />
          {/* the negative margin lets the second circle sit a little over the first. */}
          <UserAvatar userId={them.id} name={them.name} src={theirPhoto} className="-ml-3 h-14 w-14 text-base ring-4 ring-surface" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="match-title" className="font-display text-lg font-semibold wrap-break-word">
            You and {them.name}
          </h2>
          <p className="text-sm text-muted">How your profiles compare</p>
        </div>
        {/* the number of matching boxes, shown only when there is one. */}
        {count > 0 && (
          <p className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-background">
            {count} {count === 1 ? "thing" : "things"} in common
          </p>
        )}
      </div>
      {/* one column on a phone, three from 768px. */}
      <div className="grid gap-4 p-6 md:grid-cols-3">
        <Box icon="department" label="Department" fact={department} />
        <Box icon="year" label="Year of study" fact={year} />
        <Box icon="subjects" label="Subjects" fact={subjects} />
      </div>
    </section>
  );
}
