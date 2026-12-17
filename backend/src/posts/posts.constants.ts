// the shared rules and messages for group posts, in one place, so the create form and the edit form can never disagree.
// each message is a plain sentence with a capital letter, written once and imported where it is needed.

// ---------- text limits ----------

// the title column holds at most 150 characters (schema, group_posts.title).
export const POST_TITLE_MAX_LENGTH = 150;

// the body column has no size in the database, so the code sets a sensible limit (decision 3).
// a post is a short notice inside a group, not an article. long material belongs in the files section.
export const POST_BODY_MIN_LENGTH = 1;
export const POST_BODY_MAX_LENGTH = 2000;

// ---------- pins ----------

// the most posts one group can have pinned at the same time (decision 6).
// a few pins keep the important notices on top. too many pins would push every new post down.
export const MAX_PINNED_POSTS = 3;

// ---------- notifications ----------

// how many characters of the body go into the bell message when a leader post has no title.
export const NOTIFICATION_PREVIEW_LENGTH = 60;

// ---------- messages ----------

// 404: the post does not exist, was deleted, belongs to a hidden account, or the person is not an active member.
// safety: every hidden case gives this same reply, so a stranger cannot tell that a post (or a private group) exists.
export const POST_NOT_FOUND_MESSAGE = 'This post does not exist';

// 403: a member tried to post while the group's "members can post" setting is off.
export const MEMBERS_CANNOT_POST_MESSAGE = 'Only the group leader can post in this group';

// 403: someone who is not the author tried to edit a post. the leader may delete it, but never change the words.
export const POST_AUTHOR_ONLY_MESSAGE = 'Only the author can edit this post';

// 403: someone who is neither the author nor the leader tried to delete a post.
export const POST_DELETE_NOT_ALLOWED_MESSAGE = 'Only the author or the group leader can delete this post';

// 409: the group already has the most pinned posts allowed.
export const PIN_LIMIT_MESSAGE = 'A group can have at most 3 pinned posts. Unpin one first';

// 409: an archived group is kept only for history, so its posts never change.
export const POST_GROUP_ARCHIVED_MESSAGE = 'Posts cannot be changed in an archived group';
