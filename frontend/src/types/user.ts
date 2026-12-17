// the role words that the backend uses for an account, from studycircle_fixed_values.md (part A1).
// group leader is not a role here: it lives inside each group.
export type UserRole = "student" | "admin";

/**
 * the logged-in person, exactly as GET /auth/me sends it inside "data".
 * the field names keep the backend's snake_case (academic_year), so the data is used as it comes, with no renaming.
 * safety: this is the only user data the frontend keeps. it lives in react memory only,
 * never in localStorage, and it never holds a token or a password.
 */
export type CurrentUser = {
  // the account id, a whole number.
  id: number;
  // the name shown in the header and on the profile.
  name: string;
  // the department, or null when the person has not filled it in.
  department: string | null;
  // the year of study, 1 to 6, or null when not filled in.
  academic_year: number | null;
  // the short text about the person, or null.
  bio: string | null;
  // "student" or "admin".
  role: UserRole;
  // the person's own email. only /auth/me sends it, and only to the person themselves.
  email: string;
};