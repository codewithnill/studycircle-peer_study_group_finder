// borrows the maker of the pdf file.
import { buildPdf } from "@/lib/pdf";
// borrows the drawing of the report pages.
import { drawReport, type ReportFonts, type ReportPerson } from "@/lib/report-page";
// borrows the helpers that split and write the viewer's own time.
import { formatClock, toLocalParts, zoneName, type TimeFormat } from "@/lib/session-time";
// borrows the excel file writer.
import { buildXlsx } from "@/lib/xlsx";
// borrows the reply shapes. "import type" loads no running code.
import type { GroupMember } from "@/types/group";
import type { SessionDetails } from "@/types/session";

// the column titles of the excel table.
const COLUMNS = ["Name", "Department", "Year", "Attendance"];

// writes a day such as "28 Dec 2026", in the viewer's own time zone.
const REPORT_DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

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
  const { date, time } = toLocalParts(session.scheduled_at);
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
    time: `${formatClock(time, format)} ${zoneName(new Date(session.scheduled_at))}`,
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
    ["Start time", report.time],
    ["Present", report.present],
    ["Absent", report.absent],
  ];
  // the "not marked" line is added only when it says something.
  if (report.unmarked > 0) facts.push(["Not marked", report.unmarked]);
  // one table row per person. an unknown year stays an empty cell.
  const rows = report.people.map((person) => [person.name, person.department, person.year ?? "", reportWord(person.attended)]);

  saveFile(buildXlsx("Attendance", facts, COLUMNS, rows), `${report.fileName}.xlsx`);
}

// downloads data from memory as a file.
function saveFile(blob: Blob, fileName: string) {
  // a hidden link is the usual way to start a download from data in memory.
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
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

// waits until the fonts are ready, because a drawing does not redraw itself when a font arrives late.
async function loadFonts(fonts: ReportFonts, sample: string) {
  try {
    await Promise.all([
      document.fonts.load(`700 23px ${fonts.display}`, sample),
      document.fonts.load(`400 11px ${fonts.body}`, sample),
      document.fonts.load(`600 11px ${fonts.body}`, sample),
    ]);
  } catch {
    // a missing font must not stop the report. the browser uses another font.
  }
}

// loads the logo. null means it could not be loaded, and the report is made without it.
async function loadLogo(): Promise<HTMLImageElement | null> {
  const logo = new Image();
  // the dark-background logo from the public folder.
  logo.src = "/logos/studycircle-logo-dark.png";
  try {
    // "decode" finishes when the picture is ready to be drawn.
    await logo.decode();
    return logo;
  } catch {
    return null;
  }
}

/**
 * draws the report and downloads it as a pdf file, without a print window.
 * the browser draws the letters, so bangla names show correctly.
 */
export async function downloadPdf(session: SessionDetails, members: GroupMember[], format: TimeFormat) {
  const report = buildReport(session, members, format);
  // the page shows the department and year together.
  const people: ReportPerson[] = report.people.map((person) => ({
    name: person.name,
    detail: [person.department, person.year && person.year !== "—" ? `Year ${person.year}` : ""].filter(Boolean).join(" · "),
    attended: person.attended,
  }));
  const fonts = readFonts();
  // every typed word is given to the font loader, so fonts for other alphabets load too.
  await loadFonts(fonts, [session.title, session.group_title, ...people.map((person) => person.name)].join(" "));
  const pages = drawReport(
    { sessionId: session.id, groupTitle: session.group_title, sessionTitle: session.title, date: report.date, time: report.time, people },
    fonts,
    await loadLogo(),
  );
  saveFile(buildPdf(pages), `${report.fileName}.pdf`);
}
