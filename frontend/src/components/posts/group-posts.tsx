// "use client" must be the very first line. this tab loads data with the login cookie of the browser.
"use client";

// borrows react's tools. useEffectEvent makes a function that an effect can call without restarting,
// and useRef keeps a link to a box on screen.
import { useEffect, useEffectEvent, useRef, useState } from "react";
// borrows the square icon box of the group page, and the study hub colors.
import { IconBox } from "@/components/groups/group-panel";
import { STAT_COLORS, tint, TopStrip, HubIcon } from "@/components/dashboard/hub-look";
// borrows the card and the writing box of this tab.
import { PostCard } from "@/components/posts/post-card";
import { PostForm } from "@/components/posts/post-form";
// borrows the shared button look, states, and page numbers.
import { flatButtonStyles } from "@/components/ui/button-styles";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { Pagination } from "@/components/ui/pagination";
// borrows the check that runs when the person returns to the browser tab.
import { useRefreshOnReturn } from "@/hooks/use-refresh-on-return";
// borrows the saved 12 or 24 hour choice.
import { useTimeFormat } from "@/hooks/use-time-format";
// borrows the status number of a failed call.
import { getErrorStatus } from "@/lib/api-error";
// borrows all calls about posts.
import * as posts from "@/lib/posts";
// borrows the shapes. "import type" loads no running code.
import type { PageMeta } from "@/types/group";
import type { GroupPost } from "@/types/post";
// borrows the small drawings of the buttons.
import { PlusSignIcon } from "@/components/ui/icons";

// the saved answer of one list request. "page" says which page it belongs to.
type Result =
  | { page: number; status: "ready"; list: GroupPost[]; meta: PageMeta }
  | { page: number; status: "error"; message: string };

// the props of the tab.
type GroupPostsProps = {
  groupId: number;
  isLeader: boolean;
  isArchived: boolean;
  membersCanPost: boolean;
  // runs after the leader flips the switch.
  onSwitched: (value: boolean) => void;
  // runs when this person is not a member any more.
  onLost: () => void;
  // runs when the role or the group may have changed.
  onGroupChanged: () => void;
};

/**
 * the whole "posts" tab: the switch, the writing box, the list, and the page numbers.
 */
export function GroupPosts({ groupId, isLeader, isArchived, membersCanPost, onSwitched, onLost, onGroupChanged }: GroupPostsProps) {
  const [timeFormat] = useTimeFormat();
  // the open page of the list.
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  // a number that grows on each reload, so the loading effect runs again.
  const [attempt, setAttempt] = useState(0);
  // the green or red message. "postId" is set when it belongs below one post.
  const [notice, setNotice] = useState<{ good: boolean; text: string; postId?: number } | null>(null);
  // points at the whole tab, to scroll back to its first post.
  const tabRef = useRef<HTMLDivElement>(null);
  // "new" opens an empty box, a post opens the edit box, and null closes it.
  const [editing, setEditing] = useState<GroupPost | "new" | null>(null);
  // the id of the post being pinned or deleted, or "switch" for the leader's switch.
  const [busy, setBusy] = useState<number | "switch" | null>(null);
  // the current moment, used to write "today" and "tomorrow".
  const [now, setNow] = useState(() => new Date());

  // lets the loading effect call "onLost" without starting again when that function changes.
  const reportLost = useEffectEvent(() => onLost());

  // moves "now" forward every minute, so the "ago" words stay right without a refresh.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    // this cleanup stops the timer when the tab closes.
    return () => window.clearInterval(timer);
  }, []);

  // loads the list when the group, the page, or "attempt" changes.
  useEffect(() => {
    // turns true when the page or the tab changes, so a late reply is ignored.
    let ignore = false;
    posts
      .listPosts(groupId, page)
      .then((reply) => {
        if (ignore) return;
        // deleting the last post of a page leaves it empty, so the list steps back.
        if (reply.data.length === 0 && page > 1) {
          setPage(Math.max(1, reply.meta.total_pages));
          return;
        }
        setNow(new Date());
        setResult({ page, status: "ready", list: reply.data, meta: reply.meta });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        // safety: a 404 means this person is no longer a member, so the tab closes at once.
        if (getErrorStatus(error) === 404) {
          reportLost();
          return;
        }
        // a failed quiet reload keeps the old list on screen.
        setResult((old) =>
          old?.page === page && old.status === "ready" ? old : { page, status: "error", message: posts.getPostErrorText(error) },
        );
      });
    return () => {
      ignore = true;
    };
  }, [groupId, page, attempt]);

  // asks for the list again.
  function refresh() {
    setAttempt((value) => value + 1);
  }

  useRefreshOnReturn(refresh);

  // shows a red message, and reloads when the post or the rights may have changed.
  function handleFailed(error: unknown, postId?: number) {
    setNotice({ good: false, text: posts.getPostErrorText(error), postId });
    const status = getErrorStatus(error);
    // 403: not allowed. 404: already gone. 409: pin limit or archived group.
    if (status === 403 || status === 404 || status === 409) {
      onGroupChanged();
      refresh();
    }
  }

  // runs one pin, unpin, or delete call, and then reloads the list.
  async function run(id: number, action: () => Promise<void>, message: string, goToFirstPage = false) {
    setBusy(id);
    setNotice(null);
    try {
      await action();
      // a newly pinned post moves to the top, so page one is opened to show it.
      if (goToFirstPage) setPage(1);
      // the success message shows at the top of the tab, so the screen moves there.
      tabRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      setNotice({ good: true, text: message });
      refresh();
    } catch (error) {
      // a failed pin, unpin, or delete shows its reason below the same post.
      handleFailed(error, id);
    } finally {
      setBusy(null);
    }
  }

  // sends the writing box. an error goes back to the box, which shows it.
  async function handleSubmit(body: posts.PostBody) {
    const wasNew = editing === "new";
    try {
      if (editing === "new" || editing === null) await posts.createPost(groupId, body);
      else await posts.updatePost(editing.id, body);
    } catch (error) {
      // 403 and 409 mean the rights changed, so the group is loaded again. the words stay in the box.
      const status = getErrorStatus(error);
      if (status === 403 || status === 404 || status === 409) {
        onGroupChanged();
        refresh();
      }
      throw error;
    }
    setEditing(null);
    if (wasNew) setPage(1);
    setNotice({ good: true, text: wasNew ? "The post was published." : "The post was changed." });
    refresh();
  }

  // flips the "members can post" switch.
  async function handleSwitch() {
    const value = !membersCanPost;
    setBusy("switch");
    setNotice(null);
    try {
      await posts.setMembersCanPost(groupId, value);
      onSwitched(value);
    } catch (error) {
      handleFailed(error);
    } finally {
      setBusy(null);
    }
  }

  // only the answer of the open page is used. anything else counts as "still loading".
  const current = result?.page === page ? result : null;
  // safety: these only choose what to show. the server checks every action again.
  const canWrite = !isArchived && (isLeader || membersCanPost);
  const isEmpty = current?.status === "ready" && current.meta.total === 0;

  // true when the message belongs to a post that is on screen.
  const isUnderPost = current?.status === "ready" && current.list.some((post) => post.id === notice?.postId);
  // the message box. it is built once and placed either at the top or below one post.
  const message = notice && (
    <p role={notice.good ? "status" : "alert"}
      className={`rounded-xl border px-4 py-3 text-sm wrap-break-word ${
        notice.good ? "border-accent/40 bg-accent/10 text-accent" : "border-danger/40 bg-danger/5 text-danger"
      }`}>
      {notice.text}
    </p>
  );

  // opens an empty writing box.
  function openNew() {
    setNotice(null);
    setEditing("new");
  }

  return (
    // "scroll-mt-4" leaves a small gap above the tab after scrolling to it.
    <div ref={tabRef} className="flex scroll-mt-4 flex-col gap-4">
      {isArchived && (
        <p className="rounded-2xl border border-line bg-surface/70 px-5 py-3.5 text-sm text-muted">
          This group is archived. Posts can be read, but not changed.
        </p>
      )}

      {/* the top card: what this tab is, who may write, and the "new post" button. */}
      <div style={tint(STAT_COLORS.violet)}
        className="relative overflow-hidden rounded-xl border border-[rgba(var(--c),0.35)] bg-surface bg-[radial-gradient(120%_140%_at_100%_0%,rgba(var(--c),0.16),transparent_60%)]">
        <TopStrip />
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <IconBox color={STAT_COLORS.violet} icon="book" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold">
                Posts
                {/* the number shows after the list has arrived. */}
                {current?.status === "ready" && <span className="ml-2 text-sm font-normal text-muted">{current.meta.total}</span>}
              </h2>
              <p className="text-xs text-muted">
                {isArchived ? "Old posts of an archived group."
                  : membersCanPost ? "Every member can write a post." : "Only the leader can write posts."}
              </p>
            </div>
          </div>
          {/* the button hides while the box is open, and on an empty list, which has its own button. */}
          {canWrite && editing === null && !isEmpty && (
            <button type="button" onClick={openNew} className={flatButtonStyles({ size: "sm" })}>
              <HubIcon name="plus" className="h-4 w-4" />
              New post
            </button>
          )}
        </div>

        {/* the leader's switch. */}
        {isLeader && !isArchived && (
          <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3">
            <p id="members-can-post-label" className="text-sm font-semibold">Members can post</p>
            {/* "role=switch" tells a screen reader that this button is on or off. */}
            <button type="button" role="switch" aria-checked={membersCanPost} aria-labelledby="members-can-post-label"
              disabled={busy === "switch"} onClick={handleSwitch}
              className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 ${membersCanPost ? "bg-primary" : "bg-line"}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${membersCanPost ? "left-5.5" : "left-0.5"}`} />
            </button>
          </div>
        )}
      </div>

      {/* the box stays open even if posting was just turned off, so typed words are not lost. */}
      {editing === "new" && !isArchived && (
        <PostForm post={null} willNotify={isLeader} onSubmit={handleSubmit} onCancel={() => setEditing(null)} />
      )}

      {/* a message about a post that is no longer on screen also shows here. */}
      {notice && !isUnderPost && message}

      {!current && <LoadingState label="Loading the posts..." />}

      {current?.status === "error" && (
        <ErrorState title="Could not load the posts" message={current.message}
          onRetry={() => {
            setResult(null);
            refresh();
          }} />
      )}

      {isEmpty && editing === null && (
        <EmptyState title="No posts yet"
          message={canWrite ? "Share a plan, a question, or a note with the group." : "Nothing has been posted in this group."}
          action={canWrite ? { icon: <PlusSignIcon className="h-4.5 w-4.5" />, label: "New post", onClick: openNew } : undefined} />
      )}

      {current?.status === "ready" && current.list.length > 0 && (
        <ul aria-label="Group posts" className="flex flex-col gap-3">
          {current.list.map((post) => (
            <li key={post.id} className="flex flex-col gap-2">
              {/* while a post is edited, the box takes the place of its card. */}
              {editing !== null && editing !== "new" && editing.id === post.id ? (
                <PostForm post={editing} willNotify={false} onSubmit={handleSubmit} onCancel={() => setEditing(null)} />
              ) : (
                <PostCard post={post} now={now} timeFormat={timeFormat} canPin={isLeader && !isArchived} isBusy={busy === post.id}
                  onTogglePin={() =>
                    run(post.id, () => posts.setPinned(post.id, !post.is_pinned),
                      post.is_pinned ? "The post was unpinned." : "The post was pinned.", !post.is_pinned)
                  }
                  onEdit={() => {
                    setNotice(null);
                    setEditing(post);
                  }}
                  onDelete={() => run(post.id, () => posts.deletePost(post.id), "The post was deleted.")} />
              )}
              {notice?.postId === post.id && message}
            </li>
          ))}
        </ul>
      )}

      {current?.status === "ready" && (
        <Pagination page={page} totalPages={current.meta.total_pages} label="Post pages"
          onChange={(next) => {
            setNotice(null);
            setEditing(null);
            setPage(next);
          }} />
      )}
    </div>
  );
}
