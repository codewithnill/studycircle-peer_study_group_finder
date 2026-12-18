// the field limits and the password rules of the login and sign up forms, kept in one place.
// every number and pattern here is a copy of a backend rule, so the page and the server never disagree:
// the limits come from backend/src/users/users.constants.ts and backend/src/auth/auth.constants.ts,
// and the two password patterns come from backend/src/auth/auth.constants.ts (part 20 of the backend setup file).
// safety: these browser checks only help the student. the server checks every rule again,
// so a request that skips this page (for example from postman) is still refused.

// the longest name the backend accepts (USER_NAME_MAX_LENGTH).
export const NAME_MAX_LENGTH = 100;

// the longest email the backend accepts. it matches the 255 character database column.
export const EMAIL_MAX_LENGTH = 255;

// the longest department the backend accepts (USER_DEPARTMENT_MAX_LENGTH).
export const DEPARTMENT_MAX_LENGTH = 100;

// the shortest and longest password the backend accepts.
// the maximum is 72 because bcrypt (the password hashing tool on the server) reads only 72 bytes.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

// the year of study range the backend accepts (ACADEMIC_YEAR_MIN and ACADEMIC_YEAR_MAX).
export const ACADEMIC_YEAR_MIN = 1;
export const ACADEMIC_YEAR_MAX = 6;

// the list 1, 2, 3, 4, 5, 6 for the year dropdown, built from the two numbers above.
// Array.from with a length makes a list of that size, and the small function fills each place.
export const ACADEMIC_YEARS: number[] = Array.from(
  { length: ACADEMIC_YEAR_MAX - ACADEMIC_YEAR_MIN + 1 },
  (_, index) => ACADEMIC_YEAR_MIN + index,
);

// the length from which a password that meets every rule counts as "good" and as "strong".
// these two numbers exist only in the frontend. the server does not grade strength.
const GOOD_LENGTH = 12;
const STRONG_LENGTH = 16;

// an exact copy of the server's strength pattern (PASSWORD_STRENGTH_REGEX).
// each (?=...) is a "lookahead": it checks that something appears somewhere, without moving forward,
// so the four checks (uppercase, lowercase, number, symbol) all look at the whole password.
// the four ranges in the last check are the character codes of the 32 english keyboard symbols.
// a space (code \x20) is in none of them, so a space never counts as the symbol.
// there is no "g" flag on purpose: a pattern with "g" remembers where it stopped, and could give a wrong answer next time.
export const PASSWORD_STRENGTH_REGEX =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E])/;

// an exact copy of the server's allowed characters pattern (PASSWORD_ALLOWED_CHARACTERS_REGEX).
// the range \x20 to \x7E is every printable english keyboard character, from the space to "~".
// bangla letters, bangla digits, emoji, tabs, and line breaks are outside it, so they are refused.
export const PASSWORD_ALLOWED_CHARACTERS_REGEX = /^[\x20-\x7E]+$/;

// the server's message for a character that is not allowed, with a capital first letter for the screen.
export const PASSWORD_ALLOWED_CHARACTERS_MESSAGE =
  "Password can only use English letters, numbers, spaces, and keyboard symbols";

// one small pattern per rule, so the rules card can tick each rule on its own.
const UPPERCASE_REGEX = /[A-Z]/;
const LOWERCASE_REGEX = /[a-z]/;
const NUMBER_REGEX = /[0-9]/;
const SYMBOL_REGEX = /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/;

// the result of checking one password: true means "this rule is met".
export type PasswordChecks = {
  length: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
  symbol: boolean;
  allowedCharacters: boolean;
};

/**
 * checks a password against each rule on its own, for the rules card.
 * an empty password counts as "no bad character", so the red error line stays hidden before typing starts.
 */
export function checkPassword(password: string): PasswordChecks {
  return {
    // .length counts characters, the same way the server's length check does.
    length: password.length >= PASSWORD_MIN_LENGTH,
    uppercase: UPPERCASE_REGEX.test(password),
    lowercase: LOWERCASE_REGEX.test(password),
    number: NUMBER_REGEX.test(password),
    symbol: SYMBOL_REGEX.test(password),
    allowedCharacters: password === "" || PASSWORD_ALLOWED_CHARACTERS_REGEX.test(password),
  };
}

/**
 * gives true only when the server would accept this password on sign up.
 * it uses the same two patterns and the same length limits as the server.
 */
export function isPasswordAccepted(password: string): boolean {
  return (
    password.length >= PASSWORD_MIN_LENGTH &&
    password.length <= PASSWORD_MAX_LENGTH &&
    PASSWORD_STRENGTH_REGEX.test(password) &&
    PASSWORD_ALLOWED_CHARACTERS_REGEX.test(password)
  );
}

// the five words of the strength meter. "none" means nothing is typed yet.
export type PasswordStrength = "none" | "weak" | "fair" | "good" | "strong";

/**
 * grades a password for the strength meter.
 * a password the server would refuse is always "weak", so the meter never praises a password that fails.
 */
export function getPasswordStrength(password: string): PasswordStrength {
  // nothing typed yet.
  if (password === "") return "none";
  // a rule is missing or a character is not allowed.
  if (!isPasswordAccepted(password)) return "weak";
  // every rule is met. a longer password is harder to guess, so length decides the rest.
  if (password.length >= STRONG_LENGTH) return "strong";
  if (password.length >= GOOD_LENGTH) return "good";
  return "fair";
}