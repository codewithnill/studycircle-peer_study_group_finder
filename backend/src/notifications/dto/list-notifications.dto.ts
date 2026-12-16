// import: "Transform" changes a value before the checks run. here it turns an empty value into null.
import { Transform } from 'class-transformer';
// imports: the checks from class-validator. "IsIn" allows only the words in a given list.
import { IsIn, IsOptional } from 'class-validator';
// import: the shared page query shape. this class extends it, so "page" and "limit" are allowed keys too.
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
// import: the shared trim helper. it turns "" into null.
import { trimToNull } from '../../common/utils/text-transforms';
// import: the two allowed words for the filter.
import { UNREAD_FILTER_VALUES } from '../notifications.constants';

// the query of GET /api/v1/users/me/notifications, for example ?unread=true&page=2.
// "extends PaginationQueryDto" means this class starts with "page" and "limit", and adds "unread".
// safety: the global validation pipe refuses any other query key.
export class ListNotificationsDto extends PaginationQueryDto {
  // "true" shows only unread notifications. it stays text, because every value in the address arrives as text.
  // @Transform(trimToNull) turns an empty value ("?unread=") into null, which means "no filter" (api shape, section 4).
  @Transform(trimToNull)
  // @IsOptional() skips the check when the value is missing or null.
  @IsOptional()
  // @IsIn() allows only "true" and "false". any other word, or a repeated key, gives 400.
  @IsIn(UNREAD_FILTER_VALUES)
  unread?: string | null;
}
