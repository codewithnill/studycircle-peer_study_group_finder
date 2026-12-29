// the length limits of a contact message. the frontend keeps the same numbers in lib/contact.ts.
export const CONTACT_NAME_MIN_LENGTH = 2;
export const CONTACT_NAME_MAX_LENGTH = 100;
export const CONTACT_SUBJECT_MIN_LENGTH = 3;
export const CONTACT_SUBJECT_MAX_LENGTH = 150;
export const CONTACT_MESSAGE_MIN_LENGTH = 10;
export const CONTACT_MESSAGE_MAX_LENGTH = 1000;

// the field messages. each one starts with the field name, as the api shape rules say.
export const CONTACT_NAME_MESSAGE = `name must be ${CONTACT_NAME_MIN_LENGTH} to ${CONTACT_NAME_MAX_LENGTH} characters`;
export const CONTACT_EMAIL_MESSAGE = 'email must be a valid email';
export const CONTACT_SUBJECT_MESSAGE = `subject must be ${CONTACT_SUBJECT_MIN_LENGTH} to ${CONTACT_SUBJECT_MAX_LENGTH} characters`;
export const CONTACT_MESSAGE_MESSAGE = `message must be ${CONTACT_MESSAGE_MIN_LENGTH} to ${CONTACT_MESSAGE_MAX_LENGTH} characters`;

// at most 3 sends in 10 minutes from one address, counted separately for each of the two routes.
// "ttl" is the time window in milliseconds.
// safety: without this limit, a script could flood the team inbox and use up gmail's daily sending limit.
export const CONTACT_THROTTLE = { default: { limit: 3, ttl: 600_000 } };
