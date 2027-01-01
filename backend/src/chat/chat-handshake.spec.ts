// borrows the function under test.
import { isAllowedHandshake } from './chat-io.adapter';

// tests of the rule that decides who may open a chat connection.
describe('isAllowedHandshake', () => {
  const site = 'https://studycircle.example';

  it('allows the frontend address, and a same-origin read with no origin', () => {
    expect(isAllowedHandshake({ origin: site }, site)).toBe(true);
    expect(isAllowedHandshake({ 'sec-fetch-site': 'same-origin' }, site)).toBe(true);
  });

  it('refuses other sites and requests that show nothing', () => {
    expect(isAllowedHandshake({ origin: 'https://evil.example', 'sec-fetch-site': 'same-origin' }, site)).toBe(false);
    expect(isAllowedHandshake({ 'sec-fetch-site': 'cross-site' }, site)).toBe(false);
    expect(isAllowedHandshake({}, site)).toBe(false);
  });
});
