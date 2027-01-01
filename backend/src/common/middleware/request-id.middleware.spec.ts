// these tests check the request id. no server is needed.

// borrows only the types of a request and a reply, for the fakes.
import type { Request, Response } from 'express';
// borrows the code under test.
import { REQUEST_ID_HEADER, requestId, RequestWithId } from './request-id.middleware';

// runs the middleware once with fake objects and gives back what it did.
function run(headers: Record<string, string> = {}) {
  const req = { headers } as unknown as RequestWithId & Request;
  // "jest.fn()" is a fake function that remembers how it was called.
  const setHeader = jest.fn();
  const next = jest.fn();
  requestId(req, { setHeader } as unknown as Response, next);
  return { req, setHeader, next };
}

describe('requestId', () => {
  // the same id is on the request and in the reply header, and the request goes on.
  it('sets the id on the request and the reply', () => {
    const { req, setHeader, next } = run();

    expect(req.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(setHeader).toHaveBeenCalledWith(REQUEST_ID_HEADER, req.requestId);
    expect(next).toHaveBeenCalledTimes(1);
  });

  // two requests never share an id.
  it('makes a new id each time', () => {
    expect(run().req.requestId).not.toBe(run().req.requestId);
  });

  // safety: an id sent by the caller is not used.
  it('ignores an id sent by the caller', () => {
    expect(run({ 'x-request-id': 'made-up' }).req.requestId).not.toBe('made-up');
  });
});
