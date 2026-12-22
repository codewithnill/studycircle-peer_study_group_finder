// imports: "IsOptional" says a field may be missing. "ValidateBy" builds a check from a small function.
import { IsOptional, ValidateBy } from 'class-validator';
// import: the shared check for a cursor id written as text.
import { isCursorIdText } from './cursor';

// the shared query shape for every list route that uses cursor paging (api shape rules, section 4).
// example: GET /api/v1/groups/26/messages?before_id=9007&limit=30
// the snake_case keys (before_id) are changed to camelCase (beforeId) by the global pipe before these checks run.
// why the two keys are treated differently:
// 1. "limit" works like the page style: a bad value is fixed later (default 30, at most 50), so it has only @IsOptional().
// 2. "before_id" is refused when it is wrong. a broken cursor is a bug in the caller, and quietly ignoring it
//    would show the wrong messages (the newest ones instead of the older page).
// safety: the validation pipe refuses any other key, so nobody can add a filter that the route does not offer.
export class CursorQueryDto {
  // load the items older than this id. missing means "start at the newest item".
  // @IsOptional() lets it be missing. @ValidateBy() runs the cursor check: digits only, inside the bigint range.
  // it stays text here, because a bigint cannot travel through the validation step. the paging helper makes the bigint.
  // "$property" in the message is replaced with the field name, and the error list then shows it as before_id.
  @IsOptional()
  @ValidateBy({
    name: 'isCursorId',
    validator: {
      validate: (value: unknown) => isCursorIdText(value),
      defaultMessage: () => '$property must be an id written as digits, like 9007',
    },
  })
  beforeId?: string;

  // how many items the page holds. a missing or bad value becomes 30, and a big value is cut down to 50.
  // @IsOptional() marks it as an allowed key. the paging helper does the fixing.
  @IsOptional()
  limit?: unknown;
}
