// imports "Transform". it runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators. each one adds one rule to a field.
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
// imports the fixed group status words from the generated client.
import { GroupStatus } from '../../generated/prisma/client';
// imports the largest id an integer column can hold.
import { MAX_INT_ID } from '../../common/constants';
// imports the shared paging query, so "page" and "limit" are allowed keys too.
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
// imports the shared text cleaner. "" and "   " become null.
import { trimToNull } from '../../common/utils/text-transforms';
// imports the two small cleaners for values from the address.
import { emptyToUndefined, queryWholeNumber } from './query-transforms';
// imports the longest allowed search text.
import { ADMIN_GROUP_SEARCH_MAX_LENGTH } from '../admin.constants';

// the query of GET /admin/groups. every filter is optional.
export class ListGroupsDto extends PaginationQueryDto {
  // words to look for in the group name, the topic, or the leader's name.
  // @IsOptional() skips the checks when the field is missing or null.
  // @Transform(trimToNull) turns an empty box into "no search".
  // @IsString() and @MaxLength() allow only text that is not too long.
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(ADMIN_GROUP_SEARCH_MAX_LENGTH)
  q?: string | null;

  // only groups with this status. the admin may also ask for "removed".
  // @IsEnum() allows only the words in the GroupStatus list.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(GroupStatus)
  status?: GroupStatus;

  // only groups of this subject. the client sends it as subject_id.
  // @IsInt(), @Min() and @Max() allow only a real row id.
  @IsOptional()
  @Transform(queryWholeNumber)
  @IsInt()
  @Min(1)
  @Max(MAX_INT_ID)
  subjectId?: number;

  // "?flagged=true" keeps only flagged groups, and "false" only the others. no value means both.
  // a value in an address is always text, so the two words are checked as text.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(['true', 'false'])
  flagged?: 'true' | 'false';
}
