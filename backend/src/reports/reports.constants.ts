// this file holds the fixed words and limits of the report routes.
// one shared place, so the service, the dto, and the tests can never disagree.

// the longest "details" text a reporter may write.
export const REPORT_DETAILS_MAX_LENGTH = 1000;

// the rate limit: at most 10 reports in 10 minutes from one address.
// "ttl" is the length of the time window in milliseconds. "limit" is how many requests fit inside it.
// safety: this stops one person from flooding the admin queue.
export const REPORT_THROTTLE = { default: { limit: 10, ttl: 600_000 } };

// an id written as digits, with no sign and no leading zero.
export const REPORT_TARGET_ID_PATTERN = /^[1-9][0-9]{0,18}$/;

// the plain sentences for bad input.
export const REPORT_TARGET_ID_MESSAGE = 'target_id must be an id written as digits';
export const REPORT_DETAILS_MESSAGE =
  'details must be text of at most 1000 characters, and is required when the reason is other';

// 404: the thing does not exist, or the person may not see it. one sentence for every case,
// safety: so nobody can use this route to find out that a hidden thing exists.
export const REPORT_TARGET_NOT_FOUND_MESSAGE = 'What you are reporting does not exist';
// 400: reporting yourself, or something made by yourself, makes no sense.
export const REPORT_OWN_MESSAGE = 'You cannot report yourself or your own content';
// 409: the same person already has a waiting report about the same thing.
export const REPORT_DUPLICATE_MESSAGE = 'You already reported this, and an admin has not answered yet';
