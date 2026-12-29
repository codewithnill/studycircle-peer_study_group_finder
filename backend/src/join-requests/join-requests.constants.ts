// the shared rules and messages for join requests, in one place, so the dto, the service, and the tests never disagree.
// each message is a plain sentence with a capital letter, written once and imported where it is needed.

// the text limits. both columns (join_requests.message and join_requests.review_note) are varchar(500) in the schema.
// the most questions a group can ask.
export const JOIN_QUESTIONS_MAX = 5;
// the shortest and longest question. the longest matches the database column.
export const JOIN_QUESTION_MIN_LENGTH = 5;
export const JOIN_QUESTION_MAX_LENGTH = 200;
// the longest answer. it matches the database column. an answer cannot be empty.
export const JOIN_ANSWER_MAX_LENGTH = 500;

// sent when an answer is for a question the group no longer asks (409).
export const QUESTIONS_CHANGED_MESSAGE = 'The questions have changed. Please reload';
// sent when at least one question has no answer (400).
export const ANSWER_ALL_QUESTIONS_MESSAGE = 'Please answer every question. Reload the page if the questions changed';
// sent when an edit names an answer that is not part of the request (400).
export const ANSWER_NOT_IN_REQUEST_MESSAGE = 'This answer is not part of this request';
// the reject reason must be real words. 3 characters blocks an empty answer like "." or "no".
export const REJECT_REASON_MIN_LENGTH = 3;
export const REJECT_REASON_MAX_LENGTH = 500;

// 404: the request does not exist, or the person may not see it (for example a student cancelling someone else's request).
// safety: every hidden case gives this same reply, so nobody can find other people's requests by guessing ids.
export const JOIN_REQUEST_NOT_FOUND_MESSAGE = 'This join request does not exist';

// 409: the student is already an active member of the group (the leader counts as a member too).
export const ALREADY_MEMBER_MESSAGE = 'You are already a member of this group';

// 409: the group has no seats left. used when sending a request and again inside the approve transaction.
export const GROUP_FULL_MESSAGE = 'This group is full';

// 409: the group is closed or archived, so the leader cannot approve anyone into it.
// it has its own words, because "full" would send the leader looking for a seat problem that does not exist.
export const GROUP_NOT_OPEN_MESSAGE = 'This group is not open';

// 409: the database refused a second pending request from the same student for the same group (the partial unique index).
// the wording matches the example in the api shape rules, section 3.
export const DUPLICATE_PENDING_MESSAGE = 'You already have a pending request for this group';

// 409: the request is no longer pending, so it cannot be approved, rejected, or cancelled again.
// only "pending" can change. the other three statuses are final (fixed values file, A7, rule 1).
export const REQUEST_ALREADY_ANSWERED_MESSAGE = 'This request has already been answered';