// the shared rules and messages for groups, in one place, so the create form and the edit form can never disagree.
// each message is a plain sentence with a capital letter, written once and imported where it is needed.

// the text limits. they match the column sizes in the schema (title 150, topic 255, location 255).
// the description column has no size in the database, so the code sets a sensible limit.
export const GROUP_TITLE_MAX_LENGTH = 150;
export const GROUP_TOPIC_MAX_LENGTH = 255;
export const GROUP_DESCRIPTION_MAX_LENGTH = 2000;
export const GROUP_LOCATION_MAX_LENGTH = 255;

// the allowed group size, counting the leader. 2 means the leader plus one study partner.
export const GROUP_SIZE_MIN = 2;
export const GROUP_SIZE_MAX = 30;

// 404: the group does not exist, or the person may not see it (removed, deleted, or archived for a non-member).
// safety: every hidden case gives this same reply, so nobody can tell a hidden group from a missing one.
export const GROUP_NOT_FOUND_MESSAGE = 'This group does not exist';

// 404: the level does not exist or is hidden. the subject has its own message in users.constants.ts.
export const LEVEL_NOT_FOUND_MESSAGE = 'This level does not exist';

// 403: a member who is not the leader tried to change the group.
export const LEADER_ONLY_MESSAGE = 'Only the group leader can do this';

// 400: an in-person group was sent without a place to meet.
export const LOCATION_REQUIRED_MESSAGE = 'An in-person group needs a location';

// 400: the exam date is before today.
export const EXAM_DATE_IN_PAST_MESSAGE = 'The exam date cannot be in the past';

// 409: the new size is smaller than the number of people already inside.
export const SIZE_BELOW_MEMBERS_MESSAGE = 'The group already has more members than this size';

// 400: the search asked for exam days where the first day comes after the last day, so nothing could ever match.
export const EXAM_RANGE_INVALID_MESSAGE = 'The first exam day cannot be after the last exam day';

// ---------- leaving, removing, and handing over leadership (week 5, part 2) ----------

// 404: the chosen person is not an active member of this group.
// it covers a person who never joined, who left, who was removed, and a suspended or deleted account.
// safety: all of these give the same reply, so a leader cannot use the route to find out who was suspended.
export const MEMBER_NOT_FOUND_MESSAGE = 'This person is not an active member of this group';

// 400: the leader tried to remove themselves. the leave route is the right way out.
export const CANNOT_REMOVE_SELF_MESSAGE = 'The leader cannot remove themselves. Use leave instead';

// 400: the leader tried to hand leadership to themselves.
export const ALREADY_LEADER_MESSAGE = 'You are already the leader of this group';

// 409: an archived group is kept only for history, so its members cannot be removed and its leader cannot change.
export const GROUP_ARCHIVED_MESSAGE = 'Members cannot be changed in an archived group';

// 409: the leader tried to edit the details of an archived group. history stays as it was.
export const GROUP_ARCHIVED_EDIT_MESSAGE = 'An archived group cannot be edited';

// 409: the database refused a second active leader (P2002 from the one-leader index).
// the shared filter would say "This value is already in use", so this clearer sentence is given instead.
export const LEADER_CONFLICT_MESSAGE = 'This group already has a leader. Please try again';

// the review note saved on pending join requests when the last person leaves and the group is archived.
// the student sees it as the reason, so nobody waits for a group that no one runs.
export const GROUP_ARCHIVED_REVIEW_NOTE = 'This group was archived';

// ---------- closing, archiving, and reopening a group ----------

// 409: only an open group can be closed.
export const GROUP_NOT_OPEN_FOR_CLOSING_MESSAGE = 'Only an open group can be closed';

// 409: the group is already archived, and that is final.
export const GROUP_ALREADY_ARCHIVED_MESSAGE = 'This group is already archived';

// 409: only a closed group can be reopened.
export const GROUP_NOT_CLOSED_MESSAGE = 'Only a closed group can be reopened';

// the reason saved on waiting join requests and unstarted sessions when the leader closes the group.
export const GROUP_CLOSED_REVIEW_NOTE = 'This group was closed';
