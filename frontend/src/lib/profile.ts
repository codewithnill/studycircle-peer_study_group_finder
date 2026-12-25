// borrows the shared API client. every request goes through it, so the login cookies are sent.
import { api } from "@/lib/api";
// borrows the two helpers that read the message and the status number of a failed request.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the shapes of the profile replies.
import type { OwnProfile, ProfileSubject, PublicProfile } from "@/types/profile";

// the limits below are copies of the backend limits. the server checks them again.
export const NAME_MAX_LENGTH = 100;
export const DEPARTMENT_TEXT_MAX_LENGTH = 100;
export const BIO_MAX_LENGTH = 500;
export const MAX_SUBJECTS = 10;
export const YEARS = [1, 2, 3, 4, 5, 6];

// 5 MB written in bytes.
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
// the only two file types the server takes.
const PHOTO_TYPES = ["image/png", "image/jpeg"];

// the two kinds of photo. the word is also the last part of the API address.
export type PhotoKind = "avatar" | "cover";

// the name of the browser event that says "the own profile photo changed".
// the header listens for it, so the small circle updates without a page reload.
export const PHOTO_CHANGED_EVENT = "studycircle:photo-changed";

// the changes a person can send. every field is optional, and null clears a value.
export type ProfileChanges = {
  name?: string;
  department?: string | null;
  academic_year?: number | null;
  bio?: string | null;
};

// asks for the person's own profile.
export async function getOwnProfile(): Promise<OwnProfile> {
  // the server wraps every reply in "data".
  const response = await api.get<{ data: OwnProfile }>("/users/me/profile");
  return response.data.data;
}

// asks for the public profile of one person.
export async function getPublicProfile(userId: string): Promise<PublicProfile> {
  const response = await api.get<{ data: PublicProfile }>(`/users/${userId}/profile`);
  return response.data.data;
}

// saves the changed fields and gives back the new profile.
export async function updateProfile(changes: ProfileChanges): Promise<OwnProfile> {
  const response = await api.patch<{ data: OwnProfile }>("/users/me", changes);
  return response.data.data;
}

// asks for the active subjects, the choices of the picker.
export async function getSubjectChoices(): Promise<ProfileSubject[]> {
  const response = await api.get<{ data: ProfileSubject[] }>("/subjects");
  return response.data.data;
}

// adds one subject of interest and gives it back.
export async function addSubject(subjectId: number): Promise<ProfileSubject> {
  const response = await api.post<{ data: ProfileSubject }>("/users/me/subjects", { subject_id: subjectId });
  return response.data.data;
}

// removes one subject of interest.
export async function removeSubject(subjectId: number): Promise<void> {
  await api.delete(`/users/me/subjects/${subjectId}`);
}

// checks a chosen file before it is sent. gives a message for a bad file, or null for a good one.
// safety: this check only saves time. the server checks the real content of the file again.
export function checkPhoto(file: File): string | null {
  // the browser guesses the type from the file.
  if (!PHOTO_TYPES.includes(file.type)) return "Only PNG and JPEG photos are allowed.";
  // the size is counted in bytes.
  if (file.size > MAX_PHOTO_BYTES) return "This photo is too large. The limit is 5 MB.";
  return null;
}

// sends a new photo and gives back its new address.
export async function uploadPhoto(kind: PhotoKind, file: File): Promise<string> {
  // "FormData" is the browser's box for sending a file.
  const form = new FormData();
  // the server expects the file under the name "file".
  form.append("file", file);
  // a longer wait than usual (2 minutes), because a slow network needs time for a large photo.
  const response = await api.put<{ data: { avatar_url?: string; cover_url?: string } }>(
    `/users/me/${kind}`,
    form,
    { timeout: 120_000 },
  );
  // the reply names the address "avatar_url" or "cover_url".
  return response.data.data[`${kind}_url`] ?? "";
}

// removes a photo.
export async function removePhoto(kind: PhotoKind): Promise<void> {
  await api.delete(`/users/me/${kind}`);
}

// turns a failed request into a clear sentence.
export function getProfileError(error: unknown): string {
  const status = getErrorStatus(error);
  // 429 means too many requests in a short time.
  if (status === 429) return "Too many tries. Please wait one minute, then try again.";
  // 413 means the upload is too big.
  if (status === 413) return "This photo is too large. The limit is 5 MB.";
  // 500 and above are problems on the server side.
  if (status !== null && status >= 500) return "The server had a problem. Please try again in a moment.";
  // everything else uses the server's own message, or the "cannot reach" message.
  return getErrorMessage(error);
}

// the places on the page that the completeness card can jump to.
export const PROFILE_TARGETS = {
  avatar: "profile-avatar-choose",
  cover: "profile-cover-choose",
  department: "profile-department",
  year: "profile-year",
  bio: "profile-bio",
  subjects: "profile-subject",
} as const;

// one of the six things that make a profile complete.
export type ProfileItem = {
  key: keyof typeof PROFILE_TARGETS;
  label: string;
  done: boolean;
};

// lists the six items and says which ones are filled in.
// the name is not counted, because every account has one.
export function getProfileItems(profile: OwnProfile): ProfileItem[] {
  return [
    { key: "avatar", label: "Add a profile photo", done: profile.avatar_url !== null },
    { key: "cover", label: "Add a cover photo", done: profile.cover_url !== null },
    { key: "department", label: "Choose your department", done: Boolean(profile.department) },
    { key: "year", label: "Set your year of study", done: profile.academic_year !== null },
    { key: "bio", label: "Write a short bio", done: Boolean(profile.bio) },
    { key: "subjects", label: "Add a subject", done: profile.subjects.length > 0 },
  ];
}
