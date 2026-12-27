// the rate limit for admin read routes: at most 60 requests per minute from one address.
// "ttl" is the length of the time window in milliseconds. "limit" is how many requests fit inside it.
export const ADMIN_READ_THROTTLE = { default: { limit: 60, ttl: 60_000 } };

// the longest search text for the users table. it matches the longest email the database can store.
export const ADMIN_USER_SEARCH_MAX_LENGTH = 255;

// the rate limit for admin change routes: at most 20 requests per minute from one address.
export const ADMIN_WRITE_THROTTLE = { default: { limit: 20, ttl: 60_000 } };

// the text limits. they match the column sizes of the subjects and levels tables.
export const SUBJECT_NAME_MAX_LENGTH = 150;
export const SUBJECT_CATEGORY_MAX_LENGTH = 100;
export const SUBJECT_COURSE_CODE_MAX_LENGTH = 20;
export const LEVEL_NAME_MAX_LENGTH = 50;
export const LEVEL_DESCRIPTION_MAX_LENGTH = 255;

// the biggest sort order. it is the largest number a "smallint" column can hold.
export const LEVEL_SORT_ORDER_MAX = 32767;

// 409: the name is taken. capital letters are ignored, so "Physics" and "physics" are the same name.
export const SUBJECT_NAME_TAKEN_MESSAGE = 'A subject with this name already exists';
export const LEVEL_NAME_TAKEN_MESSAGE = 'A level with this name already exists';
