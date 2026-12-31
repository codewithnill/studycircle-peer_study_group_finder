// "use client" must be the very first line. the form runs in the browser, because it reacts to typing and clicks.
"use client";

// borrows useState (remember a value), useRef (keep a value without redrawing), and the type of a form event.
import { useRef, useState, type FormEvent } from "react";
// borrows the next.js link, for the "log in" line.
import Link from "next/link";
// borrows the shared button classes.
import { buttonStyles, flatButtonStyles } from "@/components/ui/button-styles";
// borrows the shared text box and long text box.
import { FormField, TextAreaField } from "@/components/ui/form-field";
// borrows the small drawings of the result cards, the error box, and the account badge.
import { BackIcon, CheckIcon, ClockIcon, LockIcon, PencilIcon, RetryIcon, SendIcon, WarningIcon } from "@/components/ui/icons";
// borrows the small label, and the hook that tells if a text is cut with "...".
import { Tooltip } from "@/components/ui/tooltip";
import { useIsCut } from "@/hooks/use-is-cut";
// borrows the circle with the photo or two letters. one person has one color on every page.
import { PersonAvatar } from "@/components/profile/person-avatar";
// borrows the helpers that read an error reply.
import { getErrorMessage, getErrorStatus, getFieldErrors, type FieldErrors } from "@/lib/api-error";
// borrows the rules and the send function of the form.
import { CONTACT_LIMITS, EMPTY_CONTACT, sendContact, validateContact, type ContactValues } from "@/lib/contact";
// borrows the type of the logged-in person.
import type { CurrentUser } from "@/types/user";

// what the card shows: the form, the success card, or the "too many" card.
type View = "form" | "sent" | "limited";

// the look of the card: a violet border and a violet to blue tint.
const CARD_CLASSES =
  "rounded-2xl border border-primary/30 bg-linear-to-br from-primary-strong/25 via-surface to-electric/20 p-4 shadow-glow sm:p-7";

// the props: the logged-in student, or null for a visitor.
type ContactFormProps = { member: CurrentUser | null };

/**
 * the card with the contact form and its results.
 * a visitor types a name and an email. a student sees the account's name and email, which cannot be changed here.
 */
export function ContactForm({ member }: ContactFormProps) {
  const isMember = member !== null;
  // tells if the name or the email of a member is cut, so the full text can be shown in a label.
  const [nameRef, isNameCut] = useIsCut(member?.name ?? "");
  const [emailRef, isEmailCut] = useIsCut(member?.email ?? "");
  // the typed values. they stay after a failed send, so nothing is typed twice.
  const [values, setValues] = useState<ContactValues>(EMPTY_CONTACT);
  // the messages under the fields.
  const [errors, setErrors] = useState<FieldErrors>({});
  // the message of a failed send, or null.
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [view, setView] = useState<View>("form");
  // blocks a second send from a fast double click, before the screen has redrawn.
  const sendingRef = useRef(false);

  // saves one typed value and removes the old message of that field.
  function change(field: keyof ContactValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  // moves the cursor to the first wrong field, so keyboard and screen reader users find it.
  function focusFirstError(found: FieldErrors) {
    const first = ["name", "email", "subject", "message"].find((field) => found[field]);
    if (first) document.getElementById(`contact-${first}`)?.focus();
  }

  // checks the form, then sends it.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // stops the browser from reloading the page.
    event.preventDefault();
    if (sendingRef.current) return;

    const found = validateContact(values, isMember);
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) {
      focusFirstError(found);
      return;
    }

    sendingRef.current = true;
    setIsSending(true);
    try {
      await sendContact(values, isMember);
      setValues(EMPTY_CONTACT);
      setView("sent");
    } catch (error) {
      const status = getErrorStatus(error);
      if (status === 429) {
        setView("limited");
      } else if (status === 503) {
        // the server says only "something went wrong", so a clearer sentence is shown.
        setProblem("The email could not be sent. Please try again later.");
      } else {
        const fromServer = getFieldErrors(error);
        setErrors(fromServer);
        setProblem(Object.keys(fromServer).length > 0 ? null : getErrorMessage(error));
      }
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  }

  // the two result cards. role="status" makes a screen reader read them when they appear.
  if (view !== "form") {
    const sent = view === "sent";
    return (
      <div
        role="status"
        className={`${CARD_CLASSES} flex min-h-80 flex-col items-center justify-center gap-4 text-center`}
      >
        <span
          aria-hidden="true"
          className={`flex h-14 w-14 items-center justify-center rounded-full ring-4 ${
            sent ? "bg-accent/10 text-accent ring-accent/20" : "bg-primary/10 text-foreground ring-primary/30"
          }`}
        >
          {sent ? <CheckIcon className="h-7 w-7" /> : <ClockIcon className="h-7 w-7" />}
        </span>
        <h3 className="font-display text-xl font-semibold text-foreground">
          {sent ? "Message sent" : "Please wait a little"}
        </h3>
        <p className="max-w-sm text-sm text-muted">
          {sent
            ? "The team got it. The reply will come to your email."
            : "Too many messages were sent. Try again in a few minutes."}
        </p>
        <button type="button" onClick={() => setView("form")} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
          {/* a pencil for writing again, and the back arrow for going back. */}
          {sent ? <PencilIcon className="h-4 w-4 text-accent" /> : <BackIcon className="h-4 w-4 text-accent" />}
          {sent ? "Write another message" : "Back to the form"}
        </button>
      </div>
    );
  }

  return (
    // noValidate turns off the browser's own pop-up checks, so the messages look like the rest of the site.
    <form noValidate onSubmit={handleSubmit} className={`${CARD_CLASSES} flex flex-col gap-4`}>
      {problem && (
        <div role="alert" className="flex gap-3 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          <WarningIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Message not sent</p>
            <p>{problem}</p>
          </div>
        </div>
      )}

      {member ? (
        // the account box. safety: it is only a picture of the account. the server reads the real values from the login.
        <div className="flex items-center gap-3 rounded-xl border border-line bg-background/60 px-4 py-3">
          <PersonAvatar userId={member.id} name={member.name} className="h-11 w-11 text-sm" />
          {/* min-w-0 lets a long name or email be cut with "..." */}
          <div className="min-w-0 flex-1">
            {/* the label opens only when the text is cut. */}
            <Tooltip label={isNameCut ? member.name : null} className="block">
              <p ref={nameRef} className="truncate font-display font-semibold text-foreground">{member.name}</p>
            </Tooltip>
            <Tooltip label={isEmailCut ? member.email : null} className="block">
              <p ref={emailRef} className="truncate text-sm text-muted">{member.email}</p>
            </Tooltip>
          </div>
          {/* the badge says where the two values come from. on narrow phones only the lock is shown, to leave room. */}
          <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            <LockIcon className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only">From your account</span>
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <FormField
            id="contact-name"
            label="Your name"
            placeholder="Your full name"
            autoComplete="name"
            maxLength={CONTACT_LIMITS.name.max}
            value={values.name}
            onChange={(event) => change("name", event.target.value)}
            errors={errors.name}
          />
          <FormField
            id="contact-email"
            label="Your email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={values.email}
            onChange={(event) => change("email", event.target.value)}
            errors={errors.email}
          />
        </div>
      )}

      <FormField
        id="contact-subject"
        label="Subject"
        placeholder="What is this about?"
        maxLength={CONTACT_LIMITS.subject.max}
        value={values.subject}
        onChange={(event) => change("subject", event.target.value)}
        errors={errors.subject}
      />
      <TextAreaField
        id="contact-message"
        label="Message"
        placeholder="Write your message here"
        rows={6}
        maxLength={CONTACT_LIMITS.message.max}
        value={values.message}
        onChange={(event) => change("message", event.target.value)}
        errors={errors.message}
        errorIcon
      />

      {/* the honeypot. it is moved far off the screen and hidden from screen readers and the Tab key,
          so only a bot that fills every box writes in it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-fax">Fax</label>
        <input
          id="contact-fax"
          name="fax"
          tabIndex={-1}
          autoComplete="off"
          value={values.fax}
          onChange={(event) => change("fax", event.target.value)}
        />
      </div>

      <button type="submit" disabled={isSending} className={`${buttonStyles({ variant: "primary" })} w-full`}>
        {isSending && (
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
          />
        )}
        {/* the drawing before the words. while sending, the spinning circle takes its place. */}
        {!isSending && (problem ? <RetryIcon className="h-4 w-4" /> : <SendIcon className="h-4 w-4" />)}
        {isSending ? "Sending..." : problem ? "Try again" : "Send message"}
      </button>

      {!member && (
        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-accent hover:brightness-110">
            Log in
          </Link>
        </p>
      )}
    </form>
  );
}
