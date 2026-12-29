// "use client" must be the very first line. this part runs in the browser, because it depends on who is logged in.
"use client";

// borrows the hook that reads "who is logged in".
import { useAuth } from "@/hooks/use-auth";
// borrows the scroll reveal wrapper.
import { Reveal } from "@/components/ui/reveal";
// borrows the card with the form.
import { ContactForm } from "@/components/contact/contact-form";
// borrows the public team address.
import { TEAM_EMAIL } from "@/lib/contact";

/**
 * the "Contact us" section of the landing page. it helps a student who has a problem with finding or
 * managing a study group to reach the team. the admin does not see it.
 */
export function ContactSection() {
  const { status, user } = useAuth();
  const member = status === "logged-in" && user?.role === "student" ? user : null;

  // the admin is on the receiving side, so there is nothing to show.
  if (status === "logged-in" && user?.role === "admin") return null;

  return (
    // id="contact" is the target of the footer link. scroll-mt-28 keeps the title below the sticky header.
    <section id="contact" aria-labelledby="contact-title" className="mx-auto flex w-full max-w-3xl scroll-mt-28 flex-col gap-8">
      <Reveal>
        <div className="flex flex-col items-center gap-3 text-center">
          <h2 id="contact-title" className="font-display text-3xl font-bold tracking-tight text-foreground">
            Contact us
          </h2>
          <p className="max-w-lg text-muted">
            {member
              ? "Tell the team what is working and what is not."
              : "Questions before you sign up? Write to the team."}
          </p>
        </div>
      </Reveal>

      <Reveal>
        {status === "loading" ? (
          // grey blocks in the shape of the form, while the server is asked who is logged in.
          <div role="status" aria-live="polite" className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/70 p-8">
            <div className="h-11 rounded-xl bg-surface-raised" />
            <div className="h-11 rounded-xl bg-surface-raised" />
            <div className="h-32 rounded-xl bg-surface-raised" />
            <p className="text-center text-sm text-muted">Loading...</p>
          </div>
        ) : (
          // a new key gives a new, empty form when another person logs in.
          <ContactForm key={member?.id ?? "visitor"} member={member} />
        )}
      </Reveal>

      <p className="text-center text-sm text-muted">
        Or email{" "}
        <a href={`mailto:${TEAM_EMAIL}`} className="break-all text-accent hover:brightness-110">
          {TEAM_EMAIL}
        </a>
      </p>
    </section>
  );
}
