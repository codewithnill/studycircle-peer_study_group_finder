// this file holds the fixed limits and sentences of the review routes.
// one shared place, so the service, the dto, and the tests can never disagree.

// the lowest and the highest number of stars.
export const REVIEW_RATING_MIN = 1;
export const REVIEW_RATING_MAX = 5;
// the longest comment. it matches the reviews.comment column.
export const REVIEW_COMMENT_MAX_LENGTH = 500;

// rate limits per address. "ttl" is the time window in milliseconds.
export const CREATE_REVIEW_THROTTLE = { default: { limit: 10, ttl: 60_000 } };
export const EDIT_REVIEW_THROTTLE = { default: { limit: 20, ttl: 60_000 } };

// 404: the review does not exist, or it belongs to another person.
// safety: the same sentence for both, so nobody can find out which reviews exist.
export const REVIEW_NOT_FOUND_MESSAGE = 'This review does not exist';
// 403 sentences: a member who may not review.
export const REVIEW_OWN_SESSION_MESSAGE = 'You cannot review a session you lead';
export const REVIEW_JOINED_LATE_MESSAGE = 'Only members who joined before the session can review it';
export const REVIEW_ABSENT_MESSAGE = 'You were marked as absent from this session';
// 409 sentences: the state of the session or group does not allow it.
export const REVIEW_NOT_COMPLETED_MESSAGE = 'Reviews open only after the session is completed';
export const REVIEW_ARCHIVED_MESSAGE = 'Reviews cannot be changed in an archived group';
export const REVIEW_DUPLICATE_MESSAGE = 'You already reviewed this session';
// 400: an edit with nothing in it.
export const REVIEW_EMPTY_EDIT_MESSAGE = 'Send a rating or a comment';
