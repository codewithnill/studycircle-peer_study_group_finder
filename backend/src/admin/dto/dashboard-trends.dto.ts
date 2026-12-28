// imports "Transform". it runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators. each one adds one rule to a field.
import { IsIn, IsOptional } from 'class-validator';
// imports the three allowed range words.
import { DASHBOARD_RANGES, type DashboardRange } from '../dashboard-range';
// imports the cleaner that treats an empty value as missing.
import { emptyToUndefined } from './query-transforms';

// the query of GET /admin/dashboard/trends.
export class DashboardTrendsDto {
  // the time range. a missing value means twelve months.
  // @IsIn() allows only the listed words. safety: any other text is refused with 400.
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(DASHBOARD_RANGES)
  range?: DashboardRange;
}
