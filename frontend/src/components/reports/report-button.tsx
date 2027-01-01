// "use client" must be the very first line. the button reacts to clicks in the browser.
"use client";

// useState remembers whether the popup is open.
import { useState } from "react";
// borrows the report popup.
import { ReportDialog } from "@/components/reports/report-dialog";
// borrows the shared button look and the flag picture.
import { flatButtonStyles } from "@/components/ui/button-styles";
import { FlagIcon } from "@/components/ui/icons";
// borrows "who is logged in".
import { useAuth } from "@/hooks/use-auth";
// borrows the report word list. "import type" loads no running code.
import type { ReportTargetType } from "@/types/report";

/**
 * tells whether the logged-in person may report a thing made by "ownerId".
 * only students send reports, and never about their own things.
 * safety: this only hides the button. the server checks every report again.
 */
export function useCanReport(ownerId: number): boolean {
  const { user } = useAuth();
  // "?." gives undefined when nobody is logged in, so the answer is then false.
  return user?.role === "student" && user.id !== ownerId;
}

// the props of the button.
type ReportButtonProps = {
  targetType: ReportTargetType;
  targetId: number | string;
  // the person who owns or wrote the thing.
  ownerId: number;
  // the words on the button.
  label?: string;
  // the words read by a screen reader, when the visible words are too short.
  ariaLabel?: string;
  // another look in place of the shared button. it also leaves out the flag.
  className?: string;
  disabled?: boolean;
};

/**
 * a "report" button with its popup. it draws nothing for a person who may not report.
 */
export function ReportButton({ targetType, targetId, ownerId, label = "Report", ariaLabel, className, disabled }: ReportButtonProps) {
  const canReport = useCanReport(ownerId);
  const [isOpen, setIsOpen] = useState(false);

  if (!canReport) return null;

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} disabled={disabled} aria-label={ariaLabel} aria-haspopup="dialog"
        className={className ?? flatButtonStyles({ variant: "outline", size: "sm" })}>
        {!className && <FlagIcon className="h-4 w-4 text-amber-400" />}
        {label}
      </button>
      {/* the popup exists only while open, so every opening starts with an empty form. */}
      {isOpen && <ReportDialog targetType={targetType} targetId={targetId} onClose={() => setIsOpen(false)} />}
    </>
  );
}
