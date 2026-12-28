// imports "Transform". it changes a value before the checks run.
import { Transform, TransformFnParams } from 'class-transformer';
// imports the check decorators. each one is a rule for one field.
import { IsEnum, IsIn, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';
// imports the five kinds of things that can be reported, as made by prisma.
import { ReportTargetType } from '../../generated/prisma/client';
// imports the five fixed reasons.
import { REPORT_REASONS, REPORT_REASON_VALUES, ReportReason } from '../../common/constants/report-reasons';
// imports the helper that trims text and turns empty text into null.
import { trimToNull } from '../../common/utils/text-transforms';
// imports the limits and sentences of this module.
import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_DETAILS_MESSAGE,
  REPORT_TARGET_ID_MESSAGE,
  REPORT_TARGET_ID_PATTERN,
} from '../reports.constants';

// turns a number into text, so "12" and 12 are read the same way.
// a chat message id is sent as text by the api, and other ids are sent as numbers.
function idToText({ value }: TransformFnParams): unknown {
  return typeof value === 'number' ? String(value) : value;
}

// the body of "POST /reports".
export class CreateReportDto {
  // what kind of thing is reported: user, group, message, post, or file.
  // @IsEnum() allows only those words.
  @IsEnum(ReportTargetType)
  targetType: ReportTargetType;

  // the id of that thing. @Matches() allows digits only.
  @Transform(idToText)
  @Matches(REPORT_TARGET_ID_PATTERN, { message: REPORT_TARGET_ID_MESSAGE })
  targetId: string;

  // why it is reported. @IsIn() allows only the five fixed words.
  @IsIn(REPORT_REASON_VALUES)
  reason: ReportReason;

  // extra words. @ValidateIf() runs the checks below only when the reason is "other" or some text was sent.
  @Transform(trimToNull)
  @ValidateIf((dto: CreateReportDto) => dto.reason === REPORT_REASONS.OTHER || dto.details != null)
  // @IsString() refuses a missing text, and @MaxLength() refuses a text that is too long.
  @IsString({ message: REPORT_DETAILS_MESSAGE })
  @MaxLength(REPORT_DETAILS_MAX_LENGTH, { message: REPORT_DETAILS_MESSAGE })
  details?: string | null;
}
