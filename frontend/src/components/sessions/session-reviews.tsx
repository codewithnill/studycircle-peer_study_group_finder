// "use client" must be the very first line. the stars react to clicks, so this runs in the browser.
"use client";

// borrows react's tools for memory, for running code after drawing, and for handling a sent form.
import { useEffect, useState, type FormEvent } from "react";
// borrows the shared button look and the box for long text.
import { buttonStyles } from "@/components/ui/button-styles";
import { TextAreaField } from "@/components/ui/form-field";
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

/** five small pink stars that only show a number. */
function StarRow({ rating }: { rating: number }) {
  return (
    // "img" with a label makes a screen reader say the number, not five star signs.
    <span role="img" aria-label={`${rating} out of 5 stars`} className="tracking-wide">
      {STARS.map((star) => (
        <span key={star} aria-hidden="true" className={star <= Math.round(rating) ? "text-pink-400" : "text-line"}>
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-xl border border-line bg-background/60 p-4">
      {/* "fieldset" groups the five choices, and "legend" is their question. */}
      <fieldset disabled={isBusy}>
        <legend className="font-display text-sm font-semibold">How was this session?</legend>
        <div className="mt-1 flex items-center">
          {STARS.map((star) => (
            <label key={star} className="cursor-pointer rounded-lg px-1 text-4xl has-focus-visible:outline-2 has-focus-visible:outline-accent">
              {/* a real radio button, hidden from the eye. the arrow keys work on it. */}
              <input type="radio" name={`rating-${sessionId}`} value={star} checked={rating === star}
                onChange={() => setRating(star)} className="sr-only" />
              <span aria-hidden="true" className={star <= rating ? "text-pink-400" : "text-line"}>★</span>
              <span className="sr-only">{`${star} of 5, ${WORDS[star]}`}</span>
            </label>
          ))}
          <span aria-hidden="true" className="ml-3 text-sm font-semibold text-pink-400">{WORDS[rating]}</span>
        </div>
      </fieldset>

      {/* safety: the server checks the length again. the browser limit can be bypassed. */}
      <TextAreaField id={`review-comment-${sessionId}`} label="Comment" optional rows={3} value={comment}
        maxLength={COMMENT_MAX} placeholder="What helped? What could be better?"
        onChange={(event) => setComment(event.target.value)} />

      {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">🔒 The leader does not see your name.</p>
        <div className="flex gap-2">
          <button type="button" disabled={isBusy} onClick={onCancel} className={buttonStyles({ variant: "ghost", size: "sm" })}>
            Not now
          </button>
          <button type="submit" disabled={isBusy || rating === 0} className={buttonStyles({ size: "sm" })}>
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
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-background/60 p-4 text-sm">
      <div className="min-w-0">
        <p className="text-xs text-muted">Your review</p>
        <StarRow rating={review.rating} />
        {/* safety: the comment was typed by a person. it is shown as plain text, never as html. */}
        {review.comment && <p className="wrap-anywhere">{review.comment}</p>}
      </div>
      {onEdit && (
        <button type="button" onClick={onEdit} className={buttonStyles({ variant: "outline", size: "sm" })}>
          Edit
        </button>
      )}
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
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-background/60 p-4 text-sm">
      <div className="flex items-center gap-5">
        <div className="shrink-0 text-center">
          <p className="font-display text-4xl font-bold text-pink-400">{average.toFixed(1)}</p>
          <StarRow rating={average} />
          <p className="text-muted">{reviews.length === 1 ? "1 review" : `${reviews.length} reviews`}</p>
        </div>
        {/* the bars, from 5 stars down to 1. */}
        <ul className="flex flex-1 flex-col gap-1">
          {[...STARS].reverse().map((star) => {
            const count = reviews.filter((review) => review.rating === star).length;
            return (
              <li key={star} aria-label={`${star} stars: ${count}`} className="flex items-center gap-2 text-xs text-muted">
                <span className="w-7 shrink-0">{star} ★</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                  {/* the width depends on the data, so it is set with "style". */}
                  <span className="block h-full rounded-full bg-pink-400" style={{ width: `${(count / reviews.length) * 100}%` }} />
                </span>
                <span className="w-5 shrink-0 text-right">{count}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-xs text-muted">Names are hidden.</p>
      {/* a long list scrolls inside its own box, so the card stays short. */}
      <ul className="flex max-h-60 flex-col gap-2 overflow-y-auto">
        {reviews.map((review, index) => (
          // the server sends no id, to keep writers hidden, so the place in the list is the key.
          <li key={index} className="rounded-xl border border-line bg-surface-raised px-3 py-2">
            <StarRow rating={review.rating} />
            <p className={`wrap-anywhere ${review.comment ? "" : "text-muted"}`}>{review.comment ?? "No comment"}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
