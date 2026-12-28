// imports "Transform". it runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators. each one adds one rule to a field.
import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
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

// the body of POST /admin/subjects.
// safety: any other key, such as "is_active" or "id", is refused with 400.
export class CreateSubjectDto {
  // the subject name. it is required.
  // @Transform(trimText) removes outer spaces, and @IsNotEmpty() then refuses an empty name.
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SUBJECT_NAME_MAX_LENGTH)
  name!: string;

  // a bigger group, like "Computer Science". it is optional.
  // @IsOptional() skips the checks when the value is missing or null.
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(SUBJECT_CATEGORY_MAX_LENGTH)
  category?: string | null;

  // the course code, like "CSC3215". the client sends course_code. it is optional.
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(SUBJECT_COURSE_CODE_MAX_LENGTH)
  // @Matches() refuses a small letter. the code is not changed by the server.
  @Matches(SUBJECT_COURSE_CODE_PATTERN, { message: SUBJECT_COURSE_CODE_CAPITALS_MESSAGE })
  courseCode?: string | null;
}
