// the rate limit for admin read routes: at most 60 requests per minute from one address.
// "ttl" is the length of the time window in milliseconds. "limit" is how many requests fit inside it.
export const ADMIN_READ_THROTTLE = { default: { limit: 60, ttl: 60_000 } };

// the longest search text for the users table. it matches the longest email the database can store.
export const ADMIN_USER_SEARCH_MAX_LENGTH = 255;
