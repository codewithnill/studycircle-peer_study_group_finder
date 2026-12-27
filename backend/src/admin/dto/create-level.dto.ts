// imports "Transform". it runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators.
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
// imports the shared text cleaner.
import { trimText } from '../../common/utils/text-transforms';
// imports the limits.
import {
  LEVEL_DESCRIPTION_MAX_LENGTH,
  LEVEL_NAME_MAX_LENGTH,
  LEVEL_SORT_ORDER_MAX,
} from '../admin.constants';

// the body of POST /admin/levels.
export class CreateLevelDto {
  // the level name. it is required.
  // @IsNotEmpty() refuses a name that is empty after trimming.
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(LEVEL_NAME_MAX_LENGTH)
  name!: string;

  // a short note, so everyone picks a level the same way. it is required.
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(LEVEL_DESCRIPTION_MAX_LENGTH)
  description!: string;

  // the place in menus. a smaller number shows first. the client sends sort_order.
  // @ValidateIf() lets it be missing. the database then uses 0.
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(LEVEL_SORT_ORDER_MAX)
  sortOrder?: number;
}
