// this file draws the pdf report page: the looks (css) and the content (html).
// css is the language that sets colours, sizes and places. html is the language of the page content.

// one person on the report.
export type ReportPerson = {
  name: string;
  // for example "CSE · Year 1", or a dash for a person who left the group.
  detail: string;
  // true is present, false is absent, and null means no mark was saved.
  attended: boolean | null;
};

// everything the page needs to show.
export type ReportPageData = {
  sessionId: number;
  groupTitle: string;
  sessionTitle: string;
  date: string;
  time: string;
  people: ReportPerson[];
};

// the font names to use, one for headings and one for normal text.
export type ReportFonts = { display: string; body: string };

/** makes typed text safe inside html. */
export function escapeHtml(text: string): string {
  // safety: these four marks are the ones that could turn a name into a real tag or break out of quotes.
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** writes the style rules of the page. */
export function reportStyles(fonts: ReportFonts): string {
  return `
    /* a4 paper with no white edge, so the dark header reaches the sides. */
    @page { size: A4; margin: 0; }
    /* "print-color-adjust" asks the browser to print the background colours too. */
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    /* a column as tall as the page, so the footer can sit at the bottom. */
    body { width: 210mm; min-height: 296mm; display: flex; flex-direction: column; font-family: ${fonts.body}; color: #0b1020; font-size: 11px; }
    header { background: #0b1020; color: #fff; padding: 26px 40px 20px; border-bottom: 4px solid; border-image: linear-gradient(90deg, #7c3aed, #2563eb, #06b6d4) 1; }
    .brand { display: flex; justify-content: space-between; align-items: center; }
    .brand img { width: 180px; }
    .kind { color: #22d3ee; font-weight: 700; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; }
    .top { display: flex; align-items: center; gap: 24px; margin-top: 18px; }
    /* the text may shrink and wrap, even inside a very long word. */
    .words { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    h1 { font-family: ${fonts.display}; font-size: 23px; line-height: 1.3; }
    .sub { color: #9aa3c0; font-size: 12px; margin-top: 3px; }
    .counts { display: flex; gap: 22px; margin-top: 12px; font-size: 12px; }
    .counts b { font-family: ${fonts.display}; font-size: 17px; }
    /* the ring keeps its size, however long the title is. */
    .top svg { flex: none; }
    .columns { display: flex; align-items: flex-start; gap: 22px; padding: 18px 40px 0; }
    /* "fixed" keeps both tables the same width, whatever the names are. */
    table { flex: 1; min-width: 0; table-layout: fixed; border-collapse: collapse; }
    /* the column title repeats at the top of a second page. */
    thead { display: table-header-group; }
    th { font-family: ${fonts.display}; font-size: 13px; text-align: left; padding: 0 4px 6px; }
    th.number { text-align: right; }
    /* a row is never cut in half between two pages. */
    tr { break-inside: avoid; }
    td { padding: 3px 6px; line-height: 15px; vertical-align: middle; overflow-wrap: anywhere; }
    td.name { font-weight: 600; width: 58%; }
    td.detail { color: #8b93ad; font-size: 10px; line-height: 12px; text-align: right; }
    .present th { color: #0f9d67; border-bottom: 2.5px solid #0f9d67; }
    .present tbody tr:nth-child(even) { background: #f3fbf7; }
    .absent th { color: #d93636; border-bottom: 2.5px solid #d93636; }
    .absent tbody tr:nth-child(even) { background: #fdf4f4; }
    .unmarked { padding: 14px 40px 0; color: #5b6280; overflow-wrap: anywhere; }
    /* "margin-top: auto" pushes the footer to the bottom of the page. */
    footer { margin: auto 40px 0; padding: 10px 0 24px; border-top: 1px solid #e3e6f0; display: flex; justify-content: space-between; gap: 20px; color: #8b93ad; font-size: 10px; }
    footer span:last-child { text-align: right; overflow-wrap: anywhere; min-width: 0; }
  `;
}

// writes one of the two lists, "present" or "absent".
function listTable(kind: "present" | "absent", title: string, people: ReportPerson[]): string {
  // one row per person: the name on the left, the department and year on the right.
  const rows = people
    .map((person) => `<tr><td class="name">${escapeHtml(person.name)}</td><td class="detail">${escapeHtml(person.detail)}</td></tr>`)
    .join("");
  // the heading row shows the title and how many people are in the list.
  return `<table class="${kind}"><thead><tr><th>${title}</th><th class="number">${people.length}</th></tr></thead><tbody>${rows}</tbody></table>`;
}

/** writes the whole content of the page. */
export function reportBody(data: ReportPageData, logoUrl: string): string {
  // splits the people into the three groups.
  const present = data.people.filter((person) => person.attended === true);
  const absent = data.people.filter((person) => person.attended === false);
  const unmarked = data.people.filter((person) => person.attended === null);
  // the share of people who came. an empty list gives 0, to avoid dividing by zero.
  const percent = data.people.length ? Math.round((present.length / data.people.length) * 100) : 0;

  // the ring is a circle whose line is exactly 100 units long, so the percent is also the length to colour.
  const ring =
    '<svg width="96" height="96" viewBox="0 0 36 36">' +
    '<circle cx="18" cy="18" r="15.9155" fill="none" stroke="#2a3352" stroke-width="3.4"/>' +
    `<circle cx="18" cy="18" r="15.9155" fill="none" stroke="#22d3ee" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${percent} 100" transform="rotate(-90 18 18)"/>` +
    `<text x="18" y="20.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff">${percent}%</text></svg>`;

  // safety: every typed word goes through escapeHtml, so a title or a name can never run as code.
  return (
    `<header><div class="brand"><img src="${escapeHtml(logoUrl)}" alt="StudyCircle"><span class="kind">Attendance report</span></div>` +
    `<div class="top"><div class="words"><h1>${escapeHtml(data.sessionTitle)}</h1>` +
    `<p class="sub">${escapeHtml(data.groupTitle)} · ${escapeHtml(data.date)} · ${escapeHtml(data.time)}</p>` +
    `<p class="counts"><span><b>${data.people.length}</b> members</span><span><b style="color:#34d399">${present.length}</b> present</span><span><b style="color:#f87171">${absent.length}</b> absent</span></p>` +
    `</div>${ring}</div></header>` +
    `<div class="columns">${listTable("present", "Present", present)}${listTable("absent", "Absent", absent)}</div>` +
    // this line appears only when some people have no mark, for example a person who joined later.
    (unmarked.length ? `<p class="unmarked"><b>Not marked (${unmarked.length}):</b> ${unmarked.map((person) => escapeHtml(person.name)).join(", ")}</p>` : "") +
    `<footer><span>StudyCircle · Attendance report · Session ${data.sessionId}</span><span>${escapeHtml(data.groupTitle)}</span></footer>`
  );
}
