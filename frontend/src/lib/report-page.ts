// this file draws the pdf report pages on a "canvas", a drawing board inside the browser.

// one person on the report.
export type ReportPerson = {
  name: string;
  // for example "CSE · Year 1", or a dash for a person who left the group.
  detail: string;
  // true is present, false is absent, and null means no mark was saved.
  attended: boolean | null;
};

// everything the report needs to show.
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

// the page size in drawing units. this is an a4 sheet as a screen measures it.
const WIDTH = 794;
const HEIGHT = 1123;
// the empty space at the left and right.
const SIDE = 40;
// the picture is drawn twice as big, so letters stay sharp.
const SCALE = 2;
// nothing but the footer is drawn below this height.
const BOTTOM = HEIGHT - 60;
// the space between the two columns, and the width of one.
const GAP = 22;
const COLUMN = (WIDTH - SIDE * 2 - GAP) / 2;

// splits a text into lines that fit a width. the pen must already have the right font.
function wrap(pen: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  // handles one word at a time.
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const joined = line ? `${line} ${word}` : word;
    if (pen.measureText(joined).width <= width) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    // a word wider than the whole line is cut letter by letter.
    // "Segmenter" keeps the joined letters of bangla together.
    for (const { segment } of new Intl.Segmenter().segment(word)) {
      if (line && pen.measureText(line + segment).width > width) {
        lines.push(line);
        line = "";
      }
      line += segment;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// finds the part of the logo that can be seen. the picture file has empty space around it,
// which would push the logo away from the left edge of the title.
function visibleArea(logo: HTMLImageElement) {
  // the logo is drawn on a hidden board, so its dots can be read.
  const canvas = document.createElement("canvas");
  canvas.width = logo.naturalWidth;
  canvas.height = logo.naturalHeight;
  const pen = canvas.getContext("2d");
  let left = canvas.width;
  let top = canvas.height;
  let right = 0;
  let bottom = 0;
  if (pen) {
    pen.drawImage(logo, 0, 0);
    // four numbers for each dot: red, green, blue, and how solid it is.
    const dots = pen.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        // an almost see-through dot counts as empty.
        if (dots[(y * canvas.width + x) * 4 + 3] <= 20) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + 1);
        bottom = Math.max(bottom, y + 1);
      }
    }
  }
  // the whole picture is used when nothing could be found.
  if (right <= left) return { left: 0, top: 0, width: logo.naturalWidth, height: logo.naturalHeight };
  return { left, top, width: right - left, height: bottom - top };
}

// starts one blank white page.
function newPage(): { canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * SCALE;
  canvas.height = HEIGHT * SCALE;
  // the "pen" is the tool that draws on the canvas.
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("the browser cannot draw");
  // from here on, all numbers are in page units.
  pen.scale(SCALE, SCALE);
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  return { canvas, pen };
}

// writes one piece of text with a font, a colour, and a side to line up with.
function write(pen: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") {
  pen.font = font;
  pen.fillStyle = color;
  pen.textAlign = align;
  pen.fillText(text, x, y);
}

// draws a flat box of one colour.
function box(pen: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string | CanvasGradient) {
  pen.fillStyle = color;
  pen.fillRect(x, y, width, height);
}

// draws the dark top part of the first page, and gives back where it ends.
// safety: names and titles are only drawn as letters, so they can never run as code.
function drawHeader(pen: CanvasRenderingContext2D, data: ReportPageData, fonts: ReportFonts, logo: HTMLImageElement | null): number {
  const present = data.people.filter((person) => person.attended === true).length;
  const absent = data.people.filter((person) => person.attended === false).length;
  // the share of people who came. an empty list gives 0, to avoid dividing by zero.
  const share = data.people.length ? present / data.people.length : 0;
  // the text area leaves room for the ring on the right.
  const textWidth = WIDTH - SIDE * 2 - 120;

  // the text is measured first, because the dark box must be as tall as the text.
  pen.font = `700 23px ${fonts.display}`;
  const title = wrap(pen, data.sessionTitle, textWidth);
  pen.font = `400 12px ${fonts.body}`;
  const sub = wrap(pen, `${data.groupTitle} · ${data.date} · ${data.time}`, textWidth);
  const wordsTop = 26 + 45 + 18;
  const wordsHeight = Math.max(title.length * 30 + sub.length * 17 + 36, 96);
  const height = wordsTop + wordsHeight + 20;

  box(pen, 0, 0, WIDTH, height, "#0b1020");
  // the coloured line under the dark box.
  const line = pen.createLinearGradient(0, 0, WIDTH, 0);
  line.addColorStop(0, "#7c3aed");
  line.addColorStop(0.5, "#2563eb");
  line.addColorStop(1, "#06b6d4");
  box(pen, 0, height, WIDTH, 4, line);

  // only the visible part is drawn, 140 wide, so it lines up with the title. it keeps its shape.
  if (logo) {
    const area = visibleArea(logo);
    const logoHeight = (140 * area.height) / area.width;
    pen.drawImage(logo, area.left, area.top, area.width, area.height, SIDE, 48 - logoHeight / 2, 140, logoHeight);
  }
  write(pen, "ATTENDANCE REPORT", WIDTH - SIDE, 52, `700 11px ${fonts.body}`, "#22d3ee", "right");

  let y = wordsTop + 22;
  for (const text of title) {
    write(pen, text, SIDE, y, `700 23px ${fonts.display}`, "#fff");
    y += 30;
  }
  y -= 8;
  for (const text of sub) {
    write(pen, text, SIDE, y, `400 12px ${fonts.body}`, "#9aa3c0");
    y += 17;
  }

  // the three counts in one row: a big number, then a small word.
  y += 14;
  let x = SIDE;
  for (const [number, word, color] of [[data.people.length, "members", "#fff"], [present, "present", "#34d399"], [absent, "absent", "#f87171"]] as const) {
    write(pen, String(number), x, y, `700 17px ${fonts.display}`, color);
    x += pen.measureText(String(number)).width + 4;
    write(pen, word, x, y, `400 12px ${fonts.body}`, "#fff");
    x += pen.measureText(word).width + 22;
  }

  // the percent ring: a grey circle, then a cyan arc as long as the share.
  const cx = WIDTH - SIDE - 48;
  const cy = wordsTop + wordsHeight / 2;
  pen.lineWidth = 9;
  pen.strokeStyle = "#2a3352";
  pen.beginPath();
  pen.arc(cx, cy, 42, 0, Math.PI * 2);
  pen.stroke();
  if (share > 0) {
    pen.strokeStyle = "#22d3ee";
    pen.lineCap = "round";
    pen.beginPath();
    // "-Math.PI / 2" starts the arc at the top.
    pen.arc(cx, cy, 42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
    pen.stroke();
  }
  write(pen, `${Math.round(share * 100)}%`, cx, cy + 7, `700 20px ${fonts.display}`, "#fff", "center");
  return height + 4;
}

/** draws the whole report and gives back one drawing for each page. */
export function drawReport(data: ReportPageData, fonts: ReportFonts, logo: HTMLImageElement | null): HTMLCanvasElement[] {
  const pages = [newPage()];
  const headerEnd = drawHeader(pages[0].pen, data, fonts, logo);

  // gives the page with this index, and makes it first when it is missing.
  function pageAt(index: number) {
    while (pages.length <= index) pages.push(newPage());
    return pages[index];
  }

  // draws one list, going on to new pages when needed. it gives back where it ended.
  function column(x: number, title: string, color: string, stripe: string, people: ReportPerson[]) {
    let index = 0;
    let y = 0;

    // the column title, the count, and a line under them.
    function heading(top: number) {
      const { pen } = pageAt(index);
      write(pen, title, x + 4, top + 13, `700 13px ${fonts.display}`, color);
      write(pen, String(people.length), x + COLUMN - 4, top + 13, `700 13px ${fonts.display}`, color, "right");
      box(pen, x, top + 19, COLUMN, 2.5, color);
      y = top + 22;
    }

    heading(headerEnd + 18);
    people.forEach((person, row) => {
      // the name gets 58 parts of 100, and the department the rest.
      let { pen } = pageAt(index);
      pen.font = `600 11px ${fonts.body}`;
      const name = wrap(pen, person.name, COLUMN * 0.58 - 12);
      pen.font = `400 10px ${fonts.body}`;
      const detail = wrap(pen, person.detail, COLUMN * 0.42 - 12);
      const height = Math.max(name.length * 15, detail.length * 12) + 6;
      // a row is never cut in half. the title repeats on the next page.
      if (y + height > BOTTOM) {
        index++;
        heading(30);
        pen = pageAt(index).pen;
      }
      // every second row has a light tint.
      if (row % 2 === 1) box(pen, x, y, COLUMN, height, stripe);
      name.forEach((text, line) => write(pen, text, x + 6, y + 14 + line * 15, `600 11px ${fonts.body}`, "#0b1020"));
      detail.forEach((text, line) => write(pen, text, x + COLUMN - 6, y + 14 + line * 12, `400 10px ${fonts.body}`, "#8b93ad", "right"));
      y += height;
    });
    return { index, y };
  }

  const present = column(SIDE, "Present", "#0f9d67", "#f3fbf7", data.people.filter((person) => person.attended === true));
  const absent = column(SIDE + COLUMN + GAP, "Absent", "#d93636", "#fdf4f4", data.people.filter((person) => person.attended === false));

  // the "not marked" line appears only when some people have no mark.
  const unmarked = data.people.filter((person) => person.attended === null);
  if (unmarked.length) {
    // it starts below whichever list ended last.
    const last = present.index > absent.index || (present.index === absent.index && present.y > absent.y) ? present : absent;
    let index = last.index;
    let y = last.y + 24;
    pageAt(index).pen.font = `400 11px ${fonts.body}`;
    const text = `Not marked (${unmarked.length}): ${unmarked.map((person) => person.name).join(", ")}`;
    for (const line of wrap(pageAt(index).pen, text, WIDTH - SIDE * 2)) {
      if (y > BOTTOM) {
        index++;
        y = 40;
      }
      write(pageAt(index).pen, line, SIDE, y, `400 11px ${fonts.body}`, "#5b6280");
      y += 16;
    }
  }

  // the footer is the same on every page.
  pages.forEach(({ pen }, number) => {
    box(pen, SIDE, HEIGHT - 46, WIDTH - SIDE * 2, 1, "#e3e6f0");
    write(pen, `StudyCircle · Attendance report · Session ${data.sessionId}`, SIDE, HEIGHT - 28, `400 10px ${fonts.body}`, "#8b93ad");
    // a very long group name is squeezed to stay on its half of the line.
    pen.textAlign = "right";
    const right = pages.length > 1 ? `Page ${number + 1} of ${pages.length}` : data.groupTitle;
    pen.fillText(right, WIDTH - SIDE, HEIGHT - 28, 340);
  });

  return pages.map((page) => page.canvas);
}
