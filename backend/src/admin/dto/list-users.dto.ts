// imports "Transform". it runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators. each one adds one rule to a field.
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
// imports the fixed role and status words from the generated client, so they are never typed by hand.
import { Role, UserStatus } from '../../generated/prisma/client';
// imports the shared paging query, so "page" and "limit" are allowed keys too.
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
// imports the shared text cleaner. "" and "   " become null.
import { trimToNull } from '../../common/utils/text-transforms';
// imports the small cleaner for empty dropdown values.
import { emptyToUndefined } from './query-transforms';
// imports the longest allowed search text.
import { ADMIN_USER_SEARCH_MAX_LENGTH } from '../admin.constants';

// the query of GET /admin/users. every filter is optional.
// safety: any key that is not listed here or in PaginationQueryDto is refused with 400.
export class ListUsersDto extends PaginationQueryDto {
  // words to look for in the name or the email.
  // @IsOptional() skips the checks when the field is missing or null.
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(ADMIN_USER_SEARCH_MAX_LENGTH)
  q?: string | null;

  // only students or only admins. @IsEnum() allows only the words in the Role list.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(Role)
  role?: Role;

  // only active or only suspended accounts.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(UserStatus)
  status?: UserStatus;
}
