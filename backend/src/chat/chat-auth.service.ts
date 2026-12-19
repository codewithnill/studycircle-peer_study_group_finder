// import: "Injectable" marks a class so nestjs can create it and hand it to other classes.
import { Injectable } from '@nestjs/common';
// import: the small cookie reader. it turns the raw "Cookie" header text into an object of names and values.
// the http routes get this from cookie-parser, but cookie-parser works only on express requests, not on socket handshakes.
import { parseCookie } from 'cookie';
// import: the fixed words for the account state (active, suspended) from the generated client.
import { UserStatus } from '../generated/prisma/client';
// import: the name of the login cookie. it is never typed by hand here.
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants';
// import: the token service checks the signature and the expiry of the login token.
import { TokenService } from '../auth/token.service';
// import: the users service reads the account state, the same way the http login guard does.
import { UsersService } from '../users/users.service';

// who is on the other end of one live connection, after the login check passed.
export interface ChatSession {
  // the person's id, read from the token and confirmed in the database.
  userId: number;
  // the moment when the login token stops working. the connection closes itself at that moment.
  expiresAt: Date;
}

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the login check for live chat connections.
// the global http guards (rate limit, login, roles) do not run on websocket connections,
// so this service repeats the login rules of JwtAuthGuard for the socket handshake and for every chat event.
export class ChatAuthService {
  // the constructor receives the token service and the users service from nestjs.
  constructor(
    private readonly tokens: TokenService,
    private readonly users: UsersService,
  ) {}

  // checks the "Cookie" header of a socket handshake. gives the session, or null when the person may not connect.
  // the browser sends the HttpOnly access cookie by itself, because ports 3000 and 3001 count as the same site
  // and the cookie path is "/". page javascript never sees the token.
  // it never says why a check failed, so nothing useful leaks to someone with a stolen or forged token.
  async authenticate(cookieHeader: string | string[] | undefined): Promise<ChatSession | null> {
    // no cookie header, or a strange one (a list), means the person is not logged in.
    if (typeof cookieHeader !== 'string' || cookieHeader === '') {
      return null;
    }

    // read the access token out of the cookie text.
    const token = this.readAccessToken(cookieHeader);
    if (!token) {
      return null;
    }

    // check the signature, the method, and the expiry, and read the expiry time.
    const verified = await this.tokens.verifyAccessTokenWithExpiry(token);
    if (!verified) {
      return null;
    }

    // safety: a valid token alone is not enough. a suspended or deleted account is refused at once,
    // the same way the http login guard does it.
    if (!(await this.isAccountActive(verified.userId))) {
      return null;
    }

    return { userId: verified.userId, expiresAt: verified.expiresAt };
  }

  // checks that an account still exists and is active. the gateway calls this on every chat event,
  // so a suspension or a deleted account stops a connection that is already open.
  async isAccountActive(userId: number): Promise<boolean> {
    // findAuthStateById gives null for a deleted account.
    const account = await this.users.findAuthStateById(userId);
    return account !== null && account.status === UserStatus.active;
  }

  // reads the access token from the cookie text, or gives null when it is missing or empty.
  private readAccessToken(cookieHeader: string): string | null {
    try {
      // parseCookie turns "a=1; access_token=xyz" into { a: '1', access_token: 'xyz' }.
      const value = parseCookie(cookieHeader)[ACCESS_TOKEN_COOKIE];
      return typeof value === 'string' && value !== '' ? value : null;
    } catch {
      // a broken cookie text is treated like no cookie at all.
      return null;
    }
  }
}
