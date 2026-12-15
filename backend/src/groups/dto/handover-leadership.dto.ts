// imports: the checks from class-validator. each one is a decorator that adds one rule to the field below it.
// "IsInt" means a whole number, "Min" and "Max" set the allowed range.
import { IsInt, Max, Min } from 'class-validator';
// import: the largest id an integer column can hold, so a huge number never reaches prisma.
import { MAX_INT_ID } from '../../common/constants';

// the body of POST /api/v1/groups/:id/handover, for example { "new_leader_id": 7 }.
// the frontend sends snake_case. the shared pipe turns "new_leader_id" into "newLeaderId" before these checks run.
// safety: the global validation pipe refuses any other key, so a client cannot sneak in a field like "role".
export class HandoverLeadershipDto {
  // the user id of the active member who will become the leader.
  // @IsInt() refuses text like "7" and decimals like 7.5. the frontend sends a real number.
  @IsInt()
  // @Min(1) refuses 0 and negative numbers, because ids start at 1.
  @Min(1)
  // @Max() refuses a number bigger than the integer column, which would make prisma throw a 500 error.
  @Max(MAX_INT_ID)
  newLeaderId!: number;
}
