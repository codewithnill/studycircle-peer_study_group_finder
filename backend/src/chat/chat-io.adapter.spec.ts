// import: node's built-in http server. a real one is used, so the adapter attaches socket.io to it like in the app.
import { createServer, type Server as HttpServer } from 'node:http';
// import type: the type of a built nestjs app, for the small fake below.
import type { INestApplicationContext } from '@nestjs/common';
// import type: the socket.io server, to read back the options it was built with.
import type { Server } from 'socket.io';
// import: the packet size cap, so the test compares with the real constant.
import { CHAT_MAX_PACKET_BYTES } from './chat.constants';
// imports: the adapter and the origin check under test.
import { ChatIoAdapter, isAllowedOrigin } from './chat-io.adapter';

// the one allowed frontend address in these tests.
const FRONTEND = 'http://localhost:3001';

// the part of the engine.io options that these tests read. engine.io is the layer under socket.io.
interface EngineOptions {
  allowRequest: (req: { headers: { origin?: string } }, cb: (err: unknown, ok: boolean) => void) => void;
  maxHttpBufferSize: number;
  cors: { origin: string; credentials: boolean };
}

// asks the allowRequest function for one origin and gives back true or false.
function askAllowRequest(options: EngineOptions, origin: string | undefined): Promise<boolean> {
  return new Promise((resolve) => {
    options.allowRequest({ headers: origin === undefined ? {} : { origin } }, (_err, ok) => resolve(ok));
  });
}

// "describe" groups the tests for one thing. here: the origin check.
describe('isAllowedOrigin', () => {
  // the exact frontend address is allowed, also with a trailing slash.
  it('allows the frontend address', () => {
    expect(isAllowedOrigin(FRONTEND, FRONTEND)).toBe(true);
    expect(isAllowedOrigin(`${FRONTEND}/`, FRONTEND)).toBe(true);
  });

  // safety: any other address, a missing origin, and a doubled header are refused.
  it('refuses another address, a missing origin, and a doubled header', () => {
    expect(isAllowedOrigin('http://evil.example.com', FRONTEND)).toBe(false);
    expect(isAllowedOrigin('http://localhost:3000', FRONTEND)).toBe(false);
    expect(isAllowedOrigin('http://localhost:3001.evil.com', FRONTEND)).toBe(false);
    expect(isAllowedOrigin(undefined, FRONTEND)).toBe(false);
    expect(isAllowedOrigin([FRONTEND, FRONTEND], FRONTEND)).toBe(false);
  });
});

// the adapter builds the socket.io server with the safe options.
describe('ChatIoAdapter', () => {
  // a real http server, made fresh for each test.
  let httpServer: HttpServer;
  // the socket.io server that the adapter builds.
  let io: Server;

  // "beforeEach" runs before every test: build the adapter and its server.
  beforeEach(() => {
    httpServer = createServer();
    // the standard adapter also accepts a plain http server in place of the app, so no full nestjs app is needed here.
    const adapter = new ChatIoAdapter(httpServer as unknown as INestApplicationContext, FRONTEND);
    // port 0 means "share the http server", which is what a gateway with no port asks for.
    io = adapter.createIOServer(0, { path: '/socket.io' } as never);
  });

  // "afterEach" runs after every test: close the server, so jest can exit cleanly.
  afterEach(async () => {
    await io.close();
  });

  // the origin rule is checked on every handshake, with the exact frontend address.
  it('checks the origin of every handshake', async () => {
    const options = (io.engine as unknown as { opts: EngineOptions }).opts;

    await expect(askAllowRequest(options, FRONTEND)).resolves.toBe(true);
    await expect(askAllowRequest(options, 'http://evil.example.com')).resolves.toBe(false);
    await expect(askAllowRequest(options, undefined)).resolves.toBe(false);
  });

  // the cors rule names one exact address with credentials, the packet size is capped, and no client script is served.
  it('sets the exact cors address, the packet cap, and turns off the client script', () => {
    const options = (io.engine as unknown as { opts: EngineOptions }).opts;

    expect(options.cors).toEqual({ origin: FRONTEND, credentials: true });
    expect(options.maxHttpBufferSize).toBe(CHAT_MAX_PACKET_BYTES);
    expect(io.serveClient()).toBe(false);
  });
});
