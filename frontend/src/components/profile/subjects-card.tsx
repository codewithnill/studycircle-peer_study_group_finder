// "use client" must be the very first line. adding and removing happens in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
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
    <section aria-labelledby="subjects-title" className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="subjects-title" className="font-display text-lg font-semibold">
          Subjects of interest
        </h2>
        <p className="text-sm text-muted">
          {subjects.length} of {MAX_SUBJECTS}
        </p>
      </div>

      {subjects.length === 0 ? (
        <p className="text-sm text-muted">No subjects yet. Add the ones you want to study.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {subjects.map((subject) => (
            <li key={subject.id} className="flex max-w-full items-center gap-1 rounded-full border border-accent/40 bg-accent/10 py-1 pr-1 pl-3 text-sm font-medium">
              <span className="min-w-0 wrap-break-word">{subject.name}</span>
              <button
                type="button"
                onClick={() => remove(subject.id)}
                disabled={isBusy}
                aria-label={`Remove ${subject.name}`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-background hover:text-foreground disabled:opacity-50"
              >
                <span aria-hidden="true">✕</span>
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
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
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
