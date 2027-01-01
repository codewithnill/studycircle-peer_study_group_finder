// this file gives every request its own id.
// a middleware is a small step that runs on a request before the route does.
// the id is sent back in a reply header and written in the log, so one problem can be traced to one line.

// borrows a function that makes a long random id. it is built into node.
import { randomUUID } from 'node:crypto';
// borrows only the types of the three things every middleware gets. "import type" adds no running code.
import type { NextFunction, Request, Response } from 'express';

// the name of the reply header that carries the id.
export const REQUEST_ID_HEADER = 'X-Request-Id';

// a request that carries its id. later steps read it from here.
export type RequestWithId = Request & { requestId?: string };

// makes a new id, keeps it on the request, and puts it in the reply header.
export function requestId(req: Request, res: Response, next: NextFunction): void {
  // safety: the server always makes its own id. an id sent by a caller is ignored,
  // so nobody can write false or misleading text into the log.
  const id = randomUUID();
  // keep it on the request for the logger and the error filter.
  (req as RequestWithId).requestId = id;
  // send it to the caller. this works for error replies too, because it is set before any route runs.
  res.setHeader(REQUEST_ID_HEADER, id);
  // hand the request on to the next step. without this call the request would hang.
  next();
}
