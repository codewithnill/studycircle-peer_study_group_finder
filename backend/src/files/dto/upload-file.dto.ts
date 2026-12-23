// borrows "Transform", which changes a value before it is checked.
import { Transform } from 'class-transformer';
// borrows the checks: the field may be missing, must be text, and has a longest size.
import { IsOptional, IsString, MaxLength } from 'class-validator';
// borrows the longest sizes of the two text fields.
import { FILE_DESCRIPTION_MAX_LENGTH, FILE_TITLE_MAX_LENGTH } from '../files.constants';

// cuts outer spaces. a value with only spaces counts as not sent.
function trimToUndefined({ value }: { value: unknown }): unknown {
  // a value that is not text is left alone, so the text check can refuse it.
  if (typeof value !== 'string') {
    return value;
  }
  return value.trim() || undefined;
}

// the text fields that come with an upload. the file itself is handled separately.
export class UploadFileDto {
  // @Transform() runs the trim. @IsOptional() allows a missing value.
  // @IsString() asks for text. @MaxLength() limits the size.
  @Transform(trimToUndefined)
  @IsOptional()
  @IsString({ message: 'title must be text' })
  @MaxLength(FILE_TITLE_MAX_LENGTH, { message: `title can be at most ${FILE_TITLE_MAX_LENGTH} characters` })
  title?: string;

  // the same four decorators, with a longer limit.
  @Transform(trimToUndefined)
  @IsOptional()
  @IsString({ message: 'description must be text' })
  @MaxLength(FILE_DESCRIPTION_MAX_LENGTH, {
    message: `description can be at most ${FILE_DESCRIPTION_MAX_LENGTH} characters`,
  })
  description?: string;
}