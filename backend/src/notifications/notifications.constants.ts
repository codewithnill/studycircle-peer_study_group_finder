// the shared words and messages for the bell list, in one place.
// each message is a plain sentence with a capital letter, written once and imported where it is needed.

// the two words the "unread" query key accepts. a value in the address is always text, so these are text too.
// "true" shows only unread notifications. "false", an empty value, or no value shows everything.
export const UNREAD_FILTER_VALUES = ['true', 'false'];

// 404: the notification does not exist, or it belongs to someone else.
// safety: both cases give this same reply, so nobody can find out which notification ids exist.
export const NOTIFICATION_NOT_FOUND_MESSAGE = 'This notification does not exist';
