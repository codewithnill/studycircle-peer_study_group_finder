// the shapes used by the report form. "type" lines are only for typescript and add no code to the browser.

// the five kinds of things that can be reported. the words are the same as in the backend.
export type ReportTargetType = "user" | "group" | "message" | "post" | "file";

// the five fixed reasons, from studycircle_fixed_values.md (part B3).
export type ReportReason = "spam" | "harassment" | "inappropriate_content" | "impersonation" | "other";

// what "POST /reports" needs. the names use snake_case, because the backend expects them that way.
export type NewReport = {
  // the kind of thing.
  target_type: ReportTargetType;
  // the id of the thing. chat message ids are text, and all other ids are numbers.
  target_id: number | string;
  // why it is reported.
  reason: ReportReason;
  // extra words. needed only when the reason is "other".
  details?: string;
};
