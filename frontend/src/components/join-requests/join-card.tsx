// "use client" must be the very first line. this part handles a form in the browser.
"use client";

// FormEvent is the type of a form send. "import type" loads no running code.
import type { FormEvent } from "react";
// borrows the card frame of the group page, and the study hub violet.
import { STAT_COLORS } from "@/components/dashboard/hub-look";
import { GroupPanel } from "@/components/groups/group-panel";
// borrows the shared button look, the long text box, and the loading and error parts.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the drawings on the buttons.
import { CloseIcon, RetryIcon, SendIcon } from "@/components/ui/icons";
import { TextAreaField } from "@/components/ui/form-field";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the type of the join logic.
import type { JoinRequestControls } from "@/hooks/use-join-request";
// borrows the answer limit.
import { JOIN_ANSWER_MAX_LENGTH } from "@/lib/join-requests";
// borrows the shape of a group.
import type { GroupDetails } from "@/types/group";

type JoinCardProps = {
  group: GroupDetails;
  join: JoinRequestControls;
};

/**
 * the area under the top card: a short notice, the reason of a rejection, and the questions.
 */
export function JoinCard({ group, join }: JoinCardProps) {
  const request = join.lookup?.status === "ready" ? join.lookup.request : null;
  // the box shows only while asking is still possible.
  const canAsk = group.status === "active" && group.seats_left > 0 && request?.status !== "pending";

  const { questions } = join;

  // runs when the form is sent.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from loading the page again.
    event.preventDefault();
    join.send();
  }

  return (
    <>
      {join.notice && (
        <p
          // "alert" is read at once by screen readers, "status" waits for a quiet moment.
          role={join.notice.tone === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            join.notice.tone === "error" ? "border-danger/40 bg-danger/5 text-danger" : "border-accent/40 bg-accent/10"
          }`}
        >
          {join.notice.text}
        </p>
      )}

      {request?.status === "rejected" && (
        <div className="rounded-2xl border border-line bg-surface/70 p-6">
          <h2 className="font-display text-base font-semibold">Your last request was not accepted</h2>
          {/* safety: the reason was typed by a person. react shows it as plain text. */}
          {request.review_note && (
            <p className="mt-1 text-sm wrap-break-word whitespace-pre-line text-muted">Reply from the leader: {request.review_note}</p>
          )}
        </div>
      )}

      {join.isOpen && canAsk && (
        // the same card frame as "about" and "members". the form lies inside it.
        <GroupPanel
          color={STAT_COLORS.violet}
          icon="question"
          title="Ask to join this group"
          titleId="join-title"
          aside={
            // the count shows only when there is at least one question.
            questions && questions.length > 0 ? (
              <span className="text-xs text-muted">
                {questions.length} {questions.length === 1 ? "question" : "questions"}
              </span>
            ) : undefined
          }
        >
          <form onSubmit={handleSubmit} aria-labelledby="join-title" className="flex flex-col gap-5 p-6">
            {/* says who will read the answers. safety: react shows the name as plain text. */}
            {questions && questions.length > 0 && (
              <p className="text-sm text-muted">{group.leader.name} reads your answers before deciding.</p>
            )}
            {/* the three states of loading the questions. */}
            {join.isLoadingQuestions && <LoadingState label="Loading questions..." />}

            {join.questionsError && (
              <div role="alert" className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-danger">Could not load the questions. {join.questionsError}</p>
                <button type="button" onClick={() => void join.loadQuestions()} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
                  <RetryIcon className="h-4 w-4 text-accent" />
                  Try again
                </button>
              </div>
            )}

            {!join.isLoadingQuestions && questions?.length === 0 && (
              <p className="text-sm text-muted">The leader asks no questions.</p>
            )}

            {/* one box for each question. safety: the leader typed the words, and react shows them as plain text. */}
            {!join.isLoadingQuestions &&
              questions?.map((item, index) => (
                <div key={item.id} className="flex gap-3 wrap-anywhere">
                  {/* the number of the question. screen readers skip it. */}
                  <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/15 text-xs font-semibold">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <TextAreaField
                      id={`join-answer-${item.id}`}
                      label={item.question}
                      rows={3}
                      // the cursor starts in the first box.
                      autoFocus={index === 0}
                      placeholder="Write your answer"
                      value={join.answers[item.id] ?? ""}
                      maxLength={JOIN_ANSWER_MAX_LENGTH}
                      errors={join.answerErrors[item.id] ? [join.answerErrors[item.id]] : []}
                      onChange={(event) => join.setAnswer(item.id, event.target.value)}
                    />
                  </div>
                </div>
              ))}

            {join.questionsChanged && (
              <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3">
                <p className="text-sm text-danger">The questions have changed. Please reload</p>
                <button type="button" onClick={() => void join.loadQuestions()} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
                  <RetryIcon className="h-4 w-4 text-accent" />
                  Load new questions
                </button>
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
              <button type="button" onClick={join.close} className={flatButtonStyles({ variant: "outline" })}>
                <CloseIcon className="h-4 w-4 text-danger" />
                Not now
              </button>
              {/* off until the questions are on the screen and current. */}
              <button
                type="submit"
                disabled={join.isSending || join.isLoadingQuestions || join.questionsChanged || !questions}
                className={flatButtonStyles()}
              >
                <SendIcon className="h-4 w-4" />
                {join.isSending ? "Sending..." : "Send request"}
              </button>
            </div>
          </form>
        </GroupPanel>
      )}
    </>
  );
}
