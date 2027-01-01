// the list of departments for the department dropdown, kept in one place,
// so the sign up form and the later profile page always offer the same names.
// the backend stores the department as plain text (up to 100 characters) and has no list of its own,
// so this list exists only in the frontend. the full name is saved, so every page can show it as it is.
// safety: this list only helps the student pick a clean name. the server still accepts any text up to 100 characters,
// so a page must never treat a saved department as one of these names for sure.

// the university departments, in alphabetical order. each full name ends with its short form in brackets.
// the same names are used by the seed script (backend/prisma/seed/data-subjects.ts), so seeded profiles match this list.
export const DEPARTMENTS: string[] = [
  "Accounting (ACC)",
  "Aeronautical Engineering (AE)",
  "Agriculture (AGR)",
  "Anthropology (ANTH)",
  "Architecture (ARCH)",
  "Bachelor of Business Administration (BBA)",
  "Biomedical Engineering (BME)",
  "Chemical Engineering (CHE)",
  "Chemistry (CHEM)",
  "Civil Engineering (CE)",
  "Computer Science and Engineering (CSE)",
  "Data Science (DS)",
  "Economics (ECO)",
  "Electrical and Electronic Engineering (EEE)",
  "English (ENG)",
  "Finance (FIN)",
  "History (HIS)",
  "Industrial and Production Engineering (IPE)",
  "Information Technology (IT)",
  "International Relations (IR)",
  "Journalism and Media Studies (JMS)",
  "Law (LAW)",
  "Management (MGT)",
  "Marine Engineering (MRE)",
  "Marketing (MKT)",
  "Mathematics (MATH)",
  "Mechanical Engineering (ME)",
  "Microbiology (MCB)",
  "Pharmacy (PHARM)",
  "Philosophy (PHIL)",
  "Physics (PHY)",
  "Political Science (POL)",
  "Psychology (PSY)",
  "Public Health (PH)",
  "Sociology (SOC)",
  "Software Engineering (SWE)",
  "Statistics (STAT)",
  "Textile Engineering (TE)",
  "Tourism and Hospitality Management (THM)",
  "Urban and Regional Planning (URP)",
];

// the value of the "Other" choice. it is a word that can never be a real department name in the list above,
// so the form can tell "Other" apart from a chosen department.
export const OTHER_DEPARTMENT = "other";