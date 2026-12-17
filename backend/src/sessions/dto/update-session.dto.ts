// import: "Transform" changes a value before the checks run. here it trims spaces from text.
import { Transform } from 'class-transformer';
// imports: the checks from class-validator. "ValidateIf" runs the other checks only when its test is true.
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
  ValidateIf,
} from 'class-validator';
// import: the two mode words from the generated client, never typed by hand.
import { Mode } from '../../generated/prisma/client';
// import: the two shared trim helpers.
import { trimText, trimToNull } from '../../common/utils/text-transforms';
// import: the shared limits and field messages for sessions, the same ones the create form uses.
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

// checks whether a value was sent at all. "undefined" means the key was missing from the body.
// it is used with @ValidateIf() for fields that may be missing but may never be null.
const wasSent = (_object: object, value: unknown): boolean => value !== undefined;

// the body of PATCH /api/v1/sessions/:id. every field is optional: a missing field is not changed.
// this is a separate class from CreateSessionDto on purpose (course rule: separate create and update dtos).
// two kinds of optional field exist here:
// 1. fields that can be cleared (topic, description, location, meeting_link): null means "make it empty".
//    they use @IsOptional(), which skips the checks for both a missing value and null.
// 2. fields that can never be empty (title, scheduled_at, duration_minutes, mode): they may be missing, but null is refused.
//    they use @ValidateIf(wasSent), which skips the checks only for a missing value, so null still fails @IsString() and friends.
// safety: the global validation pipe refuses any other key, so "status" can never be changed through this route.
// the status changes only through the cancel and complete routes, which follow the fixed rules.
export class UpdateSessionDto {
  // a new session name. may be missing, never null.
  @Transform(trimText)
  // @ValidateIf(wasSent) runs the checks below only when the key was sent.
  @ValidateIf(wasSent)
  @IsString()
  @Length(SESSION_TITLE_MIN_LENGTH, SESSION_TITLE_MAX_LENGTH)
  title?: string;

  // a new topic. null clears it.
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(SESSION_TOPIC_MAX_LENGTH)
  topic?: string | null;

  // new details. null clears them.
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(SESSION_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  // a new start time, with a time zone. the service checks that it is in the future only when it really changes.
  @ValidateIf(wasSent)
  @IsString()
  @Matches(DATE_TIME_WITH_ZONE_PATTERN, { message: DATE_TIME_WITH_ZONE_MESSAGE })
  @IsISO8601({ strict: true }, { message: DATE_TIME_WITH_ZONE_MESSAGE })
  scheduledAt?: string;

  // a new length in minutes. may be missing, never null (decision 3).
  @ValidateIf(wasSent)
  @IsInt()
  @Min(SESSION_DURATION_MIN_MINUTES)
  @Max(SESSION_DURATION_MAX_MINUTES)
  durationMinutes?: number;

  // a new mode. when it changes, the service checks the place and link rule against the new mode.
  @ValidateIf(wasSent)
  @IsEnum(Mode)
  mode?: Mode;

  // a new place. null clears it (needed when a session moves online).
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(SESSION_LOCATION_MAX_LENGTH)
  location?: string | null;

  // a new link. null clears it (needed when a session moves to a room).
  @Transform(trimToNull)
  @IsOptional()
  // safety: only "https://" links, the same rule as the create form.
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: MEETING_LINK_FORMAT_MESSAGE })
  @MaxLength(SESSION_MEETING_LINK_MAX_LENGTH)
  meetingLink?: string | null;
}
