// borrows the one shared api client. it sends the login cookie with every request.
import { api } from "@/lib/api";
// borrows the report shapes. "import type" loads no running code.
import type { NewReport, ReportReason } from "@/types/report";

// the longest allowed details text. the backend has the same limit.
export const REPORT_DETAILS_MAX = 1000;

// the reasons in the order shown on screen. "value" goes to the server, and "label" is read by the person.
export const REPORT_REASONS: ReadonlyArray<{ value: ReportReason; label: string }> = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "impersonation", label: "Impersonation (pretending to be someone)" },
  { value: "other", label: "Other" },
];

// sends one report to the server.
// safety: the server checks who sends it and whether that person can see the thing.
export async function sendReport(report: NewReport): Promise<void> {
  // the reply is not needed. a failed request throws an error, which the form catches.
  await api.post("/reports", report);
}
