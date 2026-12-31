// "use client" must be the very first line. adding and removing happens in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows the shared button look.
import { buttonStyles, flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { PlusSignIcon, RetryIcon, CloseIcon } from "@/components/ui/icons";
// borrows the card look, the icons, and the growing bar of the study hub.
import { COLOR_CARD, GrowingBar, HubIcon, STAT_COLORS, tint, TopStrip } from "@/components/dashboard/hub-look";
// borrows the shared dropdown.
import { Select } from "@/components/ui/select";
// borrows the helper that reads the status number of a failed request.
import { getErrorStatus } from "@/lib/api-error";
// borrows the subject calls, the limit, and the error words.
import {
  addSubject,
  getProfileError,
  getSubjectChoices,
  MAX_SUBJECTS,
  PROFILE_TARGETS,
  removeSubject,
} from "@/lib/profile";
// borrows the shape of one subject.
import type { ProfileSubject } from "@/types/profile";

// the state of the list of choices.
type Choices =
  | { status: "loading" }
  | { status: "ready"; rows: ProfileSubject[] }
  | { status: "error"; message: string };

// the colors of the subject chips. they repeat in this order. color is decoration only.
const CHIP_COLORS = [STAT_COLORS.cyan, STAT_COLORS.violet, STAT_COLORS.pink, STAT_COLORS.green, STAT_COLORS.amber, STAT_COLORS.blue];

type SubjectsCardProps = {
  subjects: ProfileSubject[];
  onChange: (subjects: ProfileSubject[]) => void;
};

// the subjects of interest. every add and remove is saved at once.
export function SubjectsCard({ subjects, onChange }: SubjectsCardProps) {
  const [choices, setChoices] = useState<Choices>({ status: "loading" });
  // raised by "Try again", which makes the effect run again.
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // loads the choices once, and again after "Try again".
  useEffect(() => {
    let ignore = false;
    getSubjectChoices()
      .then((rows) => {
        if (!ignore) setChoices({ status: "ready", rows });
      })
      .catch((caught: unknown) => {
        if (!ignore) setChoices({ status: "error", message: getProfileError(caught) });
      });
    return () => {
      ignore = true;
    };
  }, [attempt]);

  const isFull = subjects.length >= MAX_SUBJECTS;
  // subjects already in the list are not offered again.
  const options =
    choices.status === "ready"
      ? choices.rows
          .filter((row) => !subjects.some((subject) => subject.id === row.id))
          .map((row) => ({ value: String(row.id), label: row.name }))
      : [];

  // adds the picked subject.
  async function add() {
    if (picked === "") return;
    setIsBusy(true);
    setError(null);
    try {
      const added = await addSubject(Number(picked));
      // the list stays sorted by name, the same as the server.
      onChange([...subjects, added].sort((a, b) => a.name.localeCompare(b.name)));
      setPicked("");
    } catch (caught) {
      setError(getProfileError(caught));
    } finally {
      setIsBusy(false);
    }
  }

  // removes one subject.
  async function remove(subjectId: number) {
    setIsBusy(true);
    setError(null);
    try {
      await removeSubject(subjectId);
    } catch (caught) {
      // 404 means it is already gone, which is the wanted result.
      if (getErrorStatus(caught) !== 404) {
        setError(getProfileError(caught));
        setIsBusy(false);
        return;
      }
    }
    onChange(subjects.filter((subject) => subject.id !== subjectId));
    setIsBusy(false);
  }

  return (
    <section aria-labelledby="subjects-title" style={tint(STAT_COLORS.cyan)} className={`${COLOR_CARD} flex flex-col gap-4 p-6`}>
      <TopStrip />
      <div className="flex flex-wrap items-center gap-3">
        {/* the icon square is decoration only. */}
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[rgba(var(--c),0.4)] bg-[rgba(var(--c),0.16)] text-[rgb(var(--c))]">
          <HubIcon name="book" className="h-5 w-5" />
        </span>
        <h2 id="subjects-title" className="min-w-0 flex-1 font-display text-lg font-semibold">
          Subjects of interest
        </h2>
        <p className="rounded-full bg-[rgb(var(--c))] px-2.5 py-0.5 text-xs font-bold text-background">
          {subjects.length} of {MAX_SUBJECTS}
        </p>
      </div>
      {/* shows how many of the places are used. the words above say the same. */}
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-line">
        <GrowingBar percent={(subjects.length / MAX_SUBJECTS) * 100} className="bg-linear-to-r from-primary to-accent" />
      </div>

      {subjects.length === 0 ? (
        <p className="text-sm text-muted">No subjects yet. Add the ones you want to study.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {subjects.map((subject, index) => (
            <li key={subject.id} style={tint(CHIP_COLORS[index % CHIP_COLORS.length])} className="flex max-w-full items-center gap-1 rounded-full border border-[rgba(var(--c),0.45)] bg-[rgba(var(--c),0.16)] py-1 pr-1 pl-3 text-sm font-medium">
              <span className="min-w-0 wrap-break-word">{subject.name}</span>
              <button
                type="button"
                onClick={() => remove(subject.id)}
                disabled={isBusy}
                aria-label={`Remove ${subject.name}`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-background hover:text-foreground disabled:opacity-50"
              >
                <CloseIcon className="h-3.5 w-3.5 text-danger" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {choices.status === "loading" && (
        <p role="status" className="text-sm text-muted">
          Loading subjects...
        </p>
      )}
      {choices.status === "error" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          <p>{choices.message}</p>
          <button
            type="button"
            onClick={() => {
              setChoices({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
            className={flatButtonStyles({ variant: "outline", size: "sm" })}
          >
            <RetryIcon className="h-4 w-4 text-accent" />
            Try again
          </button>
        </div>
      )}
      {choices.status === "ready" && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <Select
              id={PROFILE_TARGETS.subjects}
              label="Add a subject"
              placeholder={options.length === 0 ? "No more subjects to add" : "Choose a subject"}
              options={options}
              value={picked}
              onChange={setPicked}
              disabled={isFull || isBusy || options.length === 0}
            />
          </div>
          <button type="button" onClick={add} disabled={isFull || isBusy || picked === ""} className={buttonStyles()}>
            <PlusSignIcon className="h-4.5 w-4.5" />
            Add
          </button>
        </div>
      )}
      {isFull && <p className="text-sm text-muted">You have {MAX_SUBJECTS} subjects. Remove one to add another.</p>}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
