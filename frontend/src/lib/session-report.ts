// borrows the drawing of the pdf page.
import { reportBody, reportStyles, type ReportFonts, type ReportPerson } from "@/lib/report-page";
// borrows the helpers that split and write bangladesh time.
import { formatClock, toBangladeshParts, type TimeFormat } from "@/lib/session-time";
// borrows the excel file writer.
import { buildXlsx } from "@/lib/xlsx";
// borrows the reply shapes. "import type" loads no running code.
import type { GroupMember } from "@/types/group";
import type { SessionDetails } from "@/types/session";

// the column titles of the excel table.
const COLUMNS = ["Name", "Department", "Year", "Attendance"];

// writes a day such as "28 Dec 2026", as seen in bangladesh.
const REPORT_DATE = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric" });

/** writes one person's saved mark in words. */
export function attendanceWord(attended: boolean | null | undefined): string {
  if (attended === true) return "Came";
  if (attended === false) return "Did not come";
  return "Not marked";
}

// writes a mark in the words of the report.
function reportWord(attended: boolean | null): string {
  if (attended === true) return "Present";
  if (attended === false) return "Absent";
  return "Not marked";
}

// collects the people and facts once, so excel and pdf always show the same thing.
function buildReport(session: SessionDetails, members: GroupMember[], format: TimeFormat) {
  const { date, time } = toBangladeshParts(session.scheduled_at);
  // finds a person's saved mark by the user id.
  const marks = new Map(session.attendees.map((person) => [person.user_id, person.attended]));
  // the ids of the people who are in the group today.
  const currentIds = new Set(members.map((member) => member.user_id));

  // the current members, with their department and year.
  const current = members.map((member) => ({
    name: member.name,
    department: member.department ?? "",
    year: member.academic_year,
    attended: marks.get(member.user_id) ?? null,
  }));
  // people with a saved mark who have since left. without them, old counts would change.
  const left = session.attendees
    .filter((person) => person.attended !== null && !currentIds.has(person.user_id))
    // the member list no longer has their department or year, so a dash is shown.
    .map((person) => ({ name: `${person.name} (Left group)`, department: "—", year: "—", attended: person.attended }));
  const people = [...current, ...left];

  // counts the people with one mark.
  const count = (mark: boolean | null) => people.filter((person) => person.attended === mark).length;

  return {
    people,
    present: count(true),
    absent: count(false),
    unmarked: count(null),
    date: REPORT_DATE.format(new Date(session.scheduled_at)),
    time: formatClock(time, format),
    // the session id and day keep two reports from having the same file name.
    fileName: `attendance-${date}-session-${session.id}`,
  };
}

/** saves the report as an excel file. */
export function downloadExcel(session: SessionDetails, members: GroupMember[], format: TimeFormat) {
  const report = buildReport(session, members, format);
  // the lines above the table.
  const facts: [string, string | number][] = [
    ["Group", session.group_title],
    ["Session", session.title],
    ["Date", report.date],
    ["Start time (Bangladesh)", report.time],
    ["Present", report.present],
    ["Absent", report.absent],
  ];
  // the "not marked" line is added only when it says something.
  if (report.unmarked > 0) facts.push(["Not marked", report.unmarked]);
  // one table row per person. an unknown year stays an empty cell.
  const rows = report.people.map((person) => [person.name, person.department, person.year ?? "", reportWord(person.attended)]);

  const blob = buildXlsx("Attendance", facts, COLUMNS, rows);
  // a hidden link is the usual way to start a download from data in memory.
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${report.fileName}.xlsx`;
  link.click();
  // frees the memory a little later, after the download has started.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// finds the app's two fonts, by asking the browser what a test element would use.
function readFonts(): ReportFonts {
  const probe = document.createElement("span");
  // "font-display" is the heading font class of the theme.
  probe.className = "font-display";
  document.body.append(probe);
  const display = getComputedStyle(probe).fontFamily;
  // the element is removed at once, because it was only needed for the question.
  probe.remove();
  return { display, body: getComputedStyle(document.body).fontFamily };
}

// copies the app's font files list, because a new window does not get the app's styles by itself.
function fontRules(): string {
  const rules: string[] = [];
  // looks through every style sheet of the current page.
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) {
        // only the "@font-face" rules are needed. they say where a font file is.
        if (!(rule instanceof CSSFontFaceRule)) continue;
        // turns a short file address into a full one, so the new window can find the file.
        rules.push(rule.cssText.replace(/url\("([^"]+)"\)/g, (_, path: string) => `url("${new URL(path, sheet.href ?? window.location.href).href}")`));
      }
    } catch {
      // a style sheet from another website cannot be read. it is skipped.
    }
  }
  return rules.join("");
}

// waits for the logo and the fonts, then opens the print window.
async function printWhenReady(page: Window) {
  try {
    // "decode" finishes when the picture is ready to be drawn.
    await page.document.querySelector("img")?.decode();
    // finishes when the fonts in use have loaded.
    await page.document.fonts.ready;
  } catch {
    // a missing logo or font must not stop the report. printing goes on without it.
  }
  // the student may have closed the window while it was loading.
  if (page.closed) return;
  page.focus();
  page.print();
}

/**
 * opens the report page and the print window. the student picks "Save as PDF" there.
 * the browser does the drawing, so bangla names show correctly.
 * returns false when the browser blocked the new window.
 */
export function printPdf(session: SessionDetails, members: GroupMember[], format: TimeFormat): boolean {
  const report = buildReport(session, members, format);
  // the window must open right away, during the click, or the browser blocks it.
  const page = window.open("", "_blank", "width=850,height=1000");
  if (!page) return false;

  // the page shows the department and year together.
  const people: ReportPerson[] = report.people.map((person) => ({
    name: person.name,
    detail: [person.department, person.year && person.year !== "—" ? `Year ${person.year}` : ""].filter(Boolean).join(" · "),
    attended: person.attended,
  }));

  // the title becomes the suggested file name of the pdf.
  page.document.title = report.fileName;
  page.document.head.insertAdjacentHTML("beforeend", `<style>${fontRules()}${reportStyles(readFonts())}</style>`);
  // safety: reportBody makes every typed word safe before it becomes html.
  page.document.body.innerHTML = reportBody(
    { sessionId: session.id, groupTitle: session.group_title, sessionTitle: session.title, date: report.date, time: report.time, people },
    // the dark-background logo from the public folder.
    `${window.location.origin}/logos/studycircle-logo-dark.png`,
  );

  // closes the window after printing or cancelling.
  page.onafterprint = () => page.close();
  // "void" says that the click does not wait for this to finish.
  void printWhenReady(page);
  return true;
}
