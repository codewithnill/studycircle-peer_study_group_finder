// "use client" must be the very first line. the tabs react to clicks in the browser.
"use client";

// borrows two next.js hooks: useRouter changes the address, and useSearchParams reads its "?a=1" part.
import { useRouter, useSearchParams } from "next/navigation";
// borrows the two lists.
import { LevelList } from "@/components/admin/level-list";
import { SubjectList } from "@/components/admin/subject-list";

// the two tabs.
const TABS = [
  { id: "subjects", label: "Subjects" },
  { id: "levels", label: "Levels" },
];

/**
 * the two tabs and the list of the chosen one. the address remembers the tab, so a refresh keeps it.
 */
export function LookupsView() {
  const router = useRouter();
  // only the word "levels" opens the second tab. anything else means "subjects".
  const tab = useSearchParams().get("tab") === "levels" ? "levels" : "subjects";

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Choose a list" className="flex gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            // aria-pressed says which button is on, so color is not the only sign.
            aria-pressed={tab === item.id}
            onClick={() => router.replace(item.id === "levels" ? "/admin/subjects?tab=levels" : "/admin/subjects", { scroll: false })}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
              tab === item.id ? "border-accent/40 bg-accent/10 text-accent" : "border-line bg-surface/60 text-muted hover:border-primary"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "levels" ? <LevelList /> : <SubjectList />}
    </div>
  );
}
