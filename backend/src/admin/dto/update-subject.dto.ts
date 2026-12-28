// imports "Transform". it runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators. "ValidateIf" runs the checks only when its test says so.
import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';
// imports the shared text cleaners.
import { trimText, trimToNull } from '../../common/utils/text-transforms';
// imports the column size limits.
import {
  SUBJECT_CATEGORY_MAX_LENGTH,
  SUBJECT_COURSE_CODE_CAPITALS_MESSAGE,
  SUBJECT_COURSE_CODE_MAX_LENGTH,
  SUBJECT_COURSE_CODE_PATTERN,
  SUBJECT_NAME_MAX_LENGTH,
} from '../admin.constants';

// the body of PATCH /admin/subjects/:id. every field is optional, and only sent fields change.
export class UpdateSubjectDto {
  // a new name. @ValidateIf() skips only a missing value, so null is still refused.
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SUBJECT_NAME_MAX_LENGTH)
  name?: string;

  // a new category. null or "" clears it.
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(SUBJECT_CATEGORY_MAX_LENGTH)
  category?: string | null;

  // a new course code. null or "" clears it.
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(SUBJECT_COURSE_CODE_MAX_LENGTH)
  // @Matches() refuses a small letter. the code is not changed by the server.
  @Matches(SUBJECT_COURSE_CODE_PATTERN, { message: SUBJECT_COURSE_CODE_CAPITALS_MESSAGE })
  courseCode?: string | null;

  // false hides the subject, and true shows it again. the client sends is_active.
  // @IsBoolean() allows only true or false.
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
