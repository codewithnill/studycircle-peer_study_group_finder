// borrows the helpers under test.
import { hashOneTimeToken, newOneTimeToken } from './one-time-token';
// borrows the lifetime of a link.
import { EMAIL_LINK_TTL_MS } from './auth.constants';

// "describe" groups the tests of the token used in emailed links.
describe('one-time token', () => {
  it('gives a new token each time, with its hash', () => {
    const first = newOneTimeToken();
    const second = newOneTimeToken();
    expect(first.token).not.toBe(second.token);
    expect(first.tokenHash).toBe(hashOneTimeToken(first.token));
    expect(first.tokenHash).not.toContain(first.token);
  });

  it('ends 30 minutes from now', () => {
    const before = Date.now();
    const { expiresAt } = newOneTimeToken();
    expect(expiresAt.getTime() - before).toBeGreaterThanOrEqual(EMAIL_LINK_TTL_MS);
    expect(expiresAt.getTime() - before).toBeLessThan(EMAIL_LINK_TTL_MS + 1000);
  });
});
