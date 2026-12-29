// "use client" must be the very first line. this part has boxes and buttons.
"use client";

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

      {questions.map((question, index) => (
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
              onChange={(event) => onChange(questions.map((old, place) => (place === index ? event.target.value : old)))}
            />
          </div>
          <button
            type="button"
            // "filter" copies the list without this question.
            onClick={() => onChange(questions.filter((_, place) => place !== index))}
            aria-label={`Remove question ${index + 1}`}
            // the top margin lines the button up with the box, under its label.
            className={`${buttonStyles({ variant: "outline", size: "sm" })} self-end sm:mt-7 sm:self-start`}
          >
            Remove
          </button>
        </div>
      ))}

      {/* messages of the server about the whole list. */}
      <FieldMessages id="group-questions" errors={errors.questions} />

      <div className="flex flex-wrap items-center gap-3">
        {questions.length < JOIN_QUESTIONS_MAX && (
          <button type="button" onClick={() => onChange([...questions, ""])} className={buttonStyles({ variant: "outline", size: "sm" })}>
            + Add question
          </button>
        )}
        <span className="text-xs text-muted">
          {questions.length} of {JOIN_QUESTIONS_MAX}
        </span>
      </div>
    </div>
  );
}
