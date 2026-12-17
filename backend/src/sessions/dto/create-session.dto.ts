// import: "Transform" changes a value before the checks run. here it trims spaces from text.
import { Transform } from 'class-transformer';
// imports: the checks from class-validator. each one is a decorator that adds one rule to the field below it.
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
// import: the two mode words ("online" and "in_person") from the generated client, never typed by hand.
import { Mode } from '../../generated/prisma/client';
// import: the two shared trim helpers. "trimText" for required text, "trimToNull" for optional text.
import { trimText, trimToNull } from '../../common/utils/text-transforms';
// import: the shared limits and field messages for sessions.
import {
  DATE_TIME_WITH_ZONE_MESSAGE,
  DATE_TIME_WITH_ZONE_PATTERN,
  MEETING_LINK_FORMAT_MESSAGE,
  SESSION_DESCRIPTION_MAX_LENGTH,
  SESSION_DURATION_MAX_MINUTES,
  SESSION_DURATION_MIN_MINUTES,
  SESSION_LOCATION_MAX_LENGTH,
  SESSION_MEETING_LINK_MAX_LENGTH,
  SESSION_TITLE_MAX_LENGTH,
  SESSION_TITLE_MIN_LENGTH,
  SESSION_TOPIC_MAX_LENGTH,
} from '../sessions.constants';

// the body of POST /api/v1/groups/:id/sessions.
// the frontend sends snake_case. the shared pipe turns "scheduled_at" into "scheduledAt" before these checks run.
// safety: the global validation pipe refuses any other key, so a client cannot sneak in a field like "status" or "created_by".
// this class is only for creating. editing has its own class (UpdateSessionDto), because there every field is optional.
// two rules need more than one field at a time (the place and link rule, and "the start is in the future"),
// so the sessions service checks them, not this class.
export class CreateSessionDto {
  // the session name, for example "Linked list practice".
  // @Transform(trimText) removes outer spaces first, so "   " becomes "" and the length check refuses it.
  @Transform(trimText)
  // @IsString() refuses a number or a list.
  @IsString()
  // @Length() sets the smallest and biggest number of characters.
  @Length(SESSION_TITLE_MIN_LENGTH, SESSION_TITLE_MAX_LENGTH)
  title!: string;

  // what will be studied. optional.
  // @Transform(trimToNull) turns empty text into null, so "" and null both mean "no topic".
  @Transform(trimToNull)
  // @IsOptional() skips the checks below when the value is missing or null.
  @IsOptional()
  @IsString()
  // @MaxLength() sets the biggest number of characters.
  @MaxLength(SESSION_TOPIC_MAX_LENGTH)
  topic?: string | null;

  // extra details, like what to bring. optional.
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(SESSION_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  // the start date and time, with a time zone, for example "2026-12-20T18:00:00+06:00".
  // it stays text here. the service turns it into a date and checks that it is in the future.
  @IsString()
  // @Matches() checks the text against a pattern (a regular expression). here: a time zone must be at the end.
  @Matches(DATE_TIME_WITH_ZONE_PATTERN, { message: DATE_TIME_WITH_ZONE_MESSAGE })
  // @IsISO8601() checks that the date itself is real. "strict" refuses impossible dates, like month 13.
  @IsISO8601({ strict: true }, { message: DATE_TIME_WITH_ZONE_MESSAGE })
  scheduledAt!: string;

  // how long the session lasts, in minutes. required (decision 3).
  // @IsInt() refuses text like "90" and decimals like 90.5. the frontend sends a real number.
  @IsInt()
  // @Min() and @Max() set the allowed range: 15 minutes to 8 hours.
  @Min(SESSION_DURATION_MIN_MINUTES)
  @Max(SESSION_DURATION_MAX_MINUTES)
  durationMinutes!: number;

  // online or in person. the session's mode may differ from the group's mode.
  // @IsEnum() allows only the words in the Mode list.
  @IsEnum(Mode)
  mode!: Mode;

  // the place to meet. required for an in-person session, and must be empty for an online one (checked in the service).
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(SESSION_LOCATION_MAX_LENGTH)
  location?: string | null;

  // the meeting link. required for an online session, and must be empty for an in-person one (checked in the service).
  @Transform(trimToNull)
  @IsOptional()
  // @IsUrl() checks that the text is a real web address.
  // safety: only "https://" is allowed. this blocks harmful links like "javascript:..." that could run code
  // when a member clicks them, and plain "http://" links that can be read by others on the same network.
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: MEETING_LINK_FORMAT_MESSAGE })
  @MaxLength(SESSION_MEETING_LINK_MAX_LENGTH)
  meetingLink?: string | null;
}
