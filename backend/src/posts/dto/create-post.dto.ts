// import: "Transform" changes a value before the checks run. here it trims spaces from text.
import { Transform } from 'class-transformer';
// imports: the checks from class-validator. each one is a decorator that adds one rule to the field below it.
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
// import: the two shared trim helpers. "trimText" for required text, "trimToNull" for optional text.
import { trimText, trimToNull } from '../../common/utils/text-transforms';
// import: the shared limits for posts.
import { POST_BODY_MAX_LENGTH, POST_BODY_MIN_LENGTH, POST_TITLE_MAX_LENGTH } from '../posts.constants';

// the body of POST /api/v1/groups/:id/posts, for example { "title": "Exam tips", "body": "Bring a calculator." }.
// safety: the global validation pipe refuses any other key, so a client cannot sneak in "is_pinned" or "author_id".
// a pin is set only through the pin route, which only the leader may use.
// this class is only for creating. editing has its own class (UpdatePostDto), because there every field is optional.
export class CreatePostDto {
  // an optional short heading for the post.
  // @Transform(trimToNull) turns empty text into null, so "" and null both mean "no title".
  @Transform(trimToNull)
  // @IsOptional() skips the checks below when the value is missing or null.
  @IsOptional()
  // @IsString() refuses a number or a list.
  @IsString()
  // @MaxLength() sets the biggest number of characters. it matches the title column.
  @MaxLength(POST_TITLE_MAX_LENGTH)
  title?: string | null;

  // the post itself, as plain text.
  // safety: the frontend must show it as plain text, never as html, so a post can never run code in a browser (xss).
  // @Transform(trimText) removes outer spaces first, so a body of only spaces becomes "" and the length check refuses it.
  @Transform(trimText)
  @IsString()
  // @Length() sets the smallest and biggest number of characters (1 to 2000).
  @Length(POST_BODY_MIN_LENGTH, POST_BODY_MAX_LENGTH)
  body!: string;
}
