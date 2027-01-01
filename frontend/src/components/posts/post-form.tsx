// "use client" must be the very first line. the form reacts to typing, so it runs in the browser.
"use client";

// useState remembers a value between draws. "FormEvent" is the type of a form being sent.
import { useState, type FormEvent } from "react";
// borrows the shared button look and the shared text boxes.
import { flatButtonStyles } from "@/components/ui/button-styles";
import { FormField, TextAreaField } from "@/components/ui/form-field";
// borrows the paper plane picture and the tick picture.
import { CheckIcon, CloseIcon, SendIcon } from "@/components/ui/icons";
// borrows the helpers that read a failed call.
import { getErrorStatus, getFieldErrors, type FieldErrors } from "@/lib/api-error";
// borrows the limits and the error sentences of posts.
import * as posts from "@/lib/posts";
// borrows the shape of a post.
import type { GroupPost } from "@/types/post";

// the props of the form. "post" is null for a new post.
type PostFormProps = {
  post: GroupPost | null;
  // true for the leader, because a new post by the leader notifies all members.
  willNotify: boolean;
  onSubmit: (body: posts.PostBody) => Promise<void>;
  onCancel: () => void;
};

/**
 * the box for writing a new post or changing an old one.
 */
export function PostForm({ post, willNotify, onSubmit, onCancel }: PostFormProps) {
  // one piece of memory for each box. an edit starts with the old words.
  const [title, setTitle] = useState(post?.title ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  // messages under single boxes.
  const [errors, setErrors] = useState<FieldErrors>({});
  // one message about the whole form.
  const [problem, setProblem] = useState("");
  // true while the server is answering, to stop a double post.
  const [isSaving, setIsSaving] = useState(false);

  // runs when the form is sent.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    setErrors({});
    setProblem("");
    // spaces alone do not count as a message.
    if (!body.trim()) {
      setErrors({ body: ["Write a message"] });
      return;
    }
    // an edit with the same words has nothing to save.
    if (post && title.trim() === (post.title ?? "") && body.trim() === post.body) {
      setProblem("No changes yet.");
      return;
    }

    setIsSaving(true);
    try {
      // an empty title is sent as null, which means "no title".
      await onSubmit({ title: title.trim() || null, body: body.trim() });
    } catch (error) {
      // the form stays open, so the typed words are not lost.
      const fields = getFieldErrors(error);
      setErrors(fields);
      const isFieldError = getErrorStatus(error) === 400 && Object.keys(fields).length > 0;
      setProblem(isFieldError ? "Please check the marked boxes." : posts.getPostErrorText(error));
      setIsSaving(false);
    }
  }

  return (
    // "noValidate" turns off the browser's own popups, so messages look like the rest of the app.
    <form onSubmit={handleSubmit} noValidate aria-label={post ? "Edit post" : "New post"}
      className="flex flex-col gap-4 rounded-xl border border-primary/50 bg-surface bg-[radial-gradient(120%_140%_at_100%_0%,rgba(139,92,246,0.12),transparent_60%)] p-5">
      <h3 className="font-display text-base font-semibold">{post ? "Edit post" : "New post"}</h3>
      {/* only one writing box is open at a time, so these ids stay unique. */}
      <FormField id="post-title" label="Title" optional value={title} maxLength={posts.TITLE_MAX} errors={errors.title}
        onChange={(event) => setTitle(event.target.value)} />
      <TextAreaField id="post-body" label="Message" rows={5} value={body} maxLength={posts.BODY_MAX} errors={errors.body}
        onChange={(event) => setBody(event.target.value)} />

      {!post && willNotify && <p className="text-xs text-muted">All members will get a notification.</p>}
      {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}

      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={isSaving} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
          <CloseIcon className="h-4 w-4 text-danger" />
          Cancel
        </button>
        <button type="submit" disabled={isSaving} className={flatButtonStyles({ size: "sm" })}>
          {/* a new post gets a paper plane, a change gets a tick. */}
          {post ? <CheckIcon className="h-4 w-4" /> : <SendIcon className="h-4 w-4" />}
          {isSaving ? "Saving..." : post ? "Save changes" : "Post"}
        </button>
      </div>
    </form>
  );
}
