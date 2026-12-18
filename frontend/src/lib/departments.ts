// the list of departments for the department dropdown, kept in one place,
// so the sign up form and the later profile page always offer the same names.
// the backend stores the department as plain text (up to 100 characters) and has no list of its own,
// so this list exists only in the frontend. the full name is saved, so every page can show it as it is.
// safety: this list only helps the student pick a clean name. the server still accepts any text up to 100 characters,
// so a page must never treat a saved department as one of these names for sure.

// the common departments of universities in bangladesh, in alphabetical order.
export const DEPARTMENTS: string[] = [
  "Architecture",
  "Business Administration (BBA)",
  "Civil Engineering (CE)",
  "Computer Science and Engineering (CSE)",
  "Economics",
  "Electrical and Electronic Engineering (EEE)",
  "English",
  "Law",
  "Mathematics",
  "Mechanical Engineering (ME)",
  "Microbiology",
  "Pharmacy",
  "Physics",
  "Public Health",
  "Textile Engineering",
];

// the value of the "Other" choice. it is a word that can never be a real department name in the list above,
// so the form can tell "Other" apart from a chosen department.
export const OTHER_DEPARTMENT = "other";