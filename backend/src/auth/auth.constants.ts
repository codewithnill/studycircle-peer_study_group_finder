// the name of the cookie that holds the short-lived login token (the access token).
export const ACCESS_TOKEN_COOKIE = 'access_token';

// the name of the cookie that holds the long-lived refresh token.
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

// how long the access token lives, in seconds (15 minutes).
// it is short on purpose: a stolen access token stops working soon.
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

// how long the refresh token lives, in days.
export const REFRESH_TOKEN_TTL_DAYS = 7;

// the same lifetime in milliseconds, because javascript dates and cookie settings count in milliseconds.
export const REFRESH_TOKEN_TTL_MS =
  REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

// the refresh cookie is sent only to this address and below it, not to every route.
// this matches the global prefix "api/v1" from main.ts plus the "auth" controller.
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

// the one signing method that is allowed for the access token.
// naming it on every check stops a forged token that claims a different method (or "none").
export const JWT_ALGORITHM = 'HS256' as const;

// the shortest secret that the app accepts for signing tokens.
export const MIN_JWT_SECRET_LENGTH = 32;

// password length rules. the minimum protects weak passwords.
// the maximum is 72 because bcrypt reads only the first 72 bytes of a password.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

// the "must contain" rule for a new password. it is used by the register form now,
// and a later "change password" route must reuse this same constant, so the rule lives in one place.
// how it works: each "(?=...)" is a lookahead. a lookahead checks "this appears somewhere"
// without moving forward, so all four checks look at the whole password from the start.
//   (?=.*[A-Z])  at least one uppercase english letter.
//   (?=.*[a-z])  at least one lowercase english letter.
//   (?=.*[0-9])  at least one number.
//   (?=.*[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E])  at least one english keyboard symbol.
// the symbol ranges are character codes (hex numbers), written this way so no symbol needs a backslash:
//   \x21-\x2F  is  ! " # $ % & ' ( ) * + , - . /
//   \x3A-\x40  is  : ; < = > ? @
//   \x5B-\x60  is  [ \ ] ^ _ `
//   \x7B-\x7E  is  { | } ~
// a space (\x20) is not inside any range, so a space never counts as the symbol.
// safety: there is no "g" flag on purpose. a regular expression with "g" remembers where it stopped
// last time, so a shared constant with "g" could give a wrong answer on the next password.
export const PASSWORD_STRENGTH_REGEX =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E])/;

// the message for a password that misses one of the four "must contain" rules.
// it starts with the field name, like every field message (api shape v6, section 3, rule 4).
export const PASSWORD_STRENGTH_MESSAGE =
  'password must contain an uppercase letter, a lowercase letter, a number, and a special character';

// the "allowed characters" rule for a new password.
// \x20-\x7E covers every printable english keyboard character: the space, the numbers,
// the english letters, and the 32 symbols. "^" and "$" with "+" mean every character must be inside this range.
// so a bangla letter, an emoji, a tab, or a line break makes the check fail.
// safety: no "g" flag here either, for the same reason as above.
export const PASSWORD_ALLOWED_CHARACTERS_REGEX = /^[\x20-\x7E]+$/;

// the message for a password with a character that is not allowed.
export const PASSWORD_ALLOWED_CHARACTERS_MESSAGE =
  'password can only use English letters, numbers, spaces, and keyboard symbols';

// ---------- password reset, password change, and email change ----------

// how long a link from an email works (30 minutes). a short time limits the harm of a leaked email.
export const EMAIL_LINK_TTL_MS = 30 * 60 * 1000;

// the time window of the limits below, in milliseconds.
const TEN_MINUTES_MS = 10 * 60 * 1000;

// asking for an email: 3 calls in 10 minutes, so nobody can flood an inbox.
export const ASK_FOR_MAIL_THROTTLE = { default: { limit: 3, ttl: TEN_MINUTES_MS } };

// using a link or a current password: 5 calls in 10 minutes. this slows down guessing.
export const USE_SECRET_THROTTLE = { default: { limit: 5, ttl: TEN_MINUTES_MS } };

// only asking whether a link still works: 20 calls in 10 minutes. a page asks once each time it opens.
export const CHECK_LINK_THROTTLE = { default: { limit: 20, ttl: TEN_MINUTES_MS } };

// 400: the link is unknown, used, expired, or replaced. one sentence for every case.
export const LINK_NOT_VALID_MESSAGE = 'This link is not valid or has expired. Please ask for a new one';

// 400: not 401, because a 401 would tell the frontend that the login itself has ended.
export const WRONG_CURRENT_PASSWORD_MESSAGE = 'The current password is not correct';

export const SAME_PASSWORD_MESSAGE = 'The new password must be different from the current one';

export const SAME_EMAIL_MESSAGE = 'The new email must be different from the current one';

// the same rules as register. only the field name at the start of each message differs.
export const NEW_PASSWORD_STRENGTH_MESSAGE = `new_${PASSWORD_STRENGTH_MESSAGE}`;
export const NEW_PASSWORD_ALLOWED_CHARACTERS_MESSAGE = `new_${PASSWORD_ALLOWED_CHARACTERS_MESSAGE}`;

// ---------- remember me ----------

// how long a login without "remember me" can stay unused on the server (1 day).
// the cookies already end when the browser closes. this covers a browser that is left open or restores its tabs.
export const SHORT_REFRESH_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
