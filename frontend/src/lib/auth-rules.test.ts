// tests of the password rules of the sign up form. they must agree with the server.

// borrows the functions and limits under test.
import { checkPassword, getPasswordStrength, isPasswordAccepted, PASSWORD_MAX_LENGTH } from "@/lib/auth-rules";

// makes a password of one length that meets every rule.
const ofLength = (length: number) => `Aa1!${"x".repeat(length - 4)}`;

describe("isPasswordAccepted", () => {
  it("accepts the shortest and the longest password", () => {
    expect(isPasswordAccepted(ofLength(8))).toBe(true);
    expect(isPasswordAccepted(ofLength(PASSWORD_MAX_LENGTH))).toBe(true);
  });

  it.each([
    ["too short", ofLength(7)],
    ["too long", ofLength(PASSWORD_MAX_LENGTH + 1)],
    ["no uppercase letter", "abcdef1!"],
    ["no lowercase letter", "ABCDEF1!"],
    ["no number", "Abcdefg!"],
    ["no symbol", "Abcdefg1"],
    // a space is allowed, but it does not count as the symbol.
    ["only a space as the symbol", "Abcdef1 "],
    ["a bangla letter", "Abcdef1!ক"],
    ["an emoji", "Abcdef1!😀"],
  ])("refuses: %s", (_name, password) => {
    expect(isPasswordAccepted(password)).toBe(false);
  });
});

describe("checkPassword", () => {
  it("marks each rule on its own", () => {
    expect(checkPassword("abc")).toEqual({
      length: false,
      uppercase: false,
      lowercase: true,
      number: false,
      symbol: false,
      allowedCharacters: true,
    });
  });

  // the red line must stay hidden before typing starts.
  it("shows no bad character for an empty password", () => {
    expect(checkPassword("").allowedCharacters).toBe(true);
  });
});

describe("getPasswordStrength", () => {
  it.each([
    ["", "none"],
    ["abc", "weak"],
    [ofLength(8), "fair"],
    [ofLength(11), "fair"],
    [ofLength(12), "good"],
    [ofLength(15), "good"],
    [ofLength(16), "strong"],
    // long, but the server would refuse it.
    ["a".repeat(30), "weak"],
  ])("grades %j as %s", (password, grade) => {
    expect(getPasswordStrength(password)).toBe(grade);
  });
});
