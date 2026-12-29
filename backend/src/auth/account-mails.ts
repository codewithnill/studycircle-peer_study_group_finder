// borrows the helpers that make typed text safe inside an email.
import { escapeHtml, toOneLine } from '../contact/contact-text';
// borrows only the shape of an email to one person.
import type { PersonMail } from '../mail/mail.service';

// builds one email from a name and some lines. the same words go into the plain text and the html.
// safety: every line is escaped for the html, because a name or an address is typed by a person.
function buildMail(to: string, subject: string, name: string, lines: string[]): PersonMail {
  const all = [`Hello ${toOneLine(name)},`, ...lines, 'StudyCircle'];
  return {
    to,
    subject,
    text: all.join('\n\n'),
    html: all.map((line) => `<p>${escapeHtml(line)}</p>`).join(''),
  };
}

// the "forgot password" email.
export function passwordResetMail(to: string, name: string, link: string): PersonMail {
  return buildMail(to, 'Reset your StudyCircle password', name, [
    'Open this link to choose a new password. It works once, for 30 minutes.',
    link,
    'If you did not ask for this, ignore this email. Your password stays the same.',
  ]);
}

// sent to the new address. the change happens only after this link is used.
export function confirmEmailMail(to: string, name: string, link: string): PersonMail {
  return buildMail(to, 'Confirm your new StudyCircle email', name, [
    'Open this link to use this address for your account. It works once, for 30 minutes.',
    link,
    'If you did not ask for this, ignore this email. Nothing changes.',
  ]);
}

// sent to the old address, so the owner hears about a change that someone else may have started.
export function emailChangeNoticeMail(to: string, name: string): PersonMail {
  return buildMail(to, 'An email change was asked for your StudyCircle account', name, [
    'Someone with your password asked to move your account to another email address.',
    'If this was not you, change your password now. That also cancels the waiting change.',
  ]);
}
