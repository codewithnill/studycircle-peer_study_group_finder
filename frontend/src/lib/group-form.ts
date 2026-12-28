// the values, limits, checks, and saved draft of the group form.
// they live outside the form, so the create page and a later edit page can share them.

// borrows the type of the field errors ({ field name: list of messages }). "import type" loads no running code.
import type { FieldErrors } from "@/lib/api-error";
// borrows "today" in bangladesh, the same day the date field uses.
import { todayInBangladesh } from "@/lib/exam-date";
// borrows the type of the search filters, to read what a student searched for.
import type { GroupFilters } from "@/lib/group-search";
// borrows the limits of join questions.
import { JOIN_QUESTION_MAX_LENGTH, JOIN_QUESTION_MIN_LENGTH, JOIN_QUESTIONS_MAX } from "@/lib/join-requests";
// borrows the shapes of a group and of one subject or level row.
import type { GroupDetails, LookupOption } from "@/types/group";

// the limits, exact copies of backend/src/groups/groups.constants.ts.
export const GROUP_TITLE_MAX_LENGTH = 150;
export const GROUP_TOPIC_MAX_LENGTH = 255;
export const GROUP_DESCRIPTION_MAX_LENGTH = 2000;
export const GROUP_LOCATION_MAX_LENGTH = 255;
export const GROUP_SIZE_MIN = 2;
export const GROUP_SIZE_MAX = 30;

// two server rules arrive as a plain message with no "errors" list.
// these exact copies let the form show each one under the right box.
export const LOCATION_REQUIRED_MESSAGE = "An in-person group needs a location";
export const EXAM_DATE_IN_PAST_MESSAGE = "The exam date cannot be in the past";
// the server sends this with a 409 when the new size is smaller than the member count.
export const SIZE_BELOW_MEMBERS_MESSAGE = "The group already has more members than this size";

// every value of the form. boxes and dropdowns give text, so numbers stay text until the send.
// the names match the api, so a server error finds its box with no renaming.
export type GroupFormValues = {
  title: string;
  subject_id: string;
  level_id: string;
  topic: string;
  description: string;
  exam_date: string;
  mode: string;
  location: string;
  max_size: string;
  members_can_post: boolean;
  // the join questions, in the order they are asked.
  questions: string[];
};

// a form with nothing filled in.
export const EMPTY_GROUP_FORM: GroupFormValues = {
  title: "",
  subject_id: "",
  level_id: "",
  topic: "",
  description: "",
  exam_date: "",
  mode: "",
  location: "",
  max_size: "",
  members_can_post: false,
  questions: [],
};

// the order of the boxes on the screen, so the cursor can jump to the first problem.
export const GROUP_FIELD_ORDER = [
  "title",
  "subject_id",
  "level_id",
  "topic",
  "description",
  "mode",
  "location",
  "exam_date",
  "max_size",
  "members_can_post",
] as const;

/**
 * checks the form in the browser before anything is sent.
 * safety: this only saves a request. the server checks every rule again.
 */
export function checkGroupForm(
  values: GroupFormValues,
  subjects: LookupOption[],
  levels: LookupOption[],
  // the exam date that is already saved. it is empty for a new group.
  savedExamDate = "",
): FieldErrors {
  // starts with no problems.
  const errors: FieldErrors = {};

  // a title of only spaces counts as empty, the same as on the server.
  if (values.title.trim() === "") errors.title = ["Enter a title"];
  // the chosen id must be one of the loaded rows. an old draft or link may hold a hidden one.
  if (!subjects.some((row) => String(row.id) === values.subject_id)) errors.subject_id = ["Choose a subject"];
  // the level may be empty.
  if (values.level_id !== "" && !levels.some((row) => String(row.id) === values.level_id)) {
    errors.level_id = ["Choose a level from the list, or None"];
  }
  if (values.description.trim() === "") errors.description = ["Write a short description"];
  if (values.mode === "") errors.mode = ["Choose online or in person"];
  // a place is needed only for a group that meets in person.
  if (values.mode === "in_person" && values.location.trim() === "") errors.location = [LOCATION_REQUIRED_MESSAGE];
  // dates written as year-month-day can be compared as plain text.
  // an old date that was not changed may stay, the same as on the server.
  if (values.exam_date !== "" && values.exam_date !== savedExamDate && values.exam_date < todayInBangladesh(new Date())) {
    errors.exam_date = [EXAM_DATE_IN_PAST_MESSAGE];
  }

  // each question box must hold enough words. the key says which box is wrong, for example "questions_0".
  values.questions.forEach((question, index) => {
    const length = question.trim().length;
    if (length === 0) errors[`questions_${index}`] = ["Write the question, or remove it"];
    else if (length < JOIN_QUESTION_MIN_LENGTH) errors[`questions_${index}`] = [`Write at least ${JOIN_QUESTION_MIN_LENGTH} characters.`];
  });

  // the size must be digits only, inside the range.
  const size = values.max_size.trim();
  if (!/^\d+$/.test(size) || Number(size) < GROUP_SIZE_MIN || Number(size) > GROUP_SIZE_MAX) {
    errors.max_size = [`Enter a whole number from ${GROUP_SIZE_MIN} to ${GROUP_SIZE_MAX}`];
  }

  return errors;
}

/**
 * turns the form into the body of POST /groups.
 * an empty optional value becomes "undefined", which is not sent at all.
 */
export function toGroupBody(values: GroupFormValues) {
  return {
    title: values.title.trim(),
    subject_id: Number(values.subject_id),
    level_id: values.level_id === "" ? undefined : Number(values.level_id),
    topic: values.topic.trim() || undefined,
    description: values.description.trim(),
    exam_date: values.exam_date || undefined,
    mode: values.mode,
    location: values.location.trim() || undefined,
    max_size: Number(values.max_size),
    members_can_post: values.members_can_post,
    // an empty list means "no questions".
    questions: values.questions.map((question) => question.trim()),
  };
}

/**
 * turns a saved group into the values of the form, for the edit page.
 */
export function groupToFormValues(group: GroupDetails, questions: string[] = []): GroupFormValues {
  return {
    title: group.title,
    // dropdowns and boxes work with text, so numbers become text. a missing value becomes "".
    subject_id: String(group.subject.id),
    level_id: group.level ? String(group.level.id) : "",
    topic: group.topic ?? "",
    description: group.description,
    exam_date: group.exam_date ?? "",
    mode: group.mode,
    location: group.location ?? "",
    max_size: String(group.max_size),
    members_can_post: group.members_can_post,
    // the questions come from their own request, so they are passed in.
    questions,
  };
}

/**
 * turns the form into the body of PATCH /groups/:id.
 * an emptied optional box is sent as "null", which tells the server to clear the value.
 * "undefined" would not be sent, so the old value would stay.
 */
export function toGroupUpdateBody(values: GroupFormValues) {
  return {
    // starts with the same body as a new group.
    ...toGroupBody(values),
    level_id: values.level_id === "" ? null : Number(values.level_id),
    topic: values.topic.trim() || null,
    exam_date: values.exam_date || null,
    location: values.location.trim() || null,
  };
}

// the name of the saved draft. the user id keeps one person's draft away from the next login in the same tab.
function draftKey(userId: number): string {
  return `studycircle-group-draft:${userId}`;
}

/**
 * reads the saved draft, or gives null when there is none.
 * "sessionStorage" is a small store of the browser that lives as long as the tab.
 */
export function readGroupDraft(userId: number): GroupFormValues | null {
  try {
    const text = window.sessionStorage.getItem(draftKey(userId));
    if (!text) return null;
    // the stored text could be old or edited by hand, so each value is checked for the right kind.
    const saved = JSON.parse(text) as Record<string, unknown>;
    const values = { ...EMPTY_GROUP_FORM };
    for (const key of GROUP_FIELD_ORDER) {
      if (key === "members_can_post") {
        values.members_can_post = saved[key] === true;
      } else if (typeof saved[key] === "string") {
        values[key] = saved[key];
      }
    }
    // the questions are a list, so they are checked on their own. only texts are kept, and no more than the limit.
    if (Array.isArray(saved.questions)) {
      values.questions = saved.questions
        .filter((item): item is string => typeof item === "string")
        .slice(0, JOIN_QUESTIONS_MAX)
        .map((item) => item.slice(0, JOIN_QUESTION_MAX_LENGTH));
    }
    return values;
  } catch {
    // storage can be switched off, and the text can be broken. the form then starts empty.
    return null;
  }
}

/**
 * saves the draft.
 * safety: only group details are stored. never a password or a token.
 */
export function saveGroupDraft(userId: number, values: GroupFormValues): void {
  try {
    window.sessionStorage.setItem(draftKey(userId), JSON.stringify(values));
  } catch {
    // a full or blocked store only means that no draft is kept.
  }
}

// removes the draft, after the group was created.
export function clearGroupDraft(userId: number): void {
  try {
    window.sessionStorage.removeItem(draftKey(userId));
  } catch {
    // nothing to do when the store is blocked.
  }
}

/**
 * builds the address of the create page from a search, so the form starts with the same choices.
 */
export function newGroupHref(filters: GroupFilters): string {
  // "URLSearchParams" writes the "?a=1&b=2" part and makes special letters safe.
  const params = new URLSearchParams();
  for (const key of ["subject_id", "level_id", "mode", "location"] as const) {
    if (filters[key] !== "") params.set(key, filters[key]);
  }
  const query = params.toString();
  return query ? `/groups/new?${query}` : "/groups/new";
}

/**
 * reads those choices back from the address.
 * safety: anyone can type anything in an address, so only known names and safe shapes are kept.
 */
export function readGroupPrefill(params: { get(name: string): string | null }): Partial<GroupFormValues> {
  // "Partial" means that any value may be missing.
  const prefill: Partial<GroupFormValues> = {};
  const subjectId = params.get("subject_id") ?? "";
  const levelId = params.get("level_id") ?? "";
  const mode = params.get("mode");
  const location = (params.get("location") ?? "").trim();

  // an id is digits only.
  if (/^\d+$/.test(subjectId)) prefill.subject_id = subjectId;
  if (/^\d+$/.test(levelId)) prefill.level_id = levelId;
  if (mode === "online" || mode === "in_person") prefill.mode = mode;
  if (location !== "") prefill.location = location.slice(0, GROUP_LOCATION_MAX_LENGTH);

  return prefill;
}
