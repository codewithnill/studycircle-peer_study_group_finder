// this file only holds types. types help the editor catch mistakes and add no code to the browser.
// the names match the api replies exactly, so they use snake_case (words joined with "_").

// borrows the fixed words for the mode ("online" or "in_person"). "import type" loads no running code.
import type { GroupMode } from "@/types/group";

// the three fixed status words of a session (see the fixed values file).
export type SessionStatus = "scheduled" | "completed" | "cancelled";

// the two lists the api can give: sessions not yet ended, or sessions already ended.
export type SessionWhen = "upcoming" | "past";

// one session, as the list gives it.
export type StudySession = {
  id: number;
  group_id: number;
  group_title: string;
  title: string;
  topic: string | null;
  description: string | null;
  // the start and the end, both in utc.
  scheduled_at: string;
  ends_at: string;
  duration_minutes: number | null;
  mode: GroupMode;
  location: string | null;
  meeting_link: string | null;
  status: SessionStatus;
  cancel_reason: string | null;
  attending_count: number;
  i_am_attending: boolean;
};

// one person on a session. "attended" stays null until the leader saves a mark.
export type SessionAttendee = {
  user_id: number;
  name: string;
  attended: boolean | null;
};

// one session with its people, as GET /sessions/:id gives it.
export type SessionDetails = StudySession & {
  attendees: SessionAttendee[];
};
