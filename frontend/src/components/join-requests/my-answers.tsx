// "use client" must be the very first line. this part has buttons and a form.
"use client";

// useState remembers a value between draws. FormEvent is only a type, for a form being sent.
import { type FormEvent, useState } from "react";
// borrows the shared button look and the shared long text box.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small line drawings of the study hub, for the eye on the button.
import { HubIcon } from "@/components/dashboard/hub-look";
import { TextAreaField } from "@/components/ui/form-field";
// borrows the helpers that read a failed request.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the save call and the answer limit.
import { JOIN_ANSWER_MAX_LENGTH, updateJoinAnswers } from "@/lib/join-requests";
// borrows the shape of one request. "import type" loads no running code.
import type { MyJoinRequest } from "@/types/join-request";
// borrows the small drawings of the buttons.
import { CloseIcon, PencilIcon } from "@/components/ui/icons";

type MyAnswersProps = {
  request: MyJoinRequest;
  // runs after the server saved the new answers.
  onSaved: (changed: MyJoinRequest) => void;
  // runs when the screen is old (for example the leader answered a moment ago).
  onOutOfDate: (text: string) => void;
};

/**
 * the answers of one request of the student: closed, open, or being edited.
 * safety: hiding "edit answers" is only for looks. the server refuses a change after the request is answered.
 */
export function MyAnswers({ request, onSaved, onOutOfDate }: MyAnswersProps) {
  // true while the answers show.
  const [isOpen, setIsOpen] = useState(false);
  // the edited words by answer id, or null when nothing is being edited.
  const [draft, setDraft] = useState<Record<number, string> | null>(null);
  // the message under each box.
  const [errors, setErrors] = useState<Record<number, string>>({});
  // one message for any other failure.
  const [formError, setFormError] = useState<string | null>(null);
  // true while the server is working.
  const [isBusy, setIsBusy] = useState(false);
  // true when the student has just saved.
  const [isSaved, setIsSaved] = useState(false);

  const isPending = request.status === "pending";
  // boxes show only while the request still waits, even if the status changed during the typing.
  const isEditing = isPending && draft !== null;
  // one id for the panel, so the button can point at it.
  const panelId = `answers-${request.id}`;

  // true while every box still holds the saved words. spaces at the ends do not count,
  // and a change that is undone counts as no change.
  const isUnchanged = draft !== null && request.answers.every((item) => (draft[item.id] ?? "").trim() === item.answer);

  // fills the boxes with the saved words.
  function startEditing() {
    setDraft(Object.fromEntries(request.answers.map((item) => [item.id, item.answer])));
    setErrors({});
    setFormError(null);
    setIsSaved(false);
  }

  // saves every answer in one request.
  async function save(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    if (!draft || isBusy || isUnchanged) return;

    const answers = request.answers.map((item) => ({ id: item.id, answer: (draft[item.id] ?? "").trim() }));
    // every answer is required.
    const found: Record<number, string> = {};
    for (const item of answers) {
      if (item.answer === "") found[item.id] = "Please answer this question.";
    }
    setErrors(found);
    setFormError(null);
    const firstMissing = answers.find((item) => item.answer === "");
    if (firstMissing) {
      // moves the cursor to the first empty box.
      document.getElementById(`answer-${firstMissing.id}`)?.focus();
      return;
    }

    setIsBusy(true);
    try {
      const changed = await updateJoinAnswers(request.id, answers);
      setDraft(null);
      setIsSaved(true);
      onSaved(changed);
    } catch (error) {
      const status = getErrorStatus(error);
      // 409: the request is not pending any more. 404: it is gone.
      if (status === 409 || status === 404) {
        setDraft(null);
        onOutOfDate(getErrorMessage(error));
        return;
      }
      setFormError(status === 429 ? "Too many tries. Please wait one minute, then try again." : getErrorMessage(error));
    } finally {
      // "finally" runs after success and after failure.
      setIsBusy(false);
    }
  }

  return (
    // the "fragment" adds no box, so the button and the panel sit in the parent's row.
    <>
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        className={`${flatButtonStyles({ variant: "outline", size: "sm" })} gap-2`}
      >
        {/* a crossed eye means "hide", and an open eye means "view". the words say the same. */}
        <HubIcon name={isOpen ? "eyeOff" : "eye"} className="h-4 w-4" />
        {isOpen ? "Hide answers" : "View my answers"}
      </button>

      {isOpen && (
        // "order-last w-full" puts the panel on its own line, under all the buttons.
        <div id={panelId} className="order-last flex w-full flex-col gap-3 rounded-xl border border-line bg-background/60 p-4 text-sm wrap-anywhere">
          {isEditing ? (
            <form onSubmit={save} noValidate className="flex flex-col gap-3">
              {request.answers.map((item, index) => (
                <TextAreaField
                  key={item.id}
                  id={`answer-${item.id}`}
                  label={item.question}
                  rows={3}
                  autoFocus={index === 0}
                  value={draft[item.id] ?? ""}
                  maxLength={JOIN_ANSWER_MAX_LENGTH}
                  errors={errors[item.id] ? [errors[item.id]] : []}
                  onChange={(event) => {
                    setDraft({ ...draft, [item.id]: event.target.value });
                    // the old message goes away while the student types.
                    setErrors((old) => {
                      const rest = { ...old };
                      delete rest[item.id];
                      return rest;
                    });
                  }}
                />
              ))}
              {formError && (
                <p role="alert" className="text-danger">
                  {formError}
                </p>
              )}
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setDraft(null)} disabled={isBusy} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
                  <CloseIcon className="h-4 w-4 text-danger" />
                  Cancel editing
                </button>
                <button type="submit" disabled={isBusy || isUnchanged} className={flatButtonStyles({ size: "sm" })}>
                  {isBusy ? "Saving..." : "Save answers"}
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* safety: the words were typed by people. react shows them as plain text. */}
              <dl className="flex flex-col gap-3">
                {request.answers.map((item) => (
                  <div key={item.id}>
                    <dt className="text-xs text-muted">{item.question}</dt>
                    <dd className="mt-0.5 whitespace-pre-line">{item.answer}</dd>
                  </div>
                ))}
              </dl>
              {isSaved && (
                <p role="status" className="text-accent">
                  Your answers were saved.
                </p>
              )}
              {isPending ? (
                <button type="button" onClick={startEditing} className={`${flatButtonStyles({ variant: "outline", size: "sm" })} self-start`}>
                  <PencilIcon className="h-4 w-4 text-accent" />
                  Edit answers
                </button>
              ) : (
                <p className="text-xs text-muted">Answers cannot be changed after a request is {request.status}.</p>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
