// this file holds the fixed words and sentences of the admin moderation routes.

// what an admin may do while resolving a report. "none" means no further action is needed.
export const RESOLVE_ACTIONS = ['none', 'remove_content', 'suspend_user', 'remove_group'] as const;
// a type that means "any one of the four words above".
export type ResolveAction = (typeof RESOLVE_ACTIONS)[number];

// the longest reason or note. it matches the reports.resolution_note column.
export const MODERATION_NOTE_MAX_LENGTH = 500;

// 404 sentences.
export const REPORT_NOT_FOUND_MESSAGE = 'This report does not exist';

// 403: an admin account can never be suspended or deleted through the app.
export const ADMIN_ACCOUNT_PROTECTED_MESSAGE = 'An admin account cannot be suspended or deleted';

// 409 sentences: the thing is already in the wanted state.
export const ALREADY_SUSPENDED_MESSAGE = 'This account is already suspended';
export const NOT_SUSPENDED_MESSAGE = 'This account is not suspended';
export const ALREADY_REMOVED_MESSAGE = 'This group is already removed';
export const NOT_REMOVED_MESSAGE = 'This group is not removed';
export const ALREADY_FLAGGED_MESSAGE = 'This group is already flagged';
export const NOT_FLAGGED_MESSAGE = 'This group is not flagged';
export const REPORT_CLOSED_MESSAGE = 'This report is already closed';

// 409: letting a person back would push a group over its size. the group names tell the admin where to look.
export function restoreBlockedMessage(titles: string[]): string {
  // each name is put in quotes, and the names are split by commas.
  const names = titles.map((title) => `"${title}"`).join(', ');
  return `This account cannot be restored yet, because these groups are full: ${names}. Each one needs a free place first`;
}

// 400: the chosen action does not fit the kind of thing that was reported.
export const ACTION_NOT_ALLOWED_MESSAGE = 'This action cannot be used on this kind of report';

// saved on waiting join requests and unstarted sessions of a removed group.
export const GROUP_REMOVED_REASON = 'This group was removed by an admin';

// the second sentence of the notice that a reporter gets.
// safety: neither sentence says what the admin did. the admin note is never part of a notice.
export const REPORT_RESOLVED_SENTENCE = 'Our team reviewed it and handled it.';
export const REPORT_DISMISSED_SENTENCE = 'Our team reviewed it and found that no rule was broken.';

// the two orders of the reports queue. "as const" keeps the exact words as a type.
export const REPORT_SORTS = ['oldest', 'newest'] as const;
// one of the two words above.
export type ReportSort = (typeof REPORT_SORTS)[number];
