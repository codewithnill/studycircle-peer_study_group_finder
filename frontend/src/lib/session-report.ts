// borrows the helpers that split and write bangladesh time.
import { formatClock, toBangladeshParts, type TimeFormat } from "@/lib/session-time";
// borrows the excel file writer.
import { buildXlsx } from "@/lib/xlsx";
// borrows the reply shapes. "import type" loads no running code.
import type { GroupMember } from "@/types/group";
import type { SessionDetails } from "@/types/session";

// the column titles of the member table.
const COLUMNS = ["Name", "Department", "Year", "Attendance"];

/** writes one person's saved mark in words. */
export function attendanceWord(attended: boolean | null | undefined): string {
  if (attended === true) return "Came";
  if (attended === false) return "Did not come";
  return "Not marked";
}

// collects the facts of the report once, so excel and pdf always show the same thing.
function buildReport(session: SessionDetails, members: GroupMember[], format: TimeFormat) {
  const { date, time } = toBangladeshParts(session.scheduled_at);
  // finds a person's saved mark by the user id.
  const marks = new Map(session.attendees.map((person) => [person.user_id, person.attended]));
  const rows = members.map((member) => [
    member.name,
    member.department ?? "",
    member.academic_year === null ? "" : String(member.academic_year),
    attendanceWord(marks.get(member.user_id)),
  ]);
  const count = (word: string) => rows.filter((row) => row[3] === word).length;
  const facts = [
    ["Group", session.group_title],
    ["Session", session.title],
    ["Date", date],
    ["Start time (Bangladesh)", formatClock(time, format)],
    ["Came", String(count("Came"))],
    ["Did not come", String(count("Did not come"))],
    ["Not marked", String(count("Not marked"))],
  ];
  // the session id and day keep two reports from having the same file name.
  return { facts, rows, fileName: `attendance-${date}-session-${session.id}` };
}

/** saves the report as an excel file. */
export function downloadExcel(session: SessionDetails, members: GroupMember[], format: TimeFormat) {
  const report = buildReport(session, members, format);
  // the facts come first, then an empty row, then the member table.
  const blob = buildXlsx("Attendance", [...report.facts, [], COLUMNS, ...report.rows]);
  // a hidden link is the usual way to start a download from data in memory.
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${report.fileName}.xlsx`;
  link.click();
  // frees the memory a little later, after the download has started.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// makes typed text safe inside html.
function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * opens a clean report page and the print window. the student picks "Save as PDF" there.
 * the browser does the drawing, so bangla names show correctly.
 * returns false when the browser blocked the new window.
 */
export function printPdf(session: SessionDetails, members: GroupMember[], format: TimeFormat): boolean {
  const report = buildReport(session, members, format);
  const page = window.open("", "_blank", "width=800,height=900");
  if (!page) return false;

  // writes one table row. "tag" is th for titles and td for normal cells.
  const row = (cells: string[], tag: "th" | "td") =>
    `<tr>${cells.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join("")}</tr>`;

  // the title becomes the suggested file name of the pdf.
  page.document.title = report.fileName;
  page.document.head.insertAdjacentHTML(
    "beforeend",
    "<style>body{font-family:system-ui,sans-serif;color:#111;margin:32px}table{border-collapse:collapse;width:100%;margin-top:16px}th,td{border:1px solid #999;padding:6px 8px;text-align:left;font-size:13px}thead{display:table-header-group}</style>",
  );
  // safety: every typed word goes through escapeHtml, so a name can never run as code.
  page.document.body.innerHTML =
    `<h1>Attendance report</h1><table><tbody>${report.facts.map((fact) => row(fact, "td")).join("")}</tbody></table>` +
    `<table><thead>${row(COLUMNS, "th")}</thead><tbody>${report.rows.map((cells) => row(cells, "td")).join("")}</tbody></table>`;

  // closes the small window after printing or cancelling.
  page.onafterprint = () => page.close();
  page.focus();
  page.print();
  return true;
}
