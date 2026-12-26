// imports "Transform". it runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators. each one adds one rule to a field.
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
// imports the fixed group status words from the generated client.
import { GroupStatus } from '../../generated/prisma/client';
// imports the largest id an integer column can hold.
import { MAX_INT_ID } from '../../common/constants';
// imports the shared paging query, so "page" and "limit" are allowed keys too.
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
// imports the two small cleaners for values from the address.
import { emptyToUndefined, queryWholeNumber } from './query-transforms';

// the query of GET /admin/groups. both filters are optional.
export class ListGroupsDto extends PaginationQueryDto {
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
}
