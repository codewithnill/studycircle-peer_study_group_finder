// imports "Transform". it runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators.
import { IsBoolean, IsInt, IsNotEmpty, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
// imports the shared text cleaner.
import { trimText } from '../../common/utils/text-transforms';
// imports the limits.
import {
  LEVEL_DESCRIPTION_MAX_LENGTH,
  LEVEL_NAME_MAX_LENGTH,
  LEVEL_SORT_ORDER_MAX,
} from '../admin.constants';

// the body of PATCH /admin/levels/:id. every field is optional, but none of them may be null.
export class UpdateLevelDto {
  // a new name. @ValidateIf() skips only a missing value.
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(LEVEL_NAME_MAX_LENGTH)
  name?: string;

  // a new description.
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(LEVEL_DESCRIPTION_MAX_LENGTH)
  description?: string;

  // a new place in menus.
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(LEVEL_SORT_ORDER_MAX)
  sortOrder?: number;

  // false hides the level, and true shows it again.
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
