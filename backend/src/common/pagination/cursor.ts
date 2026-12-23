// this file holds the cursor paging helper (api shape rules, section 4, "cursor style").
// a cursor list does not count pages. it says "give me the items older than this id".
// that suits lists that grow fast and get new items all the time (like chat), because a new item never pushes
// the next page by one, and the database never has to count the whole table.
// the chat history uses it first. any later list that grows the same way can reuse it.

// import: the largest value of a postgres bigint column.
import { MAX_BIGINT_ID } from '../constants';

// how many items one cursor page holds when the client does not say.
export const DEFAULT_CURSOR_LIMIT = 30;

// the most items one cursor page can hold. a bigger number is cut down to this.
export const MAX_CURSOR_LIMIT = 50;

// a cursor id written as text: digits only, no sign, no dot, no spaces, no leading zero, at most 19 digits.
// 19 digits is the length of the biggest bigint value. the range itself is checked after this pattern.
const CURSOR_ID_PATTERN = /^[1-9][0-9]{0,18}$/;

// checks that a value is a cursor id written as text, inside the range of a bigint column.
// the query dto uses this check, so a bad cursor is refused with 400 before any service code runs.
export function isCursorIdText(value: unknown): value is string {
  return typeof value === 'string' && CURSOR_ID_PATTERN.test(value) && BigInt(value) <= MAX_BIGINT_ID;
}

// what a service passes in: the raw "before id" and "limit" from the query dto.
// they are "unknown", because the dto only checks the cursor and leaves the limit to this file.
export interface CursorQuery {
  beforeId?: unknown;
  limit?: unknown;
}

// the clean values a service uses for its database query.
export interface CursorParams {
  // read only the items with an id smaller than this. null means "start at the newest item".
  beforeId: bigint | null;
  // how many items the page shows.
  limit: number;
  // how many rows to read: one more than the page shows.
  // the one extra row says whether older items exist, without a second query.
  take: number;
}

// the "meta" block of a cursor list.
// the keys are camelCase here. the response interceptor turns them into snake_case (next_cursor).
export interface CursorMeta {
  limit: number;
  // the id to send as before_id for the next (older) page, as text. null means there is nothing older.
  // safety: it is text, because json cannot carry a bigint safely (api shape rules, section 5).
  nextCursor: string | null;
}

// a small box that holds one cursor page and its meta block.
// a service returns this, and the response interceptor sees it and sends { data, meta }.
// "public readonly" in the constructor creates the two fields and fills them in one step.
export class CursorPage<T> {
  constructor(
    public readonly items: T[],
    public readonly meta: CursorMeta,
  ) {}
}

// turns the raw limit into a page size. it follows the page style rules on purpose:
// a missing or bad value uses the default, and a big value is cut down. a bad limit is fixed, not refused.
function toCursorLimit(value: unknown): number {
  // only text and numbers can become a number. a list (?limit=1&limit=2) cannot.
  if (typeof value !== 'string' && typeof value !== 'number') {
    return DEFAULT_CURSOR_LIMIT;
  }
  // values from the address are text, so they are changed to a number. "abc" becomes NaN.
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_CURSOR_LIMIT;
  }
  return Math.min(parsed, MAX_CURSOR_LIMIT);
}

// reads "before id" and "limit" and gives back the clean values.
// the dto has already refused a bad cursor with 400. a value that is still not a cursor here is treated as missing,
// so this helper can never hand a broken value to prisma.
export function getCursorParams(query: CursorQuery = {}): CursorParams {
  const limit = toCursorLimit(query.limit);
  const beforeId = isCursorIdText(query.beforeId) ? BigInt(query.beforeId) : null;
  return { beforeId, limit, take: limit + 1 };
}

// builds one cursor page from the rows a service read, newest first (ordered by id, biggest first).
// "rows" may hold one extra row (params.take). that extra row only means "older items exist", and it is dropped.
// "getId" reads the id of one item, so the helper works for any kind of item.
// the items stay newest first. a service that wants another order (chat shows the oldest first) reverses them itself.
export function cursorPage<T>(rows: T[], params: CursorParams, getId: (item: T) => bigint | number): CursorPage<T> {
  // more rows than the page holds means older items exist.
  const hasMore = rows.length > params.limit;
  const items = hasMore ? rows.slice(0, params.limit) : rows;
  // the oldest item on this page is the last one, because the rows are newest first.
  const oldest = items.at(-1);
  const nextCursor = hasMore && oldest !== undefined ? getId(oldest).toString() : null;
  return new CursorPage(items, { limit: params.limit, nextCursor });
}
