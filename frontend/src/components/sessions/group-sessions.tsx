"use client";

// borrows react's tools. useEffectEvent makes a function an effect can call without restarting.
import { useEffect, useEffectEvent, useState } from "react";
// useSearchParams reads the "?session=40" part of the address.
import { useSearchParams } from "next/navigation";
// borrows the pieces of this tab.
import { SessionCard } from "@/components/sessions/session-card";
import { SessionForm } from "@/components/sessions/session-form";
// borrows the shared button look, states, and page numbers.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small line drawings, for the plain plus sign.
import { HubIcon } from "@/components/dashboard/hub-look";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Pagination } from "@/components/ui/pagination";
// borrows the check that runs when the person returns to the browser tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the saved 12 or 24 hour choice.
import { useTimeFormat } from "@/hooks/use-time-format";
import { getErrorStatus } from "@/lib/api-error";
// borrows the session calls.
import * as sessions from "@/lib/sessions";
// borrows the shapes. "import type" loads no running code.
import type { GroupMode, PageMeta } from "@/types/group";
import type { SessionWhen, StudySession } from "@/types/session";

// the saved answer of one list request. "key" says which list and page it belongs to.
type Result =
  | { key: string; status: "ready"; list: StudySession[]; meta: PageMeta }
  | { key: string; status: "error"; message: string };

type GroupSessionsProps = {
  groupId: number;
  groupMode: GroupMode;
  isLeader: boolean;
  isArchived: boolean;
  when: SessionWhen;
  onWhenChange: (when: SessionWhen) => void;
  onLost: () => void;
  onGroupChanged: () => void;
};

/** the whole "Sessions" tab. */
export function GroupSessions({ groupId, groupMode, isLeader, isArchived, when, onWhenChange, onLost, onGroupChanged }: GroupSessionsProps) {
  const [timeFormat, setTimeFormat] = useTimeFormat();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);
  // "new" opens an empty form, a session opens the edit form, and null closes it.
  const [editing, setEditing] = useState<StudySession | "new" | null>(null);
  // the current moment, kept in memory so drawing the page stays predictable.
  const [now, setNow] = useState(() => new Date());

  // the session that a notification points to. anything that is not a plain number is ignored.
  const targetText = useSearchParams().get("session") ?? "";
  const targetId = /^[1-9][0-9]{0,9}$/.test(targetText) ? Number(targetText) : null;
  // where that session is listed, until the page is moved there.
  const [jump, setJump] = useState<{ when: SessionWhen; page: number } | null>(null);
  // the session with the bright frame.
  const [highlightId, setHighlightId] = useState<number | null>(null);

  // the page moves only after the right list (upcoming or past) is open.
  if (jump && jump.when === when) {
    setJump(null);
    setPage(jump.page);
  }

  // runs after the search for the session. changing the list also removes "session=" from the address.
  const showTarget = useEffectEvent((id: number, place: { when: SessionWhen; page: number } | null) => {
    if (place) {
      setHighlightId(id);
      setJump(place);
      onWhenChange(place.when);
    } else {
      setNotice({ good: false, text: "That session could not be found. It may have been removed." });
      onWhenChange(when);
    }
  });

  // searches for the session named in the address.
  useEffect(() => {
    if (targetId === null) return;
    let ignore = false;
    sessions
      .findSessionPlace(groupId, targetId)
      .then((place) => {
        if (!ignore) showTarget(targetId, place);
      })
      .catch(() => {
        if (!ignore) showTarget(targetId, null);
      });
    return () => {
      ignore = true;
    };
  }, [groupId, targetId]);

  const key = `${when}-${page}`;
  const reportLost = useEffectEvent(() => onLost());

  // moves "now" forward every 30 seconds, so buttons change when a session starts.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // loads the list when the group, the list, the page, or "attempt" changes.
  useEffect(() => {
    let ignore = false;
    sessions
      .listSessions(groupId, when, page)
      .then((reply) => {
        if (ignore) return;
        // an empty page after the last one steps back.
        if (reply.data.length === 0 && page > 1) {
          setPage(Math.max(1, reply.meta.total_pages));
          return;
        }
        setNow(new Date());
        setResult({ key: `${when}-${page}`, status: "ready", list: reply.data, meta: reply.meta });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // safety: a 404 means this person is no longer a member, so the tab closes.
        if (getErrorStatus(error) === 404) {
          reportLost();
          return;
        }
        // a failed refresh keeps the old list on screen.
        setResult((old) =>
          old?.key === `${when}-${page}` && old.status === "ready"
            ? old
            : { key: `${when}-${page}`, status: "error", message: sessions.getSessionErrorText(error) },
        );
      });
    return () => {
      ignore = true;
    };
  }, [groupId, when, page, attempt]);

  function refresh() {
    setAttempt((value) => value + 1);
  }

  useRefreshOnReturn(refresh);

  // the list that is loaded now, or "" while loading.
  const loadedKey = result?.key === key && result.status === "ready" ? key : "";

  // scrolls to the marked session once its list is on screen.
  useEffect(() => {
    if (highlightId === null || !loadedKey) return;
    document.getElementById(`session-${highlightId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlightId, loadedKey]);

  // runs after a good action.
  function handleChanged(message: string) {
    setNotice({ good: true, text: message });
    refresh();
  }

  // runs after a failed action.
  function handleFailed(error: unknown) {
    setNotice({ good: false, text: sessions.getSessionErrorText(error) });
    const status = getErrorStatus(error);
    // the role or the group may have changed, so both are loaded again.
    if (status === 403 || status === 404 || status === 409) {
      onGroupChanged();
      refresh();
    }
  }

  // sends the form. an error goes back to the form, which shows it.
  async function handleSubmit(body: sessions.SessionBody) {
    try {
      if (editing === "new" || editing === null) await sessions.createSession(groupId, body);
      else await sessions.updateSession(editing.id, body);
    } catch (error) {
      const status = getErrorStatus(error);
      if (status === 403 || status === 404 || status === 409) {
        setEditing(null);
        handleFailed(error);
        return;
      }
      throw error;
    }
    const wasNew = editing === "new";
    setEditing(null);
    if (wasNew) {
      // a new session is always in the future, so the upcoming list opens.
      setPage(1);
      onWhenChange("upcoming");
    }
    handleChanged(wasNew ? "The session was created." : "The session was changed.");
  }

  const current = result?.key === key ? result : null;
  const isLeaderActive = isLeader && !isArchived;

  // the look of the small two-way switches.
  const choice = (isOn: boolean) =>
    `h-9 rounded-lg border px-3 text-sm font-semibold transition ${
      isOn ? "border-accent/40 bg-accent/10 text-accent" : "border-line bg-surface/60 text-muted hover:border-primary hover:text-foreground"
    }`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4">
          <div role="group" aria-label="Which sessions" className="flex gap-1">
            {(["upcoming", "past"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={when === value} className={choice(when === value)}
                onClick={() => {
                  setPage(1);
                  setNotice(null);
                  setHighlightId(null);
                  onWhenChange(value);
                }}>
                {value === "upcoming" ? "Upcoming" : "Past"}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Time format" className="flex gap-1">
            {(["12", "24"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={timeFormat === value} className={choice(timeFormat === value)}
                onClick={() => setTimeFormat(value)}>
                {value}-hour
              </button>
            ))}
          </div>
        </div>
        {isLeaderActive && (
          <button type="button" onClick={() => setEditing("new")} className={flatButtonStyles({ size: "sm" })}>
            <HubIcon name="plus" className="h-4 w-4" />
            New session
          </button>
        )}
      </div>

      {isArchived && (
        <p className="rounded-2xl border border-line bg-surface/70 px-4 py-3 text-sm text-muted">
          This group is archived. Sessions can be read, but not changed.
        </p>
      )}

      {editing && isLeaderActive && (
        <SessionForm
          // a new key gives a fresh form when another session is picked.
          key={editing === "new" ? "new" : editing.id}
          session={editing === "new" ? null : editing}
          defaultMode={groupMode}
          timeFormat={timeFormat}
          onSubmit={handleSubmit}
          onCancel={() => setEditing(null)}
        />
      )}

      {notice && (
        <p role={notice.good ? "status" : "alert"}
          className={`rounded-xl border px-4 py-3 text-sm wrap-break-word ${
            notice.good ? "border-accent/40 bg-accent/10 text-accent" : "border-danger/40 bg-danger/5 text-danger"
          }`}>
          {notice.text}
        </p>
      )}

      {!current && <LoadingState label="Loading the sessions..." />}

      {current?.status === "error" && (
        <ErrorState title="Could not load the sessions" message={current.message}
          onRetry={() => {
            setResult(null);
            refresh();
          }} />
      )}

      {current?.status === "ready" && current.meta.total === 0 && (
        <EmptyState title="No sessions yet"
          message={when === "upcoming" ? "No coming session is planned." : "No session has ended yet."} />
      )}

      {current?.status === "ready" && current.list.length > 0 && (
        <ul aria-label="Study sessions" className="flex flex-col gap-4">
          {current.list.map((session, index) => (
            <li key={session.id} id={`session-${session.id}`}
              className={highlightId === session.id ? "rounded-xl ring-2 ring-accent ring-offset-4 ring-offset-background" : undefined}>
              <SessionCard session={session} now={now} timeFormat={timeFormat} isLeader={isLeader} isArchived={isArchived}
                isFirst={index === 0} isLast={index === current.list.length - 1}
                onEdit={() => {
                  setNotice(null);
                  setEditing(session);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onChanged={handleChanged} onFailed={handleFailed} />
            </li>
          ))}
        </ul>
      )}

      {current?.status === "ready" && (
        <Pagination page={page} totalPages={current.meta.total_pages} label="Session pages"
          onChange={(next) => {
            setNotice(null);
            setPage(next);
          }} />
      )}
    </div>
  );
}
