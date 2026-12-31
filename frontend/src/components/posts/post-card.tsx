// "use client" must be the very first line. the card reacts to clicks, so it runs in the browser.
"use client";

// useEffect runs code after a draw, useId makes a unique name,
// useRef keeps a link to a box on screen, and useState remembers a value between draws.
import { useEffect, useId, useRef, useState } from "react";
// borrows the name that opens a profile and shows a small card on hover.
import { StudentNameWithCard } from "@/components/admin/user-hover-card";
// borrows the three dots menu.
import { PostMenu } from "@/components/posts/post-menu";
// borrows the report popup, and the check that says who may report.
import { useCanReport } from "@/components/reports/report-button";
import { ReportDialog } from "@/components/reports/report-dialog";
// borrows the shared "are you sure?" box.
import { ConfirmBox } from "@/components/ui/confirm-box";
// borrows the circle of a person: the photo, or colored letters.
import { PersonAvatar } from "@/components/profile/person-avatar";
// borrows the date writer, which always shows bangladesh time.
import { formatSessionTime, type TimeFormat } from "@/lib/session-time";
// borrows the shape of a post.
import type { GroupPost } from "@/types/post";
// borrows a shared drawn icon, so the same sign looks the same everywhere.
import { ChevronDownIcon } from "@/components/ui/icons";

// one minute and one hour, in milliseconds (1000 is one second).
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

// writes how old a post is, such as "3 hours ago". after 24 hours it returns null, so nothing is added.
function formatAgo(isoTime: string, now: Date): string | null {
  const age = now.getTime() - new Date(isoTime).getTime();
  if (age >= 24 * HOUR_MS) return null;
  // this also covers a computer clock that runs a little behind the server.
  if (age < MINUTE_MS) return "just now";
  // under one hour the age is counted in minutes. "floor" drops the part that is not complete.
  const isMinutes = age < HOUR_MS;
  const count = Math.floor(age / (isMinutes ? MINUTE_MS : HOUR_MS));
  const unit = isMinutes ? "minute" : "hour";
  // adds "s" for every number except one.
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}

// the props of one card.
type PostCardProps = {
  post: GroupPost;
  now: Date;
  timeFormat: TimeFormat;
  // true when this person may pin posts.
  canPin: boolean;
  // true while a call for this post is running.
  isBusy: boolean;
  onTogglePin: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

/**
 * one post: the writer, the time, the text, and the menu.
 */
export function PostCard({ post, now, timeFormat, canPin, isBusy, onTogglePin, onEdit, onDelete }: PostCardProps) {
  // true after "view full" was pressed.
  const [isOpen, setIsOpen] = useState(false);
  // true when the three lines hide a part of the message.
  const [isCut, setIsCut] = useState(false);
  // true while the delete question is on screen.
  const [isAsking, setIsAsking] = useState(false);
  // true while the report popup is open.
  const [isReporting, setIsReporting] = useState(false);
  // false for the writer of this post and for the admin.
  const canReport = useCanReport(post.author.id);
  // points at the message, to measure it.
  const textRef = useRef<HTMLParagraphElement>(null);
  // a unique name that connects the button to the message.
  const textId = useId();

  // checks whether the message is taller than the three lines that show.
  useEffect(() => {
    const text = textRef.current;
    if (!text || isOpen) return;
    // a ResizeObserver tells when a box changes size, such as after turning a phone.
    const observer = new ResizeObserver(() => setIsCut(text.scrollHeight > text.clientHeight + 1));
    observer.observe(text);
    return () => observer.disconnect();
  }, [isOpen, post.body]);

  // the menu shows only when there is at least one allowed action.
  const hasMenu = canPin || post.can_edit || post.can_delete || canReport;
  // the "x hours ago" words, or null for an older post.
  const ago = formatAgo(post.created_at, now);

  return (
    // every post looks the same. a pinned one is marked by its "pinned" label.
    <article className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 transition hover:border-primary/50">
      <div className="flex items-start gap-3">
        <PersonAvatar userId={post.author.id} name={post.author.name} className="h-10 w-10 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <StudentNameWithCard id={post.author.id} name={post.author.name} className="min-w-0 wrap-anywhere transition hover:text-accent" onClick={() => {}} />
            {post.author_role === "leader" && (
              <span className="rounded-full border border-primary/50 bg-primary/15 px-2 py-0.5 text-xs">Leader</span>
            )}
            {post.is_pinned && (
              <span className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 text-xs text-accent">📌 Pinned</span>
            )}
          </p>
          <p className="text-xs text-muted">
            {formatSessionTime(post.created_at, now, timeFormat)}
            {ago && ` · ${ago}`}
          </p>
        </div>
        {hasMenu && (
          <PostMenu isPinned={post.is_pinned}
            // an action that is not allowed is left out, so its row does not show.
            onTogglePin={canPin && !isBusy ? onTogglePin : undefined}
            onEdit={post.can_edit ? onEdit : undefined}
            onDelete={post.can_delete ? () => setIsAsking(true) : undefined}
            onReport={canReport ? () => setIsReporting(true) : undefined} />
        )}
      </div>

      {/* safety: react shows this text as plain letters, so typed html or script never runs. */}
      {post.title && <h3 className="font-display text-base font-semibold wrap-anywhere">{post.title}</h3>}
      {/* "whitespace-pre-line" keeps the line breaks that the writer typed. */}
      <p ref={textRef} id={textId} className={`text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-foreground/80 ${isOpen ? "" : "line-clamp-3"}`}>
        {post.body}
      </p>
      {(isCut || isOpen) && (
        <button type="button" aria-expanded={isOpen} aria-controls={textId} onClick={() => setIsOpen((open) => !open)}
          className="flex min-h-9 items-center gap-1 self-start text-sm font-semibold text-accent hover:underline">
          {isOpen ? "Show less" : "Show more"}
          <ChevronDownIcon className={`h-4 w-4 ${isOpen ? "rotate-180" : ""}`} />
        </button>
      )}

      {isAsking && post.can_delete && (
        <ConfirmBox icon="trash" question="Delete this post?" detail="This cannot be undone."
          cancelLabel="No, keep it" confirmLabel="Yes, delete" busyLabel="Deleting..." isBusy={isBusy}
          onCancel={() => setIsAsking(false)}
          // the box closes first, so a failure line on the page is not hidden behind it.
          onConfirm={() => { setIsAsking(false); onDelete(); }} />
      )}

      {isReporting && <ReportDialog targetType="post" targetId={post.id} onClose={() => setIsReporting(false)} />}
    </article>
  );
}
