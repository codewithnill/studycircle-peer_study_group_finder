// import: configservice type. a small fake stands in for it, so no .env file is needed.
import { ConfigService } from '@nestjs/config';
// import: the real jwt tool, so the tests sign and check real tokens.
import { JwtService } from '@nestjs/jwt';
// import: the fixed words from the schema, so the tests never type a status by hand.
import { Role, UserStatus } from '../generated/prisma/client';
// import: the real token service. the new expiry method is tested here through it.
import { TokenService } from '../auth/token.service';
// import: the users service type. a small fake stands in for it.
import { UsersService } from '../users/users.service';
// import: the service under test.
import { ChatAuthService } from './chat-auth.service';

// a made-up secret for the tests only. it is long enough for the token service check.
const TEST_SECRET = 'test-secret-for-chat-unit-tests-only-1234567890';
// the person in the tests.
const USER_ID = 7;

// "describe" groups the tests for one thing. here: the chat login check.
describe('ChatAuthService', () => {
  // the real token service.
  let tokens: TokenService;
  // the fake users service function, kept in its own variable (lint rule "unbound-method").
  let findAuthStateById: jest.Mock;
  // the service under test.
  let service: ChatAuthService;

  // "beforeEach" runs before every test, so each test starts fresh with an active account.
  beforeEach(() => {
    const config = { get: () => TEST_SECRET } as unknown as ConfigService;
    tokens = new TokenService(new JwtService({}), config);
    findAuthStateById = jest.fn().mockResolvedValue({ id: USER_ID, role: Role.student, status: UserStatus.active });
    service = new ChatAuthService(tokens, { findAuthStateById } as unknown as UsersService);
  });

  // a real login cookie of an active account gives the session, with the token's expiry time.
  it('gives the session for a valid cookie of an active account', async () => {
    const token = await tokens.signAccessToken(USER_ID, Role.student);
    const before = Date.now();

    const session = await service.authenticate(`theme=dark; access_token=${token}`);

    expect(session?.userId).toBe(USER_ID);
    // the token lives 15 minutes. jwt counts in whole seconds, so a small margin is allowed.
    const lifeMs = (session?.expiresAt.getTime() ?? 0) - before;
    expect(lifeMs).toBeGreaterThan(14 * 60 * 1000);
    expect(lifeMs).toBeLessThanOrEqual(15 * 60 * 1000);
    expect(findAuthStateById).toHaveBeenCalledWith(USER_ID);
  });

  // safety: no header, a list, no access cookie, and an empty cookie are all "not logged in".
  it('gives null without a usable cookie header', async () => {
    await expect(service.authenticate(undefined)).resolves.toBeNull();
    await expect(service.authenticate('')).resolves.toBeNull();
    await expect(service.authenticate(['access_token=a', 'access_token=b'])).resolves.toBeNull();
    await expect(service.authenticate('theme=dark')).resolves.toBeNull();
    await expect(service.authenticate('access_token=')).resolves.toBeNull();
    expect(findAuthStateById).not.toHaveBeenCalled();
  });

  // safety: a forged token, and a token signed with another secret, are refused.
  it('gives null for a bad token', async () => {
    const other = new TokenService(new JwtService({}), {
      get: () => 'another-secret-that-is-long-enough-1234567890',
    } as unknown as ConfigService);
    const foreign = await other.signAccessToken(USER_ID, Role.student);

    await expect(service.authenticate('access_token=not-a-real-token')).resolves.toBeNull();
    await expect(service.authenticate(`access_token=${foreign}`)).resolves.toBeNull();
  });

  // safety: a suspended account and a deleted account are refused, even with a valid token.
  it('gives null for a suspended or deleted account', async () => {
    const token = await tokens.signAccessToken(USER_ID, Role.student);

    findAuthStateById.mockResolvedValue({ id: USER_ID, role: Role.student, status: UserStatus.suspended });
    await expect(service.authenticate(`access_token=${token}`)).resolves.toBeNull();

    // findAuthStateById gives null for a deleted account.
    findAuthStateById.mockResolvedValue(null);
    await expect(service.authenticate(`access_token=${token}`)).resolves.toBeNull();
  });

  // the per-event account check reads the database each time.
  it('reports whether an account is still active', async () => {
    await expect(service.isAccountActive(USER_ID)).resolves.toBe(true);

    findAuthStateById.mockResolvedValue({ id: USER_ID, role: Role.student, status: UserStatus.suspended });
    await expect(service.isAccountActive(USER_ID)).resolves.toBe(false);

    findAuthStateById.mockResolvedValue(null);
    await expect(service.isAccountActive(USER_ID)).resolves.toBe(false);
  });
});

// the new token method that the chat uses.
describe('TokenService.verifyAccessTokenWithExpiry', () => {
  // the real token service.
  let tokens: TokenService;

  beforeEach(() => {
    tokens = new TokenService(new JwtService({}), { get: () => TEST_SECRET } as unknown as ConfigService);
  });

  // a good token gives the same user id and role as verifyAccessToken, plus the expiry time.
  it('gives the user, the role, and the expiry time of a good token', async () => {
    const token = await tokens.signAccessToken(USER_ID, Role.admin);

    const result = await tokens.verifyAccessTokenWithExpiry(token);

    expect(result).toEqual({ userId: USER_ID, role: Role.admin, expiresAt: expect.any(Date) });
    expect(result?.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  // a bad token gives null, the same as verifyAccessToken.
  it('gives null for a bad token', async () => {
    await expect(tokens.verifyAccessTokenWithExpiry('broken')).resolves.toBeNull();
  });
});
