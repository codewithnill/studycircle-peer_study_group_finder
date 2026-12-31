// "use client" must be the very first line. the popup reacts to clicks, so it runs in the browser.
"use client";

// useId makes unique names, useLayoutEffect runs code right before the popup is painted,
// useRef keeps a link to a box on screen, and ReactNode means "anything react can draw".
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
// borrows the shared button look.
import { buttonStyles } from "@/components/ui/button-styles";
// borrows the small drawings of the buttons.
import { CheckIcon, CloseIcon, RetryIcon } from "@/components/ui/icons";
// borrows the shared close button, so every popup closes the same way.
import { CloseButton } from "@/components/ui/close-button";

// the drawings for the round picture at the top. each one is a line drawing on a 24 by 24 grid.
const ICONS = {
  lock: <path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3" />,
  unlock: <path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 7.700-1.500" />,
  archive: <path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  warning: <path d="M12 4l9 16H3zM12 10v4M12 17h.01" />,
  check: <path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM8 12.5l2.5 2.5L16 9.5" />,
  logout: <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />,
  flag: <path d="M5 21V4M5 4h13l-3 4.500 3 4.500H5" />,
  question: <path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .900-1 1.700M12 17h.01" />,
};

export type PopupIcon = keyof typeof ICONS;

// the colors of the two looks. red is for removing or blocking, violet is for a safe action.
// every class is written in full, because tailwind finds classes by reading the files.
const TONES = {
  danger: {
    border: "border-danger/50",
    bar: "bg-danger",
    ring: "bg-danger/15 text-danger ring-danger/5",
    button: `${buttonStyles({ variant: "outline" })} border-danger/60! bg-danger/10! text-danger!`,
  },
  primary: {
    border: "border-primary/60",
    bar: "bg-primary",
    ring: "bg-primary/15 text-primary ring-primary/5",
    button: buttonStyles(),
  },
};

export type PopupTone = keyof typeof TONES;

// what the top part of a popup needs.
type PopupTopProps = {
  titleId: string;
  title: string;
  icon: PopupIcon;
  detailId?: string;
  detail?: ReactNode;
  tone?: PopupTone;
};

/**
 * the top part of every popup: the round picture, the title, and one line under it.
 * the bigger popups use it too, so all popups of the app look alike.
 */
export function PopupTop({ titleId, title, icon, detailId, detail, tone = "primary" }: PopupTopProps) {
  return (
    <>
      {/* the big picture. it grows gently when it appears. "starting:" is the look before the first draw. */}
      <span aria-hidden="true" className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full ring-8 transition duration-300 starting:scale-50 starting:opacity-0 motion-reduce:transition-none ${TONES[tone].ring}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
          {ICONS[icon]}
        </svg>
      </span>
      <h2 id={titleId} className="mt-2 text-center font-display text-xl font-semibold wrap-anywhere">
        {title}
      </h2>
      {/* a "div", not a "p", because the line can hold a name with a hover card. */}
      {detail && (
        <div id={detailId} className="text-center text-muted wrap-anywhere">
          {detail}
        </div>
      )}
    </>
  );
}

// everything that changes from one question to the next.
type MessagePopupProps = {
  title: string;
  // the line under the title.
  detail?: ReactNode;
  tone?: PopupTone;
  icon?: PopupIcon;
  // extra parts, such as a reason box or an error line.
  children?: ReactNode;
  cancelLabel?: string;
  confirmLabel: string;
  busyLabel: string;
  isBusy: boolean;
  // turns the action button off, for example when the group is full.
  isConfirmOff?: boolean;
  // true puts the keyboard in the text box, for a popup that cannot work without typing.
  focusField?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * the one message box of the app. it has the look of the report result box: a colored top line,
 * a round picture, a title, one line, and the buttons.
 * "dialog" is the html popup. the browser darkens the page and keeps the keyboard inside it.
 */
export function MessagePopup({
  title,
  detail,
  tone = "danger",
  icon,
  children,
  cancelLabel = "Cancel",
  confirmLabel,
  busyLabel,
  isBusy,
  isConfirmOff = false,
  focusField = false,
  onCancel,
  onConfirm,
}: MessagePopupProps) {
  // points at the <dialog> box and at the cancel button.
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  // a unique start for the ids.
  const id = useId();
  const look = TONES[tone];

  // opens the popup when it appears, and closes it when it leaves.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    // safety: the keyboard starts on the safe choice, so an "enter" pressed twice removes nothing.
    const field = focusField ? dialog?.querySelector("textarea") : null;
    (field ?? cancelRef.current)?.focus();
    return () => dialog?.close();
  }, [focusField]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={detail ? `${id}-detail` : undefined}
      // "cancel" happens on the "escape" key. the popup is closed by the parent, not by the browser.
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onCancel();
      }}
      // covers a browser that closes the popup by itself.
      onClose={() => {
        if (!dialogRef.current?.open) onCancel();
      }}
      // stops "escape" here, so a chat window or a menu behind does not close too.
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
      // the text classes are set again, so the popup looks the same wherever it is placed.
      className={`m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border ${look.border} bg-surface p-0 text-center text-sm font-normal whitespace-normal text-foreground shadow-glow backdrop:bg-black/70`}
    >
      <div className="relative flex flex-col items-center gap-3 p-6 pt-8">
        {/* the colored line at the top. */}
        <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${look.bar}`} />
        <CloseButton onClick={onCancel} disabled={isBusy} className="absolute top-3 right-3" />
        {/* without a chosen picture, the look picks one. */}
        <PopupTop titleId={`${id}-title`} title={title} detailId={`${id}-detail`} detail={detail} tone={tone}
          icon={icon ?? (tone === "danger" ? "warning" : "check")} />
        {/* the extra parts read from the left, like a normal form. */}
        {children && <div className="flex w-full flex-col gap-3 text-left">{children}</div>}
        {/* the quiet choice comes first. both buttons share the width. */}
        <div className="mt-2 flex w-full flex-wrap gap-2.5">
          <button ref={cancelRef} type="button" onClick={onCancel} disabled={isBusy} className={`${buttonStyles({ variant: "outline" })} flex-1`}>
            <CloseIcon className="h-4 w-4 text-danger" />
            {cancelLabel}
          </button>
          {/* off while the request runs, so it cannot be sent twice. */}
          <button type="button" onClick={onConfirm} disabled={isBusy || isConfirmOff} className={`${look.button} flex-1`}>
            {/* a round arrow for a new try, and a tick for every "yes". */}
            {confirmLabel === "Try again" ? <RetryIcon className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
            {isBusy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
