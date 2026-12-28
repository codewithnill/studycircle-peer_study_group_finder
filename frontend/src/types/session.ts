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
// the review of the logged-in member.
export type MyReview = {
  id: number;
  // from 1 to 5.
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
};

// the answer of GET /sessions/:id/reviews. it has two shapes:
// a member gets "my_review", and the leader gets the numbers and the list without names.
export type SessionReviews =
  | { session_id: number; my_review: MyReview | null }
  | {
      session_id: number;
      average_rating: number | null;
      review_count: number;
      reviews: { rating: number; comment: string | null }[];
    };

export type SessionDetails = StudySession & {
  attendees: SessionAttendee[];
};
