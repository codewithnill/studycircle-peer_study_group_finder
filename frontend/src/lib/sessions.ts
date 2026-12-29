// borrows the one shared axios client, so the login cookies and the automatic refresh work here too.
import { api } from "@/lib/api";
// borrows the helpers that read the message and the status code of a failed request.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the reply shapes. "import type" loads no running code.
import type { GroupMember, GroupMode, PageMeta } from "@/types/group";
import type { SessionDetails, SessionWhen, StudySession } from "@/types/session";

// the limits below are exact copies of the backend limits (sessions.constants.ts).
export const TITLE_MIN = 3;
export const TITLE_MAX = 150;
export const TOPIC_MAX = 255;
export const DESCRIPTION_MAX = 2000;
export const PLACE_MAX = 255;
export const LINK_MAX = 500;
export const REASON_MAX = 255;
export const MAX_DAYS_AHEAD = 365;
// the shortest and longest session, in minutes.
export const DURATION_MIN = 15;
export const DURATION_MAX = 480;

// how many sessions one page shows.
const PAGE_SIZE = 5;

// the body of a create or edit request. the keys are snake_case, as the api expects.
export type SessionBody = {
  title: string;
  topic: string | null;
  description: string | null;
  // left out on an edit when the time did not change.
  scheduled_at?: string;
  duration_minutes: number;
  mode: GroupMode;
  location: string | null;
  meeting_link: string | null;
};

/** loads one page of the upcoming or past sessions of a group. */
export async function listSessions(groupId: number, when: SessionWhen, page: number) {
  const response = await api.get<{ data: StudySession[]; meta: PageMeta }>(`/groups/${groupId}/sessions`, {
    params: { when, page, limit: PAGE_SIZE },
  });
  return response.data;
}

/** loads one session with its people. */
export async function getSession(sessionId: number) {
  const response = await api.get<{ data: SessionDetails }>(`/sessions/${sessionId}`);
  return response.data.data;
}

/**
 * finds where one session is listed: in "upcoming" or "past", and on which page. null means it is not there.
 */
export async function findSessionPlace(groupId: number, sessionId: number) {
  const session = await getSession(sessionId);
  // a session of another group is not shown here.
  if (session.group_id !== groupId) return null;
  // the same rule as the server: upcoming means "not ended yet".
  const when: SessionWhen = new Date(session.ends_at) > new Date() ? "upcoming" : "past";

  // the pages are read one by one until the session shows up.
  for (let page = 1; ; page += 1) {
    const reply = await listSessions(groupId, when, page);
    if (reply.data.some((item) => item.id === sessionId)) return { when, page };
    if (page >= reply.meta.total_pages) return null;
  }
}

/** loads the active members of a group, for the attendance list. */
export async function listMembers(groupId: number) {
  const response = await api.get<{ data: GroupMember[] }>(`/groups/${groupId}/members`);
  return response.data.data;
}

// safety: the server checks the login, the membership, and the leader role on every call below.

/** creates a session (leader only). */
export async function createSession(groupId: number, body: SessionBody) {
  await api.post(`/groups/${groupId}/sessions`, body);
}

/** changes a scheduled session (leader only). */
export async function updateSession(sessionId: number, body: SessionBody) {
  await api.patch(`/sessions/${sessionId}`, body);
}

/** cancels a session. an empty reason is sent as an empty body. */
export async function cancelSession(sessionId: number, reason: string) {
  await api.post(`/sessions/${sessionId}/cancel`, reason ? { cancel_reason: reason } : {});
}

/** marks a session as completed. */
export async function completeSession(sessionId: number) {
  await api.post(`/sessions/${sessionId}/complete`);
}

/** says "I will attend", or takes it back. */
export async function setAttending(sessionId: number, isAttending: boolean) {
  if (isAttending) await api.post(`/sessions/${sessionId}/attend`);
  else await api.delete(`/sessions/${sessionId}/attend`);
}

/** saves who came. */
export async function saveAttendance(sessionId: number, records: { user_id: number; attended: boolean }[]) {
  await api.put(`/sessions/${sessionId}/attendance`, { records });
}

/** turns a failed session request into one clear sentence. */
export function getSessionErrorText(error: unknown): string {
  const status = getErrorStatus(error);
  // too many requests in one minute.
  if (status === 429) return "Too many tries. Please wait one minute and try again.";
  // the server broke. its own words are not useful to a student.
  if (status !== null && status >= 500) return "The server had a problem. Please try again.";
  // 400, 403, 404, and 409 carry a clear message from the server.
  return getErrorMessage(error);
}
