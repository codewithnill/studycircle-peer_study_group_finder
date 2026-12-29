// borrows the checks for the search words.
import { IsOptional, IsString, MaxLength } from 'class-validator';
// borrows the "page" and "limit" input.
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';

// the input of the chat list: the page, and optional words to search for in the group name.
export class InboxQueryDto extends PaginationQueryDto {
  // @IsOptional() allows the field to be left out.
  @IsOptional()
  // @IsString() accepts text only.
  @IsString()
  // safety: a short limit stops very long input.
  @MaxLength(100)
  search?: string;
}
