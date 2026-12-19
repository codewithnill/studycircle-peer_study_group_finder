// imports: the checks from class-validator. each one adds one rule to the field under it.
import { IsInt, Max, Min } from 'class-validator';
// import: the largest value of an integer id column, so a too-big number never reaches the database.
import { MAX_INT_ID } from '../../common/constants';

// the data of the "join_group" and "leave_group" events: { "group_id": 26 }.
// the key arrives in snake_case. the chat payload reader changes it to camelCase (groupId) before these checks run.
export class ChatGroupDto {
  // the group to join or leave.
  // @IsInt() refuses a decimal, a word, and a number written as text ("26"), the same as a json body on an http route.
  // @Min(1) and @Max() keep it inside the range of a real id.
  @IsInt()
  @Min(1)
  @Max(MAX_INT_ID)
  groupId: number;
}
