// the shapes of the profile replies of the API.
// this file holds only types. types are checked while coding and add no code to the browser.

// one subject of interest: its id number and its name.
export type ProfileSubject = {
  id: number;
  name: string;
};

// the profile that any logged-in person may see.
// safety: there is no email and no role here, because the server never sends them for another person.
export type PublicProfile = {
  id: number;
  name: string;
  department: string | null;
  academic_year: number | null;
  bio: string | null;
  // the address of the photo on the API, or null when there is no photo.
  avatar_url: string | null;
  cover_url: string | null;
  subjects: ProfileSubject[];
};

// the person's own profile: the public fields plus the private ones.
export type OwnProfile = PublicProfile & {
  email: string;
  role: "student" | "admin";
  // the moment the account was made, as utc text.
  created_at: string;
};
