// imports "Transform". it changes a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators. each one is a rule for one field.
import { IsInt, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
// imports the helper that trims text and turns empty text into null.
import { trimToNull } from '../../common/utils/text-transforms';
// imports the limits.
import { REVIEW_COMMENT_MAX_LENGTH, REVIEW_RATING_MAX, REVIEW_RATING_MIN } from '../reviews.constants';

// the body of "POST /sessions/:id/reviews".
export class CreateReviewDto {
  // the stars. @IsInt() refuses half stars and text, and @Min() and @Max() keep it from 1 to 5.
  @IsInt()
  @Min(REVIEW_RATING_MIN)
  @Max(REVIEW_RATING_MAX)
  rating: number;

  // the comment is optional. @ValidateIf() skips the checks when there is none.
  @Transform(trimToNull)
  @ValidateIf((dto: CreateReviewDto) => dto.comment != null)
  @IsString()
  @MaxLength(REVIEW_COMMENT_MAX_LENGTH)
  comment?: string | null;
}

// the body of "PATCH /reviews/:id". every field is optional here.
export class UpdateReviewDto {
  // checked only when sent. null is refused, because a review always has stars.
  @ValidateIf((dto: UpdateReviewDto) => dto.rating !== undefined)
  @IsInt()
  @Min(REVIEW_RATING_MIN)
  @Max(REVIEW_RATING_MAX)
  rating?: number;

  // null or empty text takes the comment away. a field that is not sent stays as it is.
  @Transform(trimToNull)
  @ValidateIf((dto: UpdateReviewDto) => dto.comment != null)
  @IsString()
  @MaxLength(REVIEW_COMMENT_MAX_LENGTH)
  comment?: string | null;
}
