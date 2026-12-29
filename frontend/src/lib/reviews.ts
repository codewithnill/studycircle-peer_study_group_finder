// borrows the shared axios instance. it sends the login cookies with every request.
import { api } from "@/lib/api";
// borrows the shapes. "import type" loads no running code.
import type { MyReview, SessionReviews } from "@/types/session";

// the longest comment the server accepts.
export const COMMENT_MAX = 500;

/** loads the reviews of one session. a member gets their own, the leader gets all of them without names. */
export async function getReviews(sessionId: number) {
  const response = await api.get<{ data: SessionReviews }>(`/sessions/${sessionId}/reviews`);
  return response.data.data;
}

/**
 * saves a review and gives back the saved one.
 * a number as "reviewId" means an old review is changed. "null" means a new one is made.
 */
export async function saveReview(sessionId: number, reviewId: number | null, rating: number, comment: string) {
  // an empty comment is sent as "null", which also clears an old comment.
  const body = { rating, comment: comment.trim() || null };
  const response =
    reviewId === null
      ? await api.post<{ data: MyReview }>(`/sessions/${sessionId}/reviews`, body)
      : await api.patch<{ data: MyReview }>(`/reviews/${reviewId}`, body);
  return response.data.data;
}
