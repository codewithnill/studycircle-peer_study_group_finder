// import: "Transform" changes a value before the checks run. here it turns an empty value into null.
import { Transform } from 'class-transformer';
// imports: the checks from class-validator. "IsIn" allows only the words in a given list.
import { IsIn, IsOptional } from 'class-validator';
// import: the shared page query shape. this class extends it, so "page" and "limit" are allowed keys too.
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
// import: the shared trim helper. it turns "" into null.
import { trimToNull } from '../../common/utils/text-transforms';
// import: the two allowed "when" words and their type.
import { SESSION_LIST_WHEN_VALUES, SessionListWhen } from '../sessions.constants';

// the query of GET /api/v1/groups/:id/sessions, for example ?when=past&page=2.
// "extends PaginationQueryDto" means this class starts with "page" and "limit", and adds "when".
// safety: the global validation pipe refuses any other query key.
export class ListGroupSessionsDto extends PaginationQueryDto {
  // "upcoming" (the default) or "past".
  // @Transform(trimToNull) turns an empty value ("?when=") into null, which means "no filter" (api shape, section 4).
  @Transform(trimToNull)
  // @IsOptional() skips the check when the value is missing or null. the service then uses "upcoming".
  @IsOptional()
  // @IsIn() allows only "upcoming" and "past". any other word, or a repeated key, gives 400.
  @IsIn(SESSION_LIST_WHEN_VALUES)
  when?: SessionListWhen | null;
}
