"use client";

// borrows react's tools for memory and for running code after the screen is drawn.
import { useEffect, useState } from "react";
// borrows the shared button look and the shared loading and error cards.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the drawings on the buttons.
import { DocumentIcon, SelectManyIcon, SheetIcon, CheckIcon } from "@/components/ui/icons";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
// borrows the shared tick box.
import { TickBox } from "@/components/ui/tick-box";
// borrows the report makers.
import { downloadExcel, downloadPdf } from "@/lib/session-report";
import type { TimeFormat } from "@/lib/session-time";
// borrows the session calls.
import { getSession, getSessionErrorText, listMembers, saveAttendance } from "@/lib/sessions";
// borrows the shapes. "import type" loads no running code.
import type { GroupMember } from "@/types/group";
import type { SessionDetails } from "@/types/session";

type Data =
  | { status: "loading" }
  | { status: "ready"; session: SessionDetails; members: GroupMember[] }
  | { status: "error"; message: string };

type AttendancePanelProps = {
  sessionId: number;
  groupId: number;
  // an archived group can export, but cannot change marks.
  isArchived: boolean;
  timeFormat: TimeFormat;
  // runs after a failed save, so the list can catch up with the server.
  onFailed: (error: unknown) => void;
};

/** the leader's attendance record of one completed session, with the report buttons. */
export function AttendancePanel({ sessionId, groupId, isArchived, timeFormat, onFailed }: AttendancePanelProps) {
  const [data, setData] = useState<Data>({ status: "loading" });
  // the ids of the people ticked as "came".
  const [came, setCame] = useState<number[]>([]);
  // true when the ticks differ from what is saved.
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // true while the pdf is being drawn.
  const [isMakingPdf, setIsMakingPdf] = useState(false);
  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  // loads the session and the members together.
  useEffect(() => {
    // stops a late reply from changing a closed panel.
    let ignore = false;
    Promise.all([getSession(sessionId), listMembers(groupId)])
      .then(([session, members]) => {
        if (ignore) return;
        setData({ status: "ready", session, members });
        setCame(session.attendees.filter((person) => person.attended === true).map((person) => person.user_id));
      })
      .catch((error: unknown) => {
        if (!ignore) setData({ status: "error", message: getSessionErrorText(error) });
      });
    return () => {
      ignore = true;
    };
  }, [sessionId, groupId, attempt]);

  if (data.status === "loading") return <LoadingState label="Loading the attendance..." />;
  if (data.status === "error") {
    return (
      <ErrorState title="Could not load the attendance" message={data.message}
        onRetry={() => {
          setData({ status: "loading" });
          setAttempt((value) => value + 1);
        }} />
    );
  }

  const { session, members } = data;
  const marks = new Map(session.attendees.map((person) => [person.user_id, person.attended]));
  // true when at least one mark is saved. a report of nothing would be useless.
  const hasMarks = session.attendees.some((person) => person.attended !== null);

  // ticks or unticks one person.
  function toggle(userId: number, isOn: boolean) {
    setCame((current) => (isOn ? [...current, userId] : current.filter((id) => id !== userId)));
    setIsDirty(true);
    setNotice(null);
  }

  // sends one line for every member. an unticked person is saved as "did not come".
  async function save() {
    setIsSaving(true);
    setNotice(null);
    try {
      await saveAttendance(sessionId, members.map((member) => ({ user_id: member.user_id, attended: came.includes(member.user_id) })));
      // loads the saved marks again, so the report matches the server.
      const fresh = await getSession(sessionId);
      setData({ status: "ready", session: fresh, members });
      setIsDirty(false);
      setNotice({ good: true, text: "Attendance saved." });
    } catch (error) {
      setNotice({ good: false, text: getSessionErrorText(error) });
      onFailed(error);
    }
    setIsSaving(false);
  }

  // draws the pdf and downloads it. a failure shows a message.
  async function savePdf(details: SessionDetails, people: GroupMember[]) {
    setIsMakingPdf(true);
    setNotice(null);
    try {
      await downloadPdf(details, people, timeFormat);
    } catch {
      setNotice({ good: false, text: "The PDF could not be made. Please try again." });
    }
    setIsMakingPdf(false);
  }

  // the report buttons wait until the ticks are saved.
  const canExport = hasMarks && !isDirty && !isSaving;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-background/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          Attendance: {came.length} of {members.length} present
        </p>
        {!isArchived && (
          <button type="button" disabled={isSaving} className={flatButtonStyles({ variant: "outline", size: "sm" })}
            onClick={() => {
              setCame(members.map((member) => member.user_id));
              setIsDirty(true);
              setNotice(null);
            }}>
            <SelectManyIcon className="h-4 w-4 text-primary" />
            Select all
          </button>
        )}
      </div>

      <ul className="flex flex-col gap-2">
        {members.map((member) => {
          const isPresent = came.includes(member.user_id);
          return (
            <li key={member.user_id}>
              {/* the whole row is the label, so a tap anywhere on it changes the tick.
                  "has-checked:" colours the row while the box inside it is ticked. */}
              <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-line bg-background/60 px-3 py-2 text-sm transition hover:border-primary/60 has-checked:border-primary has-checked:bg-primary/10">
                <TickBox checked={isPresent} disabled={isArchived || isSaving}
                  onChange={(event) => toggle(member.user_id, event.target.checked)} />
                <span className="min-w-0 flex-1 wrap-break-word">{member.name}</span>
                {/* before the first save, a reply "I will attend" helps the leader remember. */}
                {!hasMarks && marks.has(member.user_id) && (
                  <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-xs text-muted">Said yes</span>
                )}
                {/* the word changes with the tick, so the meaning does not depend on colour. */}
                <span className={`w-14 shrink-0 text-right text-xs font-semibold ${isPresent ? "text-accent" : "text-muted"}`}>
                  {isPresent ? "Present" : "Absent"}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {notice && (
        <p role={notice.good ? "status" : "alert"} className={`text-sm ${notice.good ? "text-accent" : "text-danger"}`}>
          {notice.text}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {!isArchived && (
          <button type="button" onClick={save} disabled={isSaving} className={flatButtonStyles({ size: "sm" })}>
            <CheckIcon className="h-4 w-4" />
            {isSaving ? "Saving..." : "Save attendance"}
          </button>
        )}
        <button type="button" disabled={!canExport} className={flatButtonStyles({ variant: "outline", size: "sm" })}
          onClick={() => downloadExcel(session, members, timeFormat)}>
          <SheetIcon className="h-4 w-4 text-emerald-400" />
          Download Excel
        </button>
        <button type="button" disabled={!canExport || isMakingPdf} className={flatButtonStyles({ variant: "outline", size: "sm" })}
          onClick={() => savePdf(session, members)}>
          <DocumentIcon className="h-4 w-4 text-danger" />
          {isMakingPdf ? "Making PDF..." : "Download PDF"}
        </button>
      </div>
      {!canExport && <p className="text-xs text-muted">Save the attendance first to export the report.</p>}
    </div>
  );
}
