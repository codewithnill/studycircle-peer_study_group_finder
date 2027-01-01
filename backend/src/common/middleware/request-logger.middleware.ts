// this file writes one log line for every request: method, path, status, time taken, and request id.
// safety: nothing else is ever written. no cookies, no tokens, no headers, no request body, and no query string.

// borrows the tool that writes messages to the server terminal.
import { Logger } from '@nestjs/common';
// borrows only the types of the three things every middleware gets.
import type { NextFunction, Request, Response } from 'express';
// borrows the type of a request that carries its id.
import type { RequestWithId } from './request-id.middleware';

// a logger with the name "Request", so these lines are easy to find.
const logger = new Logger('Request');

// gives the path without the part after "?" or "#".
// safety: that part can hold tokens, emails or search words, so it is cut off completely.
export function pathWithoutQuery(url: string): string {
  // "split" cuts the text at each "?" or "#", and the first piece is the path.
  return url.split(/[?#]/)[0] ?? '';
}

// starts a timer, and writes the log line when the reply is over.
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  // a very exact clock, used only to measure how long the request takes.
  const start = process.hrtime.bigint();
  // read now, because express can change the address while it picks a route.
  const path = pathWithoutQuery(req.originalUrl);

  // "close" happens once for every request: after the reply was sent, or when the caller left early.
  res.once('close', () => {
    // the clock counts in nanoseconds, so it is divided to get milliseconds.
    const milliseconds = Number(process.hrtime.bigint() - start) / 1_000_000;
    // "writableFinished" is false when the caller left before the whole reply was sent.
    const left = res.writableFinished ? '' : ' (caller left early)';
    const id = (req as RequestWithId).requestId ?? '-';
    // only for a short test after going live, to choose the right TRUST_PROXY number.
    // safety: a visitor address is personal data, so LOG_CLIENT_IP is removed again after the test.
    const from =
      process.env['LOG_CLIENT_IP'] === 'true' ? ` ip=${req.ip} chain=${String(req.headers['x-forwarded-for'] ?? '-')}` : '';
    const line = `${req.method} ${path} ${res.statusCode} ${milliseconds.toFixed(1)}ms id=${id}${left}${from}`;
    // server problems (500 and above) are shown as errors. everything else is a normal line.
    if (res.statusCode >= 500) {
      logger.error(line);
    } else {
      logger.log(line);
    }
  });

  // hand the request on to the next step.
  next();
}
