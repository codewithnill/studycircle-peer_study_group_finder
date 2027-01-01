// configservice reads values from the .env file, for example the frontend address.
import { ConfigService } from '@nestjs/config';
// inestapplication is the type of a built nestjs app. both main.ts and the e2e tests have one.
// "import type" is used because only the type is needed here, not any running code.
import type { INestApplication } from '@nestjs/common';
// cookieparser is a small tool that reads the cookie header of each request and fills req.cookies.
// without it, the server cannot see the login cookies that the browser sends.
// the default import style works because "esModuleInterop" is on in tsconfig.json.
import cookieParser from 'cookie-parser';
// the types of the three things every express middleware gets: the request, the reply, and "next".
// a middleware is a small step that runs on a request before the route does.
// "import type" is used because only the types are needed here, not any running code.
import type { NextFunction, Request, Response } from 'express';

// the four shared pieces from src/common. together they enforce the api shape rules.
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { SnakeToCamelPipe } from './common/pipes/snake-to-camel.pipe';
import { createValidationPipe } from './common/pipes/validation-pipe.factory';
// the socket.io adapter of the chat. it lets only the frontend address open a live connection.
import { ChatIoAdapter } from './chat/chat-io.adapter';
// the two own middlewares: one gives each request an id, and one writes a log line for it.
import { REQUEST_ID_HEADER, requestId } from './common/middleware/request-id.middleware';
import { requestLogger } from './common/middleware/request-logger.middleware';

// sets up a built app the same way every time: cookies, cors, the /api/v1 prefix, the pipes, the reply wrapper and the error filter.
// main.ts calls it for the real server, and the e2e tests call it for the test app.
// keeping these lines in one place means the tests always check the same setup that real users get (tracker item 51).
// it must run after the app is built and before app.listen() or app.init(), because nestjs reads these settings while it starts up.
export function configureApp(app: INestApplication): void {
  // get the config service from the app, so the code can read values from the .env file.
  const config = app.get(ConfigService);
  // read the address of the frontend (for example http://localhost:3001).
  const frontendUrl = config.get<string>('FRONTEND_URL');

  // safety: stop at once when the frontend address is missing.
  // a missing value must never turn into "allow every website", so there is no fallback.
  // the same check now also protects the e2e tests, so a test can never run with an open cors setting.
  if (!frontendUrl) {
    throw new Error(
      'FRONTEND_URL is missing. add it to backend/.env (see backend/.env.example).',
    );
  }

  // express adds an "X-Powered-By: Express" header to every reply on its own. this line turns it off.
  // safety: the header tells a stranger which server tool is used, which helps an attacker pick known weak spots.
  app.getHttpAdapter().getInstance().disable('x-powered-by');

  // a live host puts helper servers (proxies) in front of this one. TRUST_PROXY says how many there are,
  // so the rate limits see the real visitor address and not the address of a helper.
  // safety: it stays off unless the setting is written, because a visitor can fake the header that carries the address.
  const proxyCount = Number(config.get<string>('TRUST_PROXY') || 0);
  if (proxyCount > 0) {
    app.getHttpAdapter().getInstance().set('trust proxy', proxyCount);
  }

  // these two run first, so that every request has an id and a log line, also a refused or broken one.
  // the id comes before the logger, because the logger writes it.
  app.use(requestId);
  app.use(requestLogger);

  // tell the browser to keep no copy of any api reply.
  // safety: many replies hold private data, such as GET /auth/me. without this header a copy can stay
  // on the computer, and the next person who uses the same browser may be able to read it.
  // "private" means that shared helpers between the browser and the server must not save the reply either.
  // it runs before the routes, so error replies get the header too.
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'private, no-store');
    // hand the request on to the next step. without this call the request would hang.
    next();
  });

  // start reading cookies on every request.
  // this runs before any route, so the guards can read the login cookies later.
  app.use(cookieParser());

  // the one allowed frontend address, without a trailing slash.
  // the browser sends the origin without one, and the match must be exact.
  // the http cors rule and the chat origin rule both use this same value, so they can never disagree.
  const allowedOrigin = frontendUrl.replace(/\/+$/, '');

  // cors is the browser's permission check.
  // the frontend (port 3001) and the api (port 3000) are different origins, so the browser blocks the call
  // unless the api says "this origin is allowed".
  app.enableCors({
    // allow only the frontend address, never "*".
    origin: allowedOrigin,
    // without this line the browser drops the login cookies, both when sending and when receiving.
    // safety: this is only safe because the origin above is one exact address and not "*".
    credentials: true,
    // allow only the http methods that the api really uses.
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    // allow only the request headers that the frontend needs.
    allowedHeaders: ['Content-Type', 'Accept'],
    // a browser hides most reply headers from a page on another origin. this one may be read.
    exposedHeaders: [REQUEST_ID_HEADER],
  });

  // the live chat (socket.io) uses its own adapter with the same origin rule as cors above.
  // safety: the http cors setting does not cover websockets, so without this line any website could open a chat connection.
  // it must be set before the app starts, because the gateway builds its socket.io server during start-up.
  app.useWebSocketAdapter(new ChatIoAdapter(app, allowedOrigin));

  // every route starts with /api/v1 (section 1 of the api shape rules).
  // this is the only place where the prefix is set. controllers never repeat it.
  app.setGlobalPrefix('api/v1');

  // pipes run on incoming data, in the order listed here.
  // first: change incoming keys from snake_case to camelCase.
  // second: check the data against the dto rules.
  // the order matters, because the dto rules expect camelCase names.
  app.useGlobalPipes(new SnakeToCamelPipe(), createValidationPipe());

  // wrap every success reply in "data" (and add "meta" for lists).
  app.useGlobalInterceptors(new ResponseInterceptor());

  // turn every error into the three-key error reply.
  app.useGlobalFilters(new AllExceptionsFilter());
}