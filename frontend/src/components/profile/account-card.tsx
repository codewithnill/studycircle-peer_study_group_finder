// "use client" must be the very first line. copying and logging out happen in the browser.
"use client";

// borrows useEffect (run after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows Link, to move between pages without a full reload.
import Link from "next/link";
// borrows the shared logout button, so there is only one logout logic in the app.
import { LogoutButton } from "@/components/logout-button";
// borrows the shared button look and the logout drawing.
import { buttonStyles } from "@/components/ui/button-styles";
import { LogoutIcon } from "@/components/ui/icons";
// borrows the helper that writes a date as words.
import { formatDay } from "@/lib/admin";
// borrows the shape of the own profile.
import type { OwnProfile } from "@/types/profile";

// how long "Copied" stays on the button, in milliseconds.
const COPIED_TIME = 2000;

// the square behind each drawing. the red one is for logging out.
const BOX = "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border";
const CALM_BOX = `${BOX} border-primary/30 bg-primary/10 text-accent`;
const RED_BOX = `${BOX} border-danger/40 bg-danger/10 text-danger`;

// the look of a row that can be pressed.
const ROW =
  "flex w-full cursor-pointer items-center gap-3.5 px-5 py-4 text-left transition hover:bg-surface-raised focus-visible:-outline-offset-2";

// draws one small line icon. "path" is the shape of the drawing.
function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d={path} />
    </svg>
  );
}

// the "Account" list of the own profile: email, then the public profile (a student)
// or the start date (an admin), then log out.
export function AccountCard({ profile }: { profile: OwnProfile }) {
  // "idle" before a press, then "copied" or "failed".
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  // puts the button words back after a short time.
  useEffect(() => {
    if (copy === "idle") return;
    const timer = window.setTimeout(() => setCopy("idle"), COPIED_TIME);
    return () => window.clearTimeout(timer);
  }, [copy]);

  // copies the email, so it can be pasted somewhere else.
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopy("copied");
    } catch {
      // some browsers refuse, for example on a page without "https".
      setCopy("failed");
    }
  }

  return (
    <section aria-labelledby="account-title" className="overflow-hidden rounded-2xl border border-line bg-surface/70">
      {/* the header strip with a soft violet shade and the account type. */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-linear-to-r from-primary/20 to-transparent px-5 py-4">
        <div>
          <h2 id="account-title" className="font-display text-lg font-semibold">
            Account
          </h2>
          <p className="text-sm text-muted">Only you can see this.</p>
        </div>
        <p className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
          {profile.role === "admin" ? "Admin" : "Student"}
        </p>
      </div>

      {/* "divide-y" draws a thin line between the rows. */}
      <ul className="divide-y divide-line">
        <li className="flex flex-wrap items-center gap-3.5 px-5 py-4">
          <span className={CALM_BOX}>
            <Icon path="M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm0 0v1.500a2.500 2.500 0 0 0 5 0V12a9 9 0 1 0-4 7.500" />
          </span>
          {/* safety: the email is shown only here. the server never sends it for another person. */}
          <div className="min-w-44 flex-1">
            <p className="text-sm font-semibold wrap-anywhere">{profile.email}</p>
            <p className="text-sm text-muted">The email used to log in</p>
          </div>
          <button type="button" onClick={copyEmail} className={buttonStyles({ variant: "outline", size: "sm" })}>
            {/* two sheets before a press, and a tick after a good copy. */}
            <Icon path={copy === "copied" ? "M5 12.500l4.500 4.500L19 7.500" : "M9 9h11v11H9zM5 15H4V4h11v1"} />
            {copy === "copied" ? "Copied" : copy === "failed" ? "Could not copy" : "Copy email"}
          </button>
          {/* screen readers hear the result of the copy. */}
          <span role="status" className="sr-only">
            {copy === "copied" ? "Email copied" : copy === "failed" ? "The email could not be copied" : ""}
          </span>
        </li>

        {/* change email: the whole row is one link to its own page. */}
        <li>
          <Link href="/profile/email" className={ROW}>
            <span className={CALM_BOX}>
              {/* an envelope. */}
              <Icon path="M3 6h18v12H3zM3 7l9 6 9-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Change email</span>
              <span className="block text-sm text-muted">Use a different email to log in</span>
            </span>
            {/* the arrow is only decoration. */}
            <span aria-hidden="true" className="text-2xl text-muted">›</span>
          </Link>
        </li>

        {/* change password: the whole row is one link to its own page. */}
        <li>
          <Link href="/profile/password" className={ROW}>
            <span className={CALM_BOX}>
              {/* a key: a ring, a long stem, and two teeth. */}
              <Icon path="M3 15.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M10.7 12.3L20 3M16 7l3 3M13.5 9.5l2.5 2.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Change password</span>
              <span className="block text-sm text-muted">Set a new one</span>
            </span>
            <span aria-hidden="true" className="text-2xl text-muted">›</span>
          </Link>
        </li>

        {/* the day the account was made. students and admins both see it. */}
        <li className="flex items-center gap-3.5 px-5 py-4">
          <span className={CALM_BOX}>
            <Icon path="M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 10h18M8 3v4M16 3v4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{formatDay(profile.created_at)}</span>
            <span className="block text-sm text-muted">Account created on this day</span>
          </span>
        </li>

        {/* an admin joins no groups, so a public page has no use. only students get this row. */}
        {profile.role !== "admin" && (
          <li>
            {/* the whole row is one link. */}
            <Link href={`/users/${profile.id}`} className="flex items-center gap-3.5 px-5 py-4 transition hover:bg-surface-raised focus-visible:-outline-offset-2">
              <span className={CALM_BOX}>
                <Icon path="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">View public profile</span>
                <span className="block text-sm text-muted">See your page as other students see it</span>
              </span>
              <span aria-hidden="true" className="text-2xl text-muted">›</span>
            </Link>
          </li>
        )}

        <li>
          {/* the "!" at the end of a class makes it win over the shared button classes. */}
          <LogoutButton
            className="h-auto! w-full justify-start! gap-3.5! rounded-none! px-5! py-4! text-left text-danger! hover:translate-y-0! focus-visible:-outline-offset-2"
            detail="End the session on this device"
            icon={
              <span className={RED_BOX}>
                <LogoutIcon />
              </span>
            }
          />
        </li>
      </ul>
    </section>
  );
}
