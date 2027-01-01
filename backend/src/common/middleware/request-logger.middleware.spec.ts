// these tests check the log line of a request. no server is needed.

// borrows the logger class, so the test can watch what would be written.
import { Logger } from '@nestjs/common';
// borrows a simple object that can send and receive events, used as a fake reply.
import { EventEmitter } from 'node:events';
// borrows only the types of a request and a reply.
import type { Request, Response } from 'express';
// borrows the code under test.
import { pathWithoutQuery, requestLogger } from './request-logger.middleware';

// runs one fake request from start to end.
function run(url: string, statusCode: number, finished = true): void {
  // safety check material: the fake request holds secrets that must never be logged.
  const req = {
    method: 'POST',
    originalUrl: url,
    requestId: 'id-1',
    headers: { cookie: 'access_token=secret-cookie' },
    body: { password: 'secret-password' },
  } as unknown as Request;
  const res = Object.assign(new EventEmitter(), { statusCode, writableFinished: finished });
  requestLogger(req, res as unknown as Response, jest.fn());
  // "close" tells the middleware that the reply is over.
  res.emit('close');
}

describe('requestLogger', () => {
  // "spyOn" watches a function and, here, keeps it from printing.
  let log: jest.SpyInstance;
  let error: jest.SpyInstance;

  beforeEach(() => {
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // the line holds method, path, status, time and id.
  it('writes one line for a request', () => {
    run('/api/v1/groups', 200);

    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0]?.[0]).toMatch(/^POST \/api\/v1\/groups 200 \d+\.\dms id=id-1$/);
  });

  // safety: no query string, cookie or body reaches the log.
  it('never writes secrets', () => {
    run('/api/v1/groups?token=secret-token', 200);

    expect(String(log.mock.calls[0]?.[0])).not.toContain('secret');
  });

  // a server problem is shown as an error.
  it('uses the error level for 500', () => {
    run('/api/v1/groups', 500);

    expect(error).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
  });

  // a caller who leaves early is still logged.
  it('marks a request the caller left early', () => {
    run('/api/v1/groups', 200, false);

    expect(log.mock.calls[0]?.[0]).toContain('caller left early');
  });

  // both marks cut the text.
  it('cuts the query and the hash', () => {
    expect(pathWithoutQuery('/a?b=1')).toBe('/a');
    expect(pathWithoutQuery('/a#b')).toBe('/a');
    expect(pathWithoutQuery('/a')).toBe('/a');
  });
});
