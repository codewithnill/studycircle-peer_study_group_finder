// imports "Transform". it runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators. each one adds one rule to a field.
import { IsOptional, IsString, MaxLength } from 'class-validator';
// imports the shared paging query, so "page" and "limit" are allowed keys too.
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
// imports the shared text cleaner. "" and "   " become null.
import { trimToNull } from '../../common/utils/text-transforms';
// imports the longest allowed search text.
import { ADMIN_SUBJECT_SEARCH_MAX_LENGTH } from '../admin.constants';

// the query of GET /admin/subjects. the search is optional.
// safety: any key that is not listed here or in PaginationQueryDto is refused with 400.
export class ListSubjectsDto extends PaginationQueryDto {
  // words to look for in the name, the category, or the course code.
  // @IsOptional() skips the checks when the field is missing or null.
  // @Transform(trimToNull) turns an empty box into "no search".
  // @IsString() and @MaxLength() allow only a short text.
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(ADMIN_SUBJECT_SEARCH_MAX_LENGTH)
  q?: string | null;
}
