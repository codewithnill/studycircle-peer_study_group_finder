// "use client" must be the very first line. copying works only in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";

// how long the answer stays on the button, in milliseconds (1000 is one second).
const SHOWN_TIME = 3000;

// the drawing lines of the two small icons: a chain link and a tick.
const LINK_ICON = "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7";
const TICK_ICON = "M5 12l4.5 4.5L19 7";

/**
 * copies the address of a group, so it can be sent to a classmate.
 * safety: the address holds only the group number. a person still has to log in to open it.
 */
export function CopyLinkButton({ groupId }: { groupId: number }) {
  // "idle" before a press, then "copied" or "failed".
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  // puts the normal words back after a moment. the timer is stopped if the page is left.
  useEffect(() => {
    if (copy === "idle") return;
    const timer = window.setTimeout(() => setCopy("idle"), SHOWN_TIME);
    return () => window.clearTimeout(timer);
  }, [copy]);

  // builds the full address from the site the page is on, then copies it.
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/groups/${groupId}`);
      setCopy("copied");
    } catch {
      // some browsers refuse, for example on a page without "https".
      setCopy("failed");
    }
  }

  return (
    // "items-center" keeps the button and the words under it on one middle line. "relative" holds the words.
    <div className="relative flex flex-col items-center">
      {/* only an icon is seen, so "aria-label" gives the button its name and "title" shows it on hover. */}
      <button
        type="button"
        onClick={copyLink}
        aria-label="Copy link"
        title="Copy link"
        className={`${buttonStyles({ variant: "outline" })} w-11 px-0!`}
      >
        {/* the icon is decoration only. */}
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={copy === "copied" ? TICK_ICON : LINK_ICON} />
        </svg>
      </button>
      {/* "status" makes a screen reader say the answer. */}
      {/* "link copied" floats under the middle of the button, so the button does not move.
          "left-1/2 -translate-x-1/2" centres it. the longer failure text takes its own room. */}
      <p role="status" className={`text-center text-xs ${
        copy === "failed" ? "mt-1 max-w-48 text-danger" : "absolute top-full left-1/2 mt-1 -translate-x-1/2 whitespace-nowrap text-accent"
      }`}>
        {copy === "copied" ? "Link copied" : copy === "failed" ? "Could not copy. Copy the address from the browser bar." : ""}
      </p>
    </div>
  );
}
