// "use client" must be the very first line. the buttons of this box react to clicks in the browser.
"use client";

// borrows the one message box of the app, and the types of its looks and picture names.
import { MessagePopup, type PopupIcon, type PopupTone } from "@/components/ui/message-popup";

// the props: the words of the box, whether the request is running, and the two answers.
type ConfirmBoxProps = {
  question: string;
  detail?: string;
  cancelLabel: string;
  confirmLabel: string;
  busyLabel: string;
  isBusy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  // "danger" (red) is the normal look. "primary" (violet) is for a safe action.
  tone?: PopupTone;
  icon?: PopupIcon;
};

/**
 * the "are you sure?" step of a card. it opens as the shared message box.
 */
export function ConfirmBox({ question, ...popup }: ConfirmBoxProps) {
  // the question becomes the title, and all other props are handed on unchanged.
  return <MessagePopup title={question} {...popup} />;
}
