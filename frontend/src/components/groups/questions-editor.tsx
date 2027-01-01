// "use client" must be the very first line. this part has boxes and buttons.
"use client";

// borrows the line drawings of the study hub, for the icons of the two buttons.
import { HubIcon } from "@/components/dashboard/hub-look";
// borrows the shared button look, the error lines, and the shared one line text box.
import { buttonStyles } from "@/components/ui/button-styles";
import { FieldMessages, FormField } from "@/components/ui/form-field";
// borrows the type of the field errors. "import type" loads no running code.
import type { FieldErrors } from "@/lib/api-error";
// borrows the limits of join questions.
import { JOIN_QUESTION_MAX_LENGTH, JOIN_QUESTIONS_MAX } from "@/lib/join-requests";

// one example for each of the five boxes, so no two boxes show the same words.
const PLACEHOLDERS = [
  "For example: Which topic is hardest?",
  "For example: When can you study?",
  "For example: What grade do you want?",
  "For example: How do you like to study?",
  "For example: What can you teach others?",
];

type QuestionsEditorProps = {
  // the questions typed so far.
  questions: string[];
  // every message of the form. the ones of this box start with "questions".
  errors: FieldErrors;
  // runs with the new list after each change.
  onChange: (questions: string[]) => void;
};

/**
 * the part of the group form where the leader writes up to five join questions.
 * it keeps nothing itself: the form holds the list.
 */
export function QuestionsEditor({ questions, errors, onChange }: QuestionsEditorProps) {
  // with no question yet, one empty box still shows. it is only on screen:
  // the form's list stays empty until something is typed, so an untouched box is never sent or checked.
  const shown = questions.length === 0 ? [""] : questions;

  return (
    // "role=group" tells a screen reader that these boxes belong together, under one name.
    // there is no border around them, so they look like every other field of the form.
    <div role="group" aria-labelledby="group-questions-label" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        {/* the same look as the label of every other field. */}
        <p id="group-questions-label" className="text-sm font-medium text-foreground">
          Join questions<span className="ml-1 font-normal text-muted">(optional)</span>
        </p>
        <p className="text-xs text-muted">Students answer these when they ask to join. Up to {JOIN_QUESTIONS_MAX}.</p>
      </div>

      {shown.map((question, index) => (
        // the place in the list is the key, because a question has no id while it is typed.
        <div key={index} className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <FormField
              id={`group-questions_${index}`}
              label={`Question ${index + 1}`}
              type="text"
              placeholder={PLACEHOLDERS[index]}
              maxLength={JOIN_QUESTION_MAX_LENGTH}
              value={question}
              errors={errors[`questions_${index}`]}
              // "map" copies the list and swaps only this question.
              onChange={(event) => onChange(shown.map((old, place) => (place === index ? event.target.value : old)))}
            />
          </div>
          {/* the box that shows before anything is typed has nothing to remove. */}
          {questions.length > 0 && (
            <button
              type="button"
              // "filter" copies the list without this question.
              onClick={() => onChange(questions.filter((_, place) => place !== index))}
              aria-label={`Remove question ${index + 1}`}
              // the top margin lines the button up with the box, under its label.
              // only the icon is red, so the button stays calm. the "!" makes a class win over the shared button classes.
              className={`${buttonStyles({ variant: "outline", size: "sm" })} self-end rounded-md! sm:mt-7 sm:self-start`}
            >
              <span className="text-danger"><HubIcon name="trash" className="h-4 w-4" /></span>
              Remove
            </button>
          )}
        </div>
      ))}

      {/* messages of the server about the whole list. */}
      <FieldMessages id="group-questions" errors={errors.questions} />

      <div className="flex flex-wrap items-center gap-3">
        {shown.length < JOIN_QUESTIONS_MAX && (
          <button type="button" onClick={() => onChange([...shown, ""])} className={`${buttonStyles({ variant: "outline", size: "sm" })} rounded-md!`}>
            <HubIcon name="plus" className="h-4 w-4" />
            Add question
          </button>
        )}
        <span className="text-xs text-muted">
          {shown.length} of {JOIN_QUESTIONS_MAX}
        </span>
      </div>
    </div>
  );
}
