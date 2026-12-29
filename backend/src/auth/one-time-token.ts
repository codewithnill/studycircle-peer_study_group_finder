// borrows two tools of node: "randomBytes" makes unguessable data, and "createHash" makes a one-way copy.
import { createHash, randomBytes } from 'node:crypto';
// borrows the lifetime of an emailed link.
import { EMAIL_LINK_TTL_MS } from './auth.constants';

// makes the scrambled copy that is saved in the database.
// safety: a stolen database cannot be used to open a link, because a hash cannot be turned back.
export function hashOneTimeToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// makes a new token for one emailed link.
export function newOneTimeToken(): { token: string; tokenHash: string; expiresAt: Date } {
  // 32 random bytes cannot be guessed. "base64url" writes them as text that is safe inside a web address.
  const token = randomBytes(32).toString('base64url');
  // the raw token goes only into the email. the database gets the hash and the end time.
  return { token, tokenHash: hashOneTimeToken(token), expiresAt: new Date(Date.now() + EMAIL_LINK_TTL_MS) };
}
