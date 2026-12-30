// imports "Transform". it changes a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators.
import { IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
// imports the fixed words from the schema.
import { ReportStatus, ReportTargetType } from '../../generated/prisma/client';
// imports the fixed log words and report reasons.
import {
  ADMIN_ACTION_VALUES,
  ADMIN_TARGET_TYPE_VALUES,
  AdminAction,
  AdminTargetType,
} from '../../common/constants/admin-actions';
import { REPORT_REASON_VALUES, ReportReason } from '../../common/constants/report-reasons';
// imports the shared "?page=&limit=" shape.
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
// imports the helper that removes spaces at both ends.
import { trimText } from '../../common/utils/text-transforms';
// imports the fixed words of this area.
import { MODERATION_NOTE_MAX_LENGTH, REPORT_SORTS, ReportSort, RESOLVE_ACTIONS, ResolveAction } from '../moderation.constants';
// imports the helper that treats "?status=" as no filter.
import { emptyToUndefined } from './query-transforms';

// the body of suspend, delete, remove, and flag: the admin must say why.
export class ModerationReasonDto {
  // required text. a text of only spaces counts as empty.
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MODERATION_NOTE_MAX_LENGTH)
  reason: string;
}

// the body of "dismiss": a note that says why no problem was found.
export class DismissReportDto {
  // the same rules as "reason" above: trimmed, required, and not too long.
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MODERATION_NOTE_MAX_LENGTH)
  note: string;
}

// the body of "resolve": the note, plus what to do. "extends" reuses the note rule above.
export class ResolveReportDto extends DismissReportDto {
  // @IsIn() allows only the four fixed words.
  @IsIn(RESOLVE_ACTIONS)
  action: ResolveAction;
}

// the query of the reports queue.
export class ListReportsDto extends PaginationQueryDto {
  // without a value, only open reports are shown. the word "all" shows every status.
  // @IsIn() allows only the three status words of the schema, and "all".
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn([...Object.values(ReportStatus), 'all'])
  status?: ReportStatus | 'all';

  // keeps only one kind of thing, for example messages. "?target_type=" means no filter.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(ReportTargetType)
  targetType?: ReportTargetType;

  // keeps only one reason, for example spam.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(REPORT_REASON_VALUES)
  reason?: ReportReason;

  // the order of the list: "oldest" (the default) or "newest".
  // safety: only these two words are accepted, so no other text can reach the database query.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(REPORT_SORTS)
  sort?: ReportSort;
}

// the query of the activity log.
export class ListActionsDto extends PaginationQueryDto {
  // keeps only one kind of action.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(ADMIN_ACTION_VALUES)
  action?: AdminAction;

  // keeps only actions on one kind of thing.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(ADMIN_TARGET_TYPE_VALUES)
  targetType?: AdminTargetType;
}
