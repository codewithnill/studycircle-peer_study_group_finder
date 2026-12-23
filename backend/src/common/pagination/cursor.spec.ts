// imports: the cursor tools under test.
import {
  CursorPage,
  DEFAULT_CURSOR_LIMIT,
  MAX_CURSOR_LIMIT,
  cursorPage,
  getCursorParams,
  isCursorIdText,
} from './cursor';

// "describe" groups the tests for one thing. here: the cursor id check.
describe('isCursorIdText', () => {
  // plain digits inside the bigint range are a cursor.
  it('accepts plain digits inside the bigint range', () => {
    expect(isCursorIdText('1')).toBe(true);
    expect(isCursorIdText('9007')).toBe(true);
    expect(isCursorIdText('9223372036854775807')).toBe(true);
  });

  // anything else is refused: a word, a sign, a decimal, a leading zero, a number past the range, and non-text.
  it('refuses everything else', () => {
    for (const value of ['abc', '-5', '1.5', '007', '0', '', ' 12', '9223372036854775808', '99999999999999999999']) {
      expect(isCursorIdText(value)).toBe(false);
    }
    expect(isCursorIdText(12)).toBe(false);
    expect(isCursorIdText(['1', '2'])).toBe(false);
    expect(isCursorIdText(undefined)).toBe(false);
  });
});

// the cursor query reader.
describe('getCursorParams', () => {
  // no values: start at the newest item, with the default page size and one extra row.
  it('uses the defaults when nothing is sent', () => {
    expect(getCursorParams()).toEqual({ beforeId: null, limit: DEFAULT_CURSOR_LIMIT, take: DEFAULT_CURSOR_LIMIT + 1 });
  });

  // a good cursor becomes a bigint. a good limit is kept.
  it('reads a good cursor and a good limit', () => {
    expect(getCursorParams({ beforeId: '9007', limit: '20' })).toEqual({ beforeId: 9007n, limit: 20, take: 21 });
  });

  // the limit follows the page style: bad values use the default, and big values are cut down.
  it('fixes a bad or too big limit instead of refusing it', () => {
    expect(getCursorParams({ limit: 'abc' }).limit).toBe(DEFAULT_CURSOR_LIMIT);
    expect(getCursorParams({ limit: '0' }).limit).toBe(DEFAULT_CURSOR_LIMIT);
    expect(getCursorParams({ limit: ['5', '6'] }).limit).toBe(DEFAULT_CURSOR_LIMIT);
    expect(getCursorParams({ limit: '999' }).limit).toBe(MAX_CURSOR_LIMIT);
    expect(getCursorParams({ limit: '7.9' }).limit).toBe(7);
  });

  // safety: a broken cursor never reaches the database. it is treated as missing (the dto refuses it earlier).
  it('treats a broken cursor as missing', () => {
    expect(getCursorParams({ beforeId: 'abc' }).beforeId).toBeNull();
    expect(getCursorParams({ beforeId: '99999999999999999999' }).beforeId).toBeNull();
  });
});

// the page builder.
describe('cursorPage', () => {
  // the rows of the tests: plain objects with an id, newest first.
  const rows = [{ id: 30n }, { id: 29n }, { id: 28n }];

  // one extra row: it is dropped, and the cursor is the oldest id on the page, as text.
  it('drops the extra row and points the cursor at the oldest item on the page', () => {
    const page = cursorPage(rows, { beforeId: null, limit: 2, take: 3 }, (row) => row.id);

    expect(page).toBeInstanceOf(CursorPage);
    expect(page.items).toEqual([{ id: 30n }, { id: 29n }]);
    expect(page.meta).toEqual({ limit: 2, nextCursor: '29' });
  });

  // no extra row means the end of the list: the cursor is null.
  it('gives a null cursor at the end of the list', () => {
    const page = cursorPage(rows, { beforeId: null, limit: 5, take: 6 }, (row) => row.id);

    expect(page.items).toHaveLength(3);
    expect(page.meta.nextCursor).toBeNull();
  });

  // an empty list is not an error.
  it('handles an empty list', () => {
    const page = cursorPage([], { beforeId: 5n, limit: 30, take: 31 }, (row: { id: bigint }) => row.id);

    expect(page.items).toEqual([]);
    expect(page.meta).toEqual({ limit: 30, nextCursor: null });
  });

  // the helper works with normal number ids too, so other lists can reuse it.
  it('works with number ids', () => {
    const page = cursorPage([{ id: 9 }, { id: 8 }], { beforeId: null, limit: 1, take: 2 }, (row) => row.id);

    expect(page.meta.nextCursor).toBe('9');
  });
});
