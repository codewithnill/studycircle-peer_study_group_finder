// the rules of the contact form, and the two calls that send it.

// borrows the one shared api client.
import { api } from "@/lib/api";

// the platform address. it is public, so it may be written in the code.
export const TEAM_EMAIL = "team.studycircle.bd@gmail.com";

// the length limits. they are the same numbers as in backend/src/contact/contact.constants.ts.
export const CONTACT_LIMITS = {
  name: { min: 2, max: 100 },
  subject: { min: 3, max: 150 },
  message: { min: 1, max: 1000 },
} as const;

// everything the form holds. "fax" is the honeypot, a hidden box that only a bot fills.
export type ContactValues = {
  name: string;
  email: string;
  subject: string;
  message: string;
  fax: string;
};

// the starting value of the form.
export const EMPTY_CONTACT: ContactValues = { name: "", email: "", subject: "", message: "", fax: "" };

// gives the sentence for a text that is too short or too long, or null when the length is fine.
function lengthProblem(label: string, value: string, limit: { min: number; max: number }): string | null {
  const length = value.trim().length;
  if (length >= limit.min && length <= limit.max) return null;
  return `${label} must be ${limit.min} to ${limit.max} characters`;
}

/**
 * checks the form before it is sent. the result has one list of messages for each wrong field.
 * why check here too: a request that the server refuses still counts toward the rate limit.
 * safety: this is only for comfort. the server checks everything again.
 */
export function validateContact(values: ContactValues, isMember: boolean): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  const add = (field: string, problem: string | null) => {
    if (problem) errors[field] = [problem];
  };

  // a student has no name or email box, so those two are skipped.
  if (!isMember) {
    add("name", lengthProblem("name", values.name, CONTACT_LIMITS.name));
    // a simple shape check: text, "@", text, a dot, text. the server does the exact check.
    add("email", /^\S+@\S+\.\S+$/.test(values.email.trim()) ? null : "email must be a valid email");
  }
  add("subject", lengthProblem("subject", values.subject, CONTACT_LIMITS.subject));
  add("message", lengthProblem("message", values.message, CONTACT_LIMITS.message));
  return errors;
}

/**
 * sends the form. a student uses /contact/me, where the server reads the name and email from the login.
 * the longer timeout is for the mail server, which can be slow to answer.
 */
export async function sendContact(values: ContactValues, isMember: boolean): Promise<void> {
  const { name, email, subject, message, fax } = values;
  const options = { timeout: 30_000 };

  if (isMember) {
    // safety: the name and email are left out on purpose.
    await api.post("/contact/me", { subject, message, fax }, options);
  } else {
    await api.post("/contact", { name, email, subject, message, fax }, options);
  }
}
