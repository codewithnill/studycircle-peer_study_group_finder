// "use client" must be the very first line. this preview runs in the browser,
// because its buttons react to clicks and count them.
"use client";

// borrows the useState hook from react, so the preview can remember how many times a button was clicked.
import { useState } from "react";
// borrows the three shared states.
import { LoadingState } from "@/components/ui/loading-state";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";

// the small label above each state in the preview. written once, so every label looks the same.
const LABEL_CLASSES = "mb-3 text-xs font-semibold uppercase tracking-wider text-muted";

/**
 * the preview of every state, with each version the app needs:
 * loading, empty with a link, empty with an action, empty with no button,
 * error with "Try again", and error with no button.
 */
export function StatesPreview() {
  // counts the clicks on the empty state's action button, to prove that the button works.
  const [actionClicks, setActionClicks] = useState(0);
  // counts the clicks on "Try again", to prove that onRetry runs.
  const [retryClicks, setRetryClicks] = useState(0);

  return (
    // the page column: centered, at most 720px wide, with space between the sections.
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-10 sm:px-6">
      {/* the page title with a small cyan "dev only" badge, so nobody mistakes this for a real page. */}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold text-foreground">States preview</h1>
        <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
          Development only
        </span>
      </div>

      <section>
        <h2 className={LABEL_CLASSES}>1. Loading</h2>
        <LoadingState />
      </section>

      <section>
        <h2 className={LABEL_CLASSES}>2. Empty, with a link</h2>
        {/* the link goes to a page that is not built yet, so it shows the 404 page for now. */}
        <EmptyState
          title="No groups found"
          message="Try other filters, or start your own group."
          action={{ label: "Create your own group", href: "/groups/new" }}
        />
      </section>

      <section>
        <h2 className={LABEL_CLASSES}>3. Empty, with an action (clicked {actionClicks} times)</h2>
        <EmptyState
          title="No groups match these filters"
          message="Clear the filters to see every group."
          // the arrow form (count) => count + 1 always uses the newest value.
          action={{ label: "Clear filters", onClick: () => setActionClicks((count) => count + 1) }}
        />
      </section>

      <section>
        <h2 className={LABEL_CLASSES}>4. Empty, with no button</h2>
        <EmptyState title="No posts yet" />
      </section>

      <section>
        <h2 className={LABEL_CLASSES}>5. Error, with Try again (clicked {retryClicks} times)</h2>
        <ErrorState
          message="This group is full."
          onRetry={() => setRetryClicks((count) => count + 1)}
        />
      </section>

      <section>
        <h2 className={LABEL_CLASSES}>6. Error, with no button</h2>
        <ErrorState message="This profile does not exist." />
      </section>
    </div>
  );
}