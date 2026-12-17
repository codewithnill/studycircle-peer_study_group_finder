// import: "Transform" changes a value before the checks run. here it trims spaces from text.
import { Transform } from 'class-transformer';
// imports: the checks from class-validator.
import { IsOptional, IsString, MaxLength } from 'class-validator';
// import: the shared trim helper for optional text.
import { trimToNull } from '../../common/utils/text-transforms';
// import: the size of the cancel_reason column.
import { SESSION_CANCEL_REASON_MAX_LENGTH } from '../sessions.constants';

// the body of POST /api/v1/sessions/:id/cancel, for example { "cancel_reason": "The exam moved" }.
// the whole body may be empty, because the reason is optional (decision 6).
// safety: the global validation pipe refuses any other key.
export class CancelSessionDto {
  // why the session was called off. members see it in the session list.
  // @Transform(trimToNull) turns empty text into null, so an empty box means "no reason".
  @Transform(trimToNull)
  // @IsOptional() skips the checks below when the value is missing or null.
  @IsOptional()
  @IsString()
  @MaxLength(SESSION_CANCEL_REASON_MAX_LENGTH)
  cancelReason?: string | null;
}
