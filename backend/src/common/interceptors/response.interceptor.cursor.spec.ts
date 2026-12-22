// import type: the nestjs types the interceptor needs. small fakes stand in for them.
import type { CallHandler, ExecutionContext } from '@nestjs/common';
// imports: "of" makes a stream with one value, and "lastValueFrom" waits for its last value.
import { lastValueFrom, of } from 'rxjs';
// import: the cursor page box.
import { CursorPage } from '../pagination/cursor';
// import: the interceptor under test.
import { ResponseInterceptor } from './response.interceptor';

// the cursor list reply of the response interceptor.
// the other reply shapes are tested in response.interceptor.spec.ts.
describe('ResponseInterceptor with a cursor page', () => {
  // a cursor page becomes { data, meta }, with snake_case keys, the bigint ids as text, and next_cursor as text.
  it('sends a cursor page as data and meta', async () => {
    const interceptor = new ResponseInterceptor();
    const page = new CursorPage([{ id: 9007n, groupId: 26, createdAt: new Date('2026-12-19T10:00:00.000Z') }], {
      limit: 30,
      nextCursor: '9007',
    });
    const next: CallHandler = { handle: () => of(page) };

    const reply = await lastValueFrom(interceptor.intercept({} as ExecutionContext, next));

    expect(reply).toEqual({
      data: [{ id: '9007', group_id: 26, created_at: '2026-12-19T10:00:00.000Z' }],
      meta: { limit: 30, next_cursor: '9007' },
    });
  });

  // the end of the history keeps next_cursor as null.
  it('keeps a null cursor at the end of the list', async () => {
    const interceptor = new ResponseInterceptor();
    const next: CallHandler = { handle: () => of(new CursorPage([], { limit: 30, nextCursor: null })) };

    const reply = await lastValueFrom(interceptor.intercept({} as ExecutionContext, next));

    expect(reply).toEqual({ data: [], meta: { limit: 30, next_cursor: null } });
  });
});
