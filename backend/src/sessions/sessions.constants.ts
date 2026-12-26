// the shared rules and messages for study sessions, in one place, so the create form and the edit form can never disagree.
// each message is a plain sentence with a capital letter, written once and imported where it is needed.

// import: the biggest group size. the leader can never mark more people than a group can hold.
import { GROUP_SIZE_MAX } from '../groups/groups.constants';

// ---------- text limits ----------

// the text limits. they match the column sizes in the schema (title 150, topic 255, location 255, meeting link 500,
// cancel reason 255). the description column has no size in the database, so the code sets a sensible limit,
// the same 2000 characters as a group description.
export const SESSION_TITLE_MIN_LENGTH = 3;
export const SESSION_TITLE_MAX_LENGTH = 150;
export const SESSION_TOPIC_MAX_LENGTH = 255;
export const SESSION_DESCRIPTION_MAX_LENGTH = 2000;
export const SESSION_LOCATION_MAX_LENGTH = 255;
export const SESSION_MEETING_LINK_MAX_LENGTH = 500;
export const SESSION_CANCEL_REASON_MAX_LENGTH = 255;

// ---------- time limits ----------

// the shortest and longest allowed session, in minutes (15 minutes to 8 hours).
// the length is required, because the dashboard needs it to know when a session has ended.
export const SESSION_DURATION_MIN_MINUTES = 15;
export const SESSION_DURATION_MAX_MINUTES = 480;

// how far ahead a session can start, in days. it catches typing mistakes like the year 2062.
export const SESSION_MAX_DAYS_AHEAD = 365;

// the most people in one "mark attendance" list. it can never be more than the biggest group.
export const ATTENDANCE_RECORDS_MAX = GROUP_SIZE_MAX;

// the shape a start time must have: a date, a time, and a time zone at the end.
// examples that pass: 2026-12-20T18:00:00+06:00, 2026-12-20T12:00:00.000Z, 2026-12-20T18:00+06:00.
// an example that fails: 2026-12-20T18:00:00 (no zone), because the server could not know which clock it means.
// safety: the server clock runs in utc, and bangladesh is utc+6. a time with no zone would be read
// in the server's zone and silently move the session by six hours.
export const DATE_TIME_WITH_ZONE_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

// the field messages for the two format checks. field messages start with the snake_case field name (api shape, section 3).
export const DATE_TIME_WITH_ZONE_MESSAGE =
  'scheduled_at must be a date and time with a time zone, like 2026-12-20T18:00:00+06:00';
export const MEETING_LINK_FORMAT_MESSAGE = 'meeting_link must be a full https:// address';

// ---------- the "when" filter of the group's session list ----------

// the two words the "when" query key accepts. "as const" keeps the exact words and makes the object read-only.
export const SESSION_LIST_WHEN = {
  // sessions that have not ended yet, the soonest first. cancelled ones still show, marked as cancelled.
  UPCOMING: 'upcoming',
  // sessions that have ended, the newest first.
  PAST: 'past',
} as const;

// a type that means "one of the two words above".
export type SessionListWhen = (typeof SESSION_LIST_WHEN)[keyof typeof SESSION_LIST_WHEN];

// the same two words as a list, for the @IsIn() check in the query dto.
export const SESSION_LIST_WHEN_VALUES: SessionListWhen[] = Object.values(SESSION_LIST_WHEN);

// ---------- messages ----------

// 404: the session does not exist, or the person is not an active member of its group.
// safety: both cases give this same reply, so a stranger cannot tell that a session (or a private group) exists.
export const SESSION_NOT_FOUND_MESSAGE = 'This session does not exist';

// 400: the start time is now or earlier.
export const SESSION_START_IN_PAST_MESSAGE = 'The session must start in the future';

// 400: the start time is more than one year ahead.
export const SESSION_START_TOO_FAR_MESSAGE = 'The session must start within one year';

// 400: the place and link rules (decision 5).
export const SESSION_LOCATION_REQUIRED_MESSAGE = 'An in-person session needs a location';
export const SESSION_LOCATION_NOT_ALLOWED_MESSAGE = 'An online session cannot have a location';
export const SESSION_LINK_REQUIRED_MESSAGE = 'An online session needs a meeting link';
export const SESSION_LINK_NOT_ALLOWED_MESSAGE = 'An in-person session cannot have a meeting link';

// 409: the session is completed or cancelled. both are final (fixed values file, A8).
export const SESSION_NOT_SCHEDULED_MESSAGE = 'This session is no longer scheduled';

// 409: "Mark as completed" was pressed before the start time.
export const SESSION_NOT_STARTED_MESSAGE = 'A session can be marked as completed only after it starts';

// 409: the leader tried to edit a session after its end time. the meeting is over, so its details stay as they were.
export const SESSION_ENDED_EDIT_MESSAGE = 'A session that has ended cannot be edited';

// 409: a closed group has finished its goal, so nothing new is planned in it.
export const SESSION_GROUP_CLOSED_MESSAGE = 'New sessions cannot be planned in a closed group';

// 409: "I will attend" was pressed, or taken back, after the start time.
export const SESSION_ATTEND_CLOSED_MESSAGE = 'Replies close when the session starts';

// 409: the leader tried to mark who came before pressing "Mark as completed".
export const SESSION_NOT_COMPLETED_MESSAGE = 'Attendance can be marked only after the session is completed';

// 409: an archived group is kept only for history, so its sessions never change.
export const SESSION_GROUP_ARCHIVED_MESSAGE = 'Sessions cannot be changed in an archived group';

// 400: the same person appears twice in the attendance list.
export const ATTENDANCE_DUPLICATE_MESSAGE = 'Each person can appear only once in the list';

// 400: the attendance list names someone who is not an active member and never pressed "I will attend".
export const ATTENDANCE_PERSON_NOT_ALLOWED_MESSAGE = 'Attendance can be marked only for members of this group';
