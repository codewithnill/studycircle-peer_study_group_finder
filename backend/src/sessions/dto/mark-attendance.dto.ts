// import: "Type" tells class-transformer which class each item of a list should become, so the nested checks can run.
import { Type } from 'class-transformer';
// imports: the checks from class-validator. "ValidateNested" runs the checks of each item inside the list.
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
// import: the largest id an integer column can hold, so a huge number never reaches prisma.
import { MAX_INT_ID } from '../../common/constants';
// import: the most people in one list.
import { ATTENDANCE_RECORDS_MAX } from '../sessions.constants';

// one line of the attendance list: one person, and whether they came.
// the frontend sends { "user_id": 5, "attended": true }. the shared pipe turns "user_id" into "userId".
export class AttendanceRecordDto {
  // the person's user id.
  // @IsInt() refuses text and decimals. @Min(1) refuses 0 and negative numbers, because ids start at 1.
  @IsInt()
  @Min(1)
  // @Max() refuses a number bigger than the integer column, which would make prisma throw a 500 error.
  @Max(MAX_INT_ID)
  userId!: number;

  // true when the person came, false when they did not.
  // @IsBoolean() refuses text like "yes" and numbers like 1.
  @IsBoolean()
  attended!: boolean;
}

// the body of PUT /api/v1/sessions/:id/attendance, for example
// { "records": [ { "user_id": 5, "attended": true }, { "user_id": 7, "attended": false } ] }.
// it is a PUT because it sets the marks for the people in the list. sending the same list twice gives the same result.
// safety: the global validation pipe refuses any other key, on the outer object and on each line.
export class MarkAttendanceDto {
  // @IsArray() refuses anything that is not a list.
  @IsArray()
  // @ArrayMinSize(1) refuses an empty list, which would change nothing.
  @ArrayMinSize(1)
  // @ArrayMaxSize() refuses a list longer than the biggest group.
  @ArrayMaxSize(ATTENDANCE_RECORDS_MAX)
  // @ValidateNested({ each: true }) checks every line against the rules of AttendanceRecordDto.
  @ValidateNested({ each: true })
  // @Type() turns each plain line into an AttendanceRecordDto, which is needed before the nested checks can run.
  @Type(() => AttendanceRecordDto)
  records!: AttendanceRecordDto[];
}
