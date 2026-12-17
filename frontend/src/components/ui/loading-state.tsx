// the props this component accepts. both are optional.
type LoadingStateProps = {
  // the text under the spinner. "Loading..." when left out.
  label?: string;
};

/**
 * the shared loading state: a spinning ring with a short text, shown while a page waits for data.
 * every page uses this same piece, so waiting always looks the same across the app.
 * it has no "use client" line and no hooks, so it works inside both server and client components.
 */
export function LoadingState({ label = "Loading..." }: LoadingStateProps) {
  return (
    // role="status" with aria-live="polite" makes a screen reader read the text when it appears,
    // without interrupting what it is reading now.
    // the card: clearly rounded corners (rounded-2xl), a thin border, and the dark card color.
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-line bg-surface/70 px-4 py-12 text-center"
    >
      {/* the spinner: a grey ring with a violet top edge and a cyan right edge.
          animate-spin turns it all the time, so the two colored edges look like a moving neon arc.
          motion-reduce:animate-none stops the spinning for people who turned off animations on their computer,
          because constant motion can make some people feel sick or distracted.
          aria-hidden, because the spinner is only decoration. the text below says what is happening. */}
      <div
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-4 border-line border-r-accent border-t-primary motion-reduce:animate-none"
      />

      <p className="text-sm font-medium text-muted">{label}</p>
    </div>
  );
}