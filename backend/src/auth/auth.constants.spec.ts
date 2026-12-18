// imports the two password rules and the length limits that these tests check.
import {
  PASSWORD_ALLOWED_CHARACTERS_REGEX,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_STRENGTH_REGEX,
} from './auth.constants';

// every english keyboard symbol, written out by hand. there are 32 of them.
// the test writes them out instead of reading them from the code, so a changed range in the code makes a test fail.
// the backslash and the single quote need a backslash in front inside a javascript text, so "\\" is one "\" and "\'" is one "'".
const KEYBOARD_SYMBOLS = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';

// a small helper: true when a password passes both rules (the "must contain" rule and the "allowed characters" rule).
function passesBothRules(password: string): boolean {
  // both checks must say yes.
  const hasEveryKind = PASSWORD_STRENGTH_REGEX.test(password);
  const usesOnlyAllowed = PASSWORD_ALLOWED_CHARACTERS_REGEX.test(password);
  return hasEveryKind && usesOnlyAllowed;
}

// these tests check the password rules without a database or a running app.
// describe, it, and expect are jest tools. they are available without an import.
describe('password rules', () => {
  // the length limits did not change.
  it('keeps the length limits at 8 and 72', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8);
    expect(PASSWORD_MAX_LENGTH).toBe(72);
  });

  describe('the "must contain" rule (PASSWORD_STRENGTH_REGEX)', () => {
    // passwords that meet every rule must pass. the seed student password is one of them,
    // so the seed and the demo keep working.
    const strongPasswords = [
      'Student@12345',
      'Correct-horse-9',
      'Shapla Flower 26!',
    ];
    it.each(strongPasswords)('passes a strong password: %s', (password) => {
      expect(passesBothRules(password)).toBe(true);
    });

    // each missing rule must fail on its own. every other rule is met in these examples.
    it('fails without an uppercase letter', () => {
      expect(PASSWORD_STRENGTH_REGEX.test('student@12345')).toBe(false);
    });

    it('fails without a lowercase letter', () => {
      expect(PASSWORD_STRENGTH_REGEX.test('STUDENT@12345')).toBe(false);
    });

    it('fails without a number', () => {
      expect(PASSWORD_STRENGTH_REGEX.test('Student@abcde')).toBe(false);
    });

    it('fails without a special character', () => {
      expect(PASSWORD_STRENGTH_REGEX.test('Student12345')).toBe(false);
    });

    // a space is allowed in a password, but it does not count as the special character.
    it('fails when a space is the only "special" character', () => {
      expect(PASSWORD_STRENGTH_REGEX.test('Student 12345')).toBe(false);
      // the same password is still made of allowed characters, so only the "must contain" rule fails.
      expect(PASSWORD_ALLOWED_CHARACTERS_REGEX.test('Student 12345')).toBe(
        true,
      );
    });

    // the hand-written list really has 32 symbols, so the next test checks all of them.
    it('has 32 keyboard symbols in the test list', () => {
      expect(KEYBOARD_SYMBOLS.length).toBe(32);
    });

    // every one of the 32 symbols counts as the special character, and every one is an allowed character.
    it.each(KEYBOARD_SYMBOLS.split(''))(
      'counts the symbol %s as special',
      (symbol) => {
        expect(passesBothRules(`Student12345${symbol}`)).toBe(true);
      },
    );

    // safety: the shared constant must give the same answer every time.
    // a "g" flag would make it remember its last position, and the second check could give a wrong answer.
    it('has no "g" flag and gives the same answer twice', () => {
      expect(PASSWORD_STRENGTH_REGEX.flags).not.toContain('g');
      expect(PASSWORD_STRENGTH_REGEX.test('Student@12345')).toBe(true);
      expect(PASSWORD_STRENGTH_REGEX.test('Student@12345')).toBe(true);
    });
  });

  describe('the "allowed characters" rule (PASSWORD_ALLOWED_CHARACTERS_REGEX)', () => {
    // english letters, numbers, a plain space, and keyboard symbols are allowed.
    it('allows english letters, numbers, spaces, and keyboard symbols', () => {
      expect(
        PASSWORD_ALLOWED_CHARACTERS_REGEX.test(`Abc 123 ${KEYBOARD_SYMBOLS}`),
      ).toBe(true);
    });

    // a bangla letter is not allowed, even when every "must contain" rule is met.
    it('refuses a bangla letter', () => {
      expect(PASSWORD_STRENGTH_REGEX.test('Shapla ফুল 2026!')).toBe(true);
      expect(PASSWORD_ALLOWED_CHARACTERS_REGEX.test('Shapla ফুল 2026!')).toBe(
        false,
      );
    });

    // a bangla digit is not allowed either.
    it('refuses a bangla digit', () => {
      expect(PASSWORD_ALLOWED_CHARACTERS_REGEX.test('Student@১২৩')).toBe(false);
    });

    // an emoji is not allowed.
    it('refuses an emoji', () => {
      expect(PASSWORD_ALLOWED_CHARACTERS_REGEX.test('Student@123😀')).toBe(
        false,
      );
    });

    // a tab and a line break are not allowed. only the plain space is.
    it('refuses a tab and a line break', () => {
      expect(PASSWORD_ALLOWED_CHARACTERS_REGEX.test('Student@\t123')).toBe(
        false,
      );
      expect(PASSWORD_ALLOWED_CHARACTERS_REGEX.test('Student@\n123')).toBe(
        false,
      );
    });

    // an empty text is refused. the length rule refuses it too, but this rule must not let it through by itself.
    it('refuses an empty text', () => {
      expect(PASSWORD_ALLOWED_CHARACTERS_REGEX.test('')).toBe(false);
    });

    // safety: no "g" flag here either.
    it('has no "g" flag', () => {
      expect(PASSWORD_ALLOWED_CHARACTERS_REGEX.flags).not.toContain('g');
    });
  });
});
