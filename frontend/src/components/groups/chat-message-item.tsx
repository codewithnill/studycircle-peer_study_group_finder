// "use client" must be the very first line. this part runs in the browser and reacts to clicks.
"use client";

// borrows the link of next.js. it moves to another page without loading the whole site again.
import Link from "next/link";
// useEffect runs code after a draw, useId makes a unique name, useRef keeps a link to a box on screen,
// and useState remembers a value between draws.
import { useEffect, useId, useRef, useState } from "react";
// borrows the round circle that shows a photo or two letters.
import { UserAvatar } from "@/components/profile/user-avatar";
// borrows the report popup, and the check of who may report.
import { useCanReport } from "@/components/reports/report-button";
import { ReportDialog } from "@/components/reports/report-dialog";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows three small pictures.
import { ChevronDownIcon, FlagIcon, TrashIcon } from "@/components/ui/icons";
// borrows the helper that writes the time of a message.
import { formatTime } from "@/lib/chat-time";
// borrows the shape of one message. "import type" loads no running code.
import type { ChatMessage } from "@/types/chat";

// the look of one row in the small menu.
const MENU_ROW = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-primary/15";

// what one bubble needs to know.
type ChatMessageItemProps = {
  message: ChatMessage;
  isOwn: boolean;
  // true for the first bubble of a group. it carries the name and the time.
  startsGroup: boolean;
  // true for the last bubble of a group. it carries the photo.
  endsGroup: boolean;
  // the address of the writer's photo, or null for the two letters.
  photo: string | null;
  canDelete: boolean;
  onDelete: (id: string) => Promise<void>;
};

/**
 * one message bubble. own messages sit on the right, other people's on the left.
 * a small arrow in the corner opens "report" and "delete".
 * safety: the name and the text are shown as plain text, so nothing in them can run as code.
 */
export function ChatMessageItem({ message, isOwn, startsGroup, endsGroup, photo, canDelete, onDelete }: ChatMessageItemProps) {
  // only students report, and never their own words.
  const canReport = useCanReport(message.author.id);
  // without any action, no arrow is drawn.
  const hasActions = canReport || canDelete;
  // the profile page of the writer.
  const profileHref = `/users/${message.author.id}`;

  // true after a tap on the bubble. a phone has no mouse to hover with, so a tap shows the arrow.
  const [isTapped, setIsTapped] = useState(false);
  // which extra part is open: nothing, the menu, or the delete question.
  const [open, setOpen] = useState<"none" | "menu" | "confirm">("none");
  // true while the report popup is on screen.
  const [isReporting, setIsReporting] = useState(false);
  // true while the delete request runs.
  const [isDeleting, setIsDeleting] = useState(false);

  // points at the whole message, to know whether a press landed outside it.
  const itemRef = useRef<HTMLLIElement>(null);
  // points at the arrow, so the keyboard focus can go back to it.
  const arrowRef = useRef<HTMLButtonElement>(null);
  // points at the menu or the question, to scroll it into view.
  const extraRef = useRef<HTMLDivElement>(null);
  // a unique name that connects the arrow to its menu, for screen readers.
  const menuId = useId();

  // while something is shown, a press outside this message hides it again.
  useEffect(() => {
    // nothing to watch.
    if (!isTapped && open === "none") return;
    // hides the menu when the press is not inside this message.
    function handlePointerDown(event: PointerEvent) {
      if (itemRef.current?.contains(event.target as Node)) return;
      setIsTapped(false);
      // the delete question stays open while the delete runs.
      if (!isDeleting) setOpen("none");
    }
    document.addEventListener("pointerdown", handlePointerDown);
    // removes the listener when it is not needed any more.
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isTapped, open, isDeleting]);

  // under the newest message, the menu can open below the visible area. this scrolls it into view.
  useEffect(() => {
    if (open !== "none") extraRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  // moves the focus to the arrow, one screen frame later, when the closed part is really gone.
  function focusArrow() {
    requestAnimationFrame(() => arrowRef.current?.focus());
  }

  // sends the delete, after the person said yes.
  async function confirmDelete() {
    setIsDeleting(true);
    await onDelete(message.id);
    // when the delete worked, this bubble is already gone and these lines change nothing.
    setIsDeleting(false);
    setOpen("none");
  }

  return (
    <li
      ref={itemRef}
      // "escape" closes the menu first. "stopPropagation" keeps the whole chat window open.
      onKeyDown={(event) => {
        if (event.key !== "Escape" || open === "none" || isDeleting) return;
        event.stopPropagation();
        setOpen("none");
        focusArrow();
      }}
      // a new group gets more space above it than the next bubble of the same group.
      className={`flex flex-col gap-1 ${startsGroup ? "mt-3" : "mt-0.75"} ${isOwn ? "items-end" : "items-start"}`}
    >
      {startsGroup ? (
        // the name and the time. "pl-10.5" lines them up with the bubble, right of the photo.
        <p className={`text-xs text-muted ${isOwn ? "" : "pl-10.5"}`}>
          {!isOwn && (
            <>
              <Link href={profileHref} className="font-semibold text-foreground hover:text-accent hover:underline">
                {message.author.name}
              </Link>
              {" · "}
            </>
          )}
          {/* own messages show the time only. screen readers still hear "You". */}
          {isOwn && <span className="sr-only">You, </span>}
          <time dateTime={message.created_at}>{formatTime(message.created_at)}</time>
        </p>
      ) : (
        // no visible name here, but screen readers still hear who wrote the message.
        <span className="sr-only">{isOwn ? "You" : message.author.name}</span>
      )}

      <div className={`flex w-full items-end gap-2 ${isOwn ? "justify-end" : ""}`}>
        {/* the place of the photo. it stays empty above the last bubble, so all bubbles line up. */}
        {!isOwn && (
          <div className="w-8.5 shrink-0">
            {endsGroup && (
              // "tabIndex -1" skips this link on the keyboard, because the name already links to the same page.
              <Link href={profileHref} tabIndex={-1} aria-label={`Profile of ${message.author.name}`} className="block rounded-full transition hover:brightness-125">
                <UserAvatar userId={message.author.id} name={message.author.name} src={photo} className="h-8.5 w-8.5 text-[11px]" />
              </Link>
            )}
          </div>
        )}

        {/* "group/bubble" lets the arrow react when the mouse is over the bubble. */}
        <div className="group/bubble relative max-w-[82%] min-w-0">
          {/* whitespace-pre-wrap keeps the line breaks. wrap-anywhere cuts a very long link. */}
          <p
            // a tap or click on the bubble shows or hides the arrow.
            onClick={() => hasActions && setIsTapped((tapped) => !tapped)}
            className={`rounded-2xl py-2 pl-3.5 text-sm whitespace-pre-wrap wrap-anywhere ${hasActions ? "pr-9" : "pr-3.5"} ${
              isOwn
                ? `bg-linear-to-br from-primary-strong to-electric text-white ${startsGroup ? "" : "rounded-tr-md"} rounded-br-md`
                : `border border-line bg-surface-raised ${startsGroup ? "" : "rounded-tl-md"} rounded-bl-md`
            }`}
          >
            {message.body}
          </p>

          {hasActions && (
            <button
              ref={arrowRef}
              type="button"
              onClick={() => setOpen((current) => (current === "none" ? "menu" : "none"))}
              aria-label={`Actions for the message of ${isOwn ? "you" : message.author.name}`}
              aria-expanded={open === "menu"}
              aria-controls={menuId}
              // hidden until hover, keyboard focus, a tap, or an open menu. a hidden arrow takes no clicks.
              className={`absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-background/80 text-foreground transition group-hover/bubble:pointer-events-auto group-hover/bubble:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 ${
                isTapped || open !== "none" ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <ChevronDownIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {open === "menu" && (
        <div ref={extraRef} id={menuId} className={`flex w-40 flex-col rounded-xl border border-line bg-surface-raised p-1 shadow-glow ${isOwn ? "" : "ml-10.5"}`}>
          {canReport && (
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                // closes the menu, then opens the popup.
                setOpen("none");
                setIsReporting(true);
              }}
              className={MENU_ROW}
            >
              <FlagIcon className="h-4 w-4" />
              Report
            </button>
          )}
          {canDelete && (
            <button type="button" onClick={() => setOpen("confirm")} className={`${MENU_ROW} text-danger`}>
              <TrashIcon className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>
      )}

      {open === "confirm" && (
        // the delete question, in place of a browser popup.
        <div ref={extraRef} role="group" aria-label="Delete this message?"
          className={`flex w-64 max-w-full flex-col items-center gap-1 rounded-2xl border border-danger/40 bg-danger/10 p-3.5 text-center ${isOwn ? "" : "ml-10.5"}`}>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-danger/15 text-danger">
            <TrashIcon />
          </span>
          <p className="mt-1 font-display text-sm font-semibold">Delete this message?</p>
          <p className="text-xs text-muted">This cannot be undone.</p>
          <div className="mt-2 flex w-full gap-2">
            {/* safety: the focus starts on the safe choice, so an "enter" pressed twice deletes nothing. */}
            <button
              type="button"
              autoFocus
              onClick={() => {
                setOpen("none");
                focusArrow();
              }}
              disabled={isDeleting}
              className={`${buttonStyles({ variant: "outline", size: "sm" })} flex-1`}
            >
              Keep it
            </button>
            <button type="button" onClick={confirmDelete} disabled={isDeleting} className={`${buttonStyles({ variant: "danger", size: "sm" })} flex-1`}>
              {isDeleting ? "Deleting..." : "Yes, delete"}
            </button>
          </div>
        </div>
      )}

      {/* the popup exists only while open, so every opening starts with an empty form. */}
      {isReporting && (
        <ReportDialog
          targetType="message"
          targetId={message.id}
          onClose={() => {
            setIsReporting(false);
            focusArrow();
          }}
        />
      )}
    </li>
  );
}
