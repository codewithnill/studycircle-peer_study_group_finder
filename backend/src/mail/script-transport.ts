// this file sends email through a small google script (apps script) over https.
// some free hosts block the normal mail ports, but they allow https.
// the script runs inside the team gmail account, so the mail really comes from that address.

// borrows only the type of the email that the mail service builds.
import type { SendMailOptions } from 'nodemailer';

// the longest wait for the script, in milliseconds. the frontend gives up after 10 seconds.
const TIMEOUT_MS = 9_000;

// a name and address pair, as the mail service writes it.
type Person = { name: string; address: string };

// builds an object with the same "sendMail" method as a nodemailer transport,
// so the mail service works with it without any change.
export function createScriptTransport(url: string, secret: string) {
  return {
    async sendMail(mail: SendMailOptions): Promise<void> {
      const replyTo = mail.replyTo as Person | undefined;
      const reply = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // safety: the secret goes inside the body, over https. without it, the script refuses to send.
        body: JSON.stringify({
          secret,
          to: mail.to,
          replyTo: replyTo?.address,
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      // the script always answers with status 200, so "ok" inside the reply tells whether it worked.
      const body = (await reply.json().catch(() => null)) as { ok?: boolean } | null;
      if (!reply.ok || body?.ok !== true) {
        // "code" is the short word that the mail service writes to the log.
        throw Object.assign(new Error('the mail script did not send the email.'), { code: 'EMAILSCRIPT' });
      }
    },
  };
}
