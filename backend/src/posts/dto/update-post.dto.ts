// import: "Transform" changes a value before the checks run. here it trims spaces from text.
import { Transform } from 'class-transformer';
// imports: the checks from class-validator. "ValidateIf" runs the other checks only when its test is true.
import { IsOptional, IsString, Length, MaxLength, ValidateIf } from 'class-validator';
// import: the two shared trim helpers.
import { trimText, trimToNull } from '../../common/utils/text-transforms';
// import: the shared limits for posts, the same ones the create form uses.
import { POST_BODY_MAX_LENGTH, POST_BODY_MIN_LENGTH, POST_TITLE_MAX_LENGTH } from '../posts.constants';

// checks whether a value was sent at all. "undefined" means the key was missing from the body.
// it is used with @ValidateIf() for a field that may be missing but may never be null.
const wasSent = (_object: object, value: unknown): boolean => value !== undefined;

// the body of PATCH /api/v1/posts/:id. both fields are optional: a missing field is not changed.
// this is a separate class from CreatePostDto on purpose (course rule: separate create and update dtos).
// the title can be cleared with null. the body can never be empty, so null is refused for it.
// safety: the global validation pipe refuses any other key, so a pin can never change through this route.
export class UpdatePostDto {
  // a new title. null clears it.
  // @Transform(trimToNull) turns empty text into null. @IsOptional() skips the checks for a missing value or null.
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(POST_TITLE_MAX_LENGTH)
  title?: string | null;

  // a new body. may be missing, never null or empty.
  @Transform(trimText)
  // @ValidateIf(wasSent) runs the checks below only when the key was sent, so null still fails @IsString().
  @ValidateIf(wasSent)
  @IsString()
  @Length(POST_BODY_MIN_LENGTH, POST_BODY_MAX_LENGTH)
  body?: string;
}
