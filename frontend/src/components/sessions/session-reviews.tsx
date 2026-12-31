// "use client" must be the very first line. the stars react to clicks, so this runs in the browser.
"use client";

// borrows react's tools for memory, for running code after drawing, and for handling a sent form.
import { useEffect, useState, type FormEvent } from "react";
// borrows the number that counts up and the bar that grows, both starting from 0.
import { CountUp, GrowingBar, HubIcon } from "@/components/dashboard/hub-look";
// borrows the shared button look and the box for long text.
import { flatButtonStyles } from "@/components/ui/button-styles";
import { TextAreaField } from "@/components/ui/form-field";
// borrows the line drawings: the star, the send arrow, the tick and the pencil.
import { CheckIcon, CloseIcon, PencilIcon, SendIcon, StarIcon } from "@/components/ui/icons";
// borrows the status code reader.
import { getErrorStatus } from "@/lib/api-error";
// borrows the review calls, and the sentence maker for errors.
import { COMMENT_MAX, getReviews, saveReview } from "@/lib/reviews";
import { getSessionErrorText } from "@/lib/sessions";
// borrows the shapes. "import type" loads no running code.
import type { MyReview, SessionReviews } from "@/types/session";

// the word for each number of stars. the place in the list is the number.
const WORDS = ["", "Poor", "Fair", "Okay", "Good", "Great"];
const STARS = [1, 2, 3, 4, 5];
// the look shared by the rating form and "your review": a violet edge and a soft blue light.
const BOX = "flex flex-col overflow-hidden rounded-xl border border-violet-500/35 bg-background/60 bg-[radial-gradient(120%_90%_at_100%_0%,rgba(37,99,235,0.16),transparent_60%)] sm:flex-row";
// the colored panel with the stars. on a phone it sits on top, and on wider screens it is on the left.
const SIDE = "flex shrink-0 flex-col items-center justify-center gap-2 border-b border-line bg-linear-to-br from-violet-600/30 to-blue-600/15 p-4 text-center sm:w-52 sm:border-r sm:border-b-0";

/**
 * a "hook" is a reusable piece of react logic. this one loads the reviews of one session.
 * "isOn" is false for sessions that are not completed, so no request is sent for them.
 */
export function useReviews(sessionId: number, isOn: boolean) {
  const [reviews, setReviews] = useState<SessionReviews | null>(null);
  const [error, setError] = useState("");
  // raising this number loads the reviews again.
  const [attempt, setAttempt] = useState(0);

  // useEffect runs after the card is drawn.
  useEffect(() => {
    if (!isOn) return;
    // "ignore" stops an old answer from being saved after the card is gone.
    let ignore = false;
    getReviews(sessionId)
      .then((reply) => {
        if (ignore) return;
        setReviews(reply);
        setError("");
      })
      .catch((failure: unknown) => {
        if (!ignore) setError(getSessionErrorText(failure));
      });
    return () => {
      ignore = true;
    };
  }, [sessionId, isOn, attempt]);

  return {
    reviews,
    error,
    reload: () => setAttempt((value) => value + 1),
    // puts a just saved review on screen without asking the server again.
    setMyReview: (myReview: MyReview) => setReviews({ session_id: sessionId, my_review: myReview }),
  };
}

/** five violet stars that only show a number. "className" can make them bigger. */
function StarRow({ rating, className = "" }: { rating: number; className?: string }) {
  return (
    // "img" with a label makes a screen reader say the number, not five star signs.
    <span role="img" aria-label={`${rating} out of 5 stars`} className={`tracking-wide ${className}`}>
      {STARS.map((star) => (
        <span key={star} aria-hidden="true" className={star <= Math.round(rating) ? "text-violet-400" : "text-line"}>
          ★
        </span>
      ))}
    </span>
  );
}

type ReviewFormProps = {
  sessionId: number;
  // the old review when it is being changed, otherwise "null".
  review: MyReview | null;
  onSaved: (review: MyReview) => void;
  onCancel: () => void;
  // runs when the session or the review is gone.
  onOutdated: (error: unknown) => void;
};

/** the box where a member picks stars and writes an optional comment. */
export function ReviewForm({ sessionId, review, onSaved, onCancel, onOutdated }: ReviewFormProps) {
  // 0 means no star is picked yet.
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? "");
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState("");

  // sends the review.
  async function handleSubmit(event: FormEvent) {
    // stops the browser from reloading the page.
    event.preventDefault();
    setIsBusy(true);
    setProblem("");
    try {
      onSaved(await saveReview(sessionId, review?.id ?? null, rating, comment));
    } catch (error) {
      if (getErrorStatus(error) === 404) {
        onOutdated(error);
        return;
      }
      // the server's words say why, for example "you were marked as absent from this session".
      setProblem(getSessionErrorText(error));
      setIsBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={BOX}>
      {/* "fieldset" groups the five choices, and "legend" is their question, read by screen readers. */}
      <fieldset disabled={isBusy} className={SIDE}>
        <legend className="sr-only">How was this session?</legend>
        {/* the word for the picked stars. */}
        <p aria-hidden="true" className={`font-display font-bold text-violet-300 ${rating ? "text-3xl" : "text-xl"}`}>
          {WORDS[rating] || "Pick a star"}
        </p>
        <div className="flex justify-center">
          {STARS.map((star) => (
            <label key={star} className="cursor-pointer rounded-lg p-0.5 transition-transform hover:scale-115 has-focus-visible:outline-2 has-focus-visible:outline-accent motion-reduce:transform-none">
              {/* a real radio button, hidden from the eye. the arrow keys work on it. */}
              <input type="radio" name={`rating-${sessionId}`} value={star} checked={rating === star}
                onChange={() => setRating(star)} className="sr-only" />
              <StarIcon isFilled={star <= rating} className={`h-8 w-8 ${star <= rating ? "text-violet-400" : "text-muted/40"}`} />
              <span className="sr-only">{`${star} of 5, ${WORDS[star]}`}</span>
            </label>
          ))}
        </div>
        <p aria-hidden="true" className="text-xs text-muted">{rating} of 5</p>
        {/* safety: the server leaves the name out of what the leader gets. this line only says so. */}
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
          {/* a crossed eye: nobody sees the name. */}
          <HubIcon name="eyeOff" className="h-4 w-4 text-accent" />
          You stay hidden
          <span className="sr-only">: the leader does not see your name.</span>
        </p>
      </fieldset>

      {/* the right side: the question, the comment and the buttons. "min-w-0" lets it shrink. */}
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <p aria-hidden="true" className="font-display font-semibold">How was this session?</p>

        {/* safety: the server checks the length again. the browser limit can be bypassed. */}
        <TextAreaField id={`review-comment-${sessionId}`} label="Comment" optional rows={3} value={comment}
          maxLength={COMMENT_MAX} placeholder="What helped? What could be better?"
          onChange={(event) => setComment(event.target.value)} />

        {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button type="button" disabled={isBusy} onClick={onCancel} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <CloseIcon className="h-4 w-4 text-danger" />
            Not now
          </button>
          <button type="submit" disabled={isBusy || rating === 0} className={flatButtonStyles({ size: "sm" })}>
            {/* a tick for saving a change, and a paper plane for sending a new review. */}
            {review ? <CheckIcon className="h-4 w-4" /> : <SendIcon className="h-4 w-4" />}
            {isBusy ? "Sending..." : review ? "Save review" : "Send review"}
          </button>
        </div>
      </div>
    </form>
  );
}

/** the member's own saved review. "onEdit" is missing when it can no longer be changed. */
export function OwnReview({ review, onEdit }: { review: MyReview; onEdit?: () => void }) {
  return (
    <div className={`${BOX} text-sm`}>
      {/* the word and the stars, in the same colored panel as the form. */}
      <div className={SIDE}>
        <p aria-hidden="true" className="font-display text-xl font-bold text-violet-300">{WORDS[review.rating]}</p>
        <StarRow rating={review.rating} className="text-xl" />
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-xs text-muted">Your review</p>
          {/* safety: the comment was typed by a person. it is shown as plain text, never as html. */}
          <p className={`wrap-anywhere ${review.comment ? "" : "text-muted"}`}>{review.comment ?? "No comment"}</p>
        </div>
        {onEdit && (
          <button type="button" onClick={onEdit} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <PencilIcon className="h-4 w-4 text-primary" />
            Edit
          </button>
        )}
      </div>
    </div>
  );
}

type ReviewSummaryProps = {
  average: number;
  reviews: { rating: number; comment: string | null }[];
};

/** what the leader sees: the average, a bar for each number of stars, and every review without a name. */
export function ReviewSummary({ average, reviews }: ReviewSummaryProps) {
  return (
    // a violet edge and a soft blue light in the top right corner, like the session cards.
    <div className="overflow-hidden rounded-xl border border-violet-500/30 bg-surface bg-[radial-gradient(120%_90%_at_100%_0%,rgba(37,99,235,0.14),transparent_60%)] text-sm">
      {/* the title row. it tells the leader that no name is shown. */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <p className="font-display font-semibold">Session reviews</p>
        <p className="text-xs text-muted">Names are hidden</p>
      </div>

      <div className="flex flex-col gap-4 p-4">
        {/* on a phone the score sits above the bars. "sm:" puts them side by side on wider screens. */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
          {/* the violet score box. */}
          <div className="flex shrink-0 flex-col items-center justify-center rounded-xl border border-violet-500/45 bg-violet-500/10 px-4 py-3 sm:w-40">
            <p className="font-display text-5xl font-bold text-violet-300">
              {/* counts up from 0, with one digit after the dot. */}
              <CountUp value={average} digits={1} />
            </p>
            <StarRow rating={average} />
            <p className="text-xs text-muted">{reviews.length === 1 ? "1 review" : `${reviews.length} reviews`}</p>
          </div>
          {/* the bars, from 5 stars down to 1. */}
          <ul className="flex flex-1 flex-col gap-1.5">
            {[...STARS].reverse().map((star) => {
              // how many reviews gave this number of stars.
              const count = reviews.filter((review) => review.rating === star).length;
              return (
                <li key={star} aria-label={`${star} stars: ${count}`} className="flex items-center gap-2.5 text-xs text-muted">
                  <span className="w-7 shrink-0">{star} ★</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                    {/* the colored part grows from 0 to its share of all reviews. */}
                    <GrowingBar percent={(count / reviews.length) * 100} className="bg-linear-to-r from-violet-600 to-violet-400" />
                  </span>
                  <span className="w-5 shrink-0 text-right">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* two comments in a row on wider screens. a long list scrolls inside its own box. */}
        <ul className="grid max-h-72 gap-2.5 overflow-y-auto sm:grid-cols-2">
          {reviews.map((review, index) => (
            // the server sends no id, to keep writers hidden, so the place in the list is the key.
            <li key={index} className="rounded-xl border border-line bg-surface-raised px-3.5 py-3">
              <StarRow rating={review.rating} />
              {/* safety: the comment was typed by a person. it is shown as plain text, never as html. */}
              <p className={`wrap-anywhere ${review.comment ? "" : "text-muted"}`}>{review.comment ?? "No comment"}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
