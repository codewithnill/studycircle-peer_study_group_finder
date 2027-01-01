// import: the type of a built nestjs app. "import type" borrows only the shape, not any running code.
import type { INestApplicationContext } from '@nestjs/common';
// import: the standard socket.io adapter of nestjs. this file extends it with the origin rule.
import { IoAdapter } from '@nestjs/platform-socket.io';
// import type: the socket.io server and its options, for the method signature below.
import type { Server, ServerOptions } from 'socket.io';
// import type: the shape of the raw http request that arrives during the socket handshake.
import type { IncomingMessage } from 'node:http';
// import: the packet size cap for chat.
import { CHAT_MAX_PACKET_BYTES } from './chat.constants';

// checks the "Origin" header of a socket handshake against the one allowed frontend address.
// the browser fills "Origin" by itself, and page javascript cannot change it.
// safety: a missing origin is refused too. a tool or script that sends no origin is not the studycircle frontend.
// a trailing slash is removed before the match, the same way the http cors setup does it in app.setup.ts.
export function isAllowedOrigin(origin: string | string[] | undefined, allowedOrigin: string): boolean {
  // a header that appears twice arrives as a list. that is never a real browser, so it is refused.
  if (typeof origin !== 'string') {
    return false;
  }
  return origin.replace(/\/+$/, '') === allowedOrigin;
}

// tells whether one connection request may pass.
// a browser leaves "Origin" out when a page reads from its own address, which happens on the live site
// because the frontend passes the chat on to this server. it then sends "Sec-Fetch-Site: same-origin".
// safety: the browser writes that header by itself, and page javascript cannot change it.
export function isAllowedHandshake(headers: IncomingMessage['headers'], allowedOrigin: string): boolean {
  if (headers.origin === undefined) {
    return headers['sec-fetch-site'] === 'same-origin';
  }
  return isAllowedOrigin(headers.origin, allowedOrigin);
}

// the socket.io adapter of studycircle.
// an "adapter" is the piece that nestjs uses to build the socket.io server behind every gateway.
// this one adds three rules on top of the standard one:
//   1. only the frontend address (FRONTEND_URL) may open a connection (the same rule as the http cors setup).
//   2. the socket.io helper script is not served, because the frontend installs the client package itself.
//   3. one packet may be at most 64 kb.
// it is set up in configureApp() (src/app.setup.ts), so the real server and the e2e tests get exactly the same rules.
export class ChatIoAdapter extends IoAdapter {
  // the constructor receives the app and the one allowed origin, already checked and without a trailing slash.
  constructor(
    app: INestApplicationContext,
    private readonly allowedOrigin: string,
  ) {
    // hand the app to the standard adapter, so socket.io attaches to the same http server (port 3000).
    super(app);
  }

  // nestjs calls this once, when the gateway starts. it builds the socket.io server with the safe options.
  override createIOServer(port: number, options?: ServerOptions): Server {
    // the gateway's own options come first, and the safety options are put on top, so a gateway can never loosen them.
    const safeOptions: Partial<ServerOptions> = {
      ...options,
      // cors guides the browser for the "polling" transport (normal http requests that socket.io may start with).
      // credentials: true lets the browser send the login cookie.
      // safety: one exact address, never "*". cookies with "*" would let any website talk to the api as the student.
      cors: { origin: this.allowedOrigin, credentials: true },
      // safety: cors alone does not stop a script outside a browser, so every handshake is also checked here.
      // "allowRequest" runs before a connection is accepted. calling back with false gives a 403 and no connection.
      allowRequest: (req: IncomingMessage, callback: (err: string | null | undefined, success: boolean) => void) => {
        callback(null, isAllowedHandshake(req.headers, this.allowedOrigin));
      },
      // the frontend gets the client from npm (socket.io-client), so the server does not need to hand out a script file.
      serveClient: false,
      // safety: the biggest packet the server will read. anything bigger closes that connection.
      maxHttpBufferSize: CHAT_MAX_PACKET_BYTES,
    };

    // build the server with the standard adapter. port 0 means "share the http server", which is the normal case.
    // "as ServerOptions" is needed because only some options are set here. socket.io fills every missing one with its default.
    return super.createIOServer(port, safeOptions as ServerOptions) as Server;
  }
}
