// imports: the decorators for the controller, the routes, the status code, and the request parts.
// "Delete" answers to the http DELETE method. "HttpCode" sets the status code of a route.
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
// import: "Throttle" sets a rate limit for one route, in place of the default 100 per minute.
import { Throttle } from '@nestjs/throttler';
// import: the decorator that gives the logged-in person, and its type.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// import: the safe id pipe. it turns an id from the address into a number, or gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// import: the handover body. it is a class, so the validation pipe can check the input against its rules.
import { HandoverLeadershipDto } from './dto/handover-leadership.dto';
// import: the 404 messages the id pipe uses for a bad group id and a bad member id.
import { GROUP_NOT_FOUND_MESSAGE, MEMBER_NOT_FOUND_MESSAGE } from './groups.constants';
// import: the service does the real work.
import { GroupMembersService } from './group-members.service';

// @Controller('groups') makes every route in this class start with "groups", like the groups controller.
// two controllers may share the same start of the address. nestjs matches each full path on its own.
// the global prefix adds "/api/v1" in front, so the routes are /api/v1/groups/:id/...
@Controller('groups')
// the group members controller. it stays thin on purpose: read the input, call the service, give back the result.
// safety: no route here has @Public(), so the global login guard protects every one of them.
export class GroupMembersController {
  // the constructor receives the group members service from nestjs.
  constructor(private readonly members: GroupMembersService) {}

  // an active member sees the active members of the group, the leader first.
  // @Get(':id/members') answers to GET /api/v1/groups/12/members. it uses the default limit of 100 per minute.
  @Get(':id/members')
  listMembers(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
  ) {
    return this.members.listMembers(groupId, user.userId);
  }

  // the logged-in person leaves the group. if the leader leaves, the next leader is chosen automatically.
  // @Post(':id/leave') answers to POST /api/v1/groups/12/leave.
  @Post(':id/leave')
  // @HttpCode(HttpStatus.OK) gives 200, because this is an action on a membership that exists, not a new item.
  @HttpCode(HttpStatus.OK)
  // @Throttle() lowers the limit to 10 calls per minute from one address (decision 16). "ttl" is the window in milliseconds.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  leaveGroup(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
  ) {
    return this.members.leaveGroup(groupId, user.userId);
  }

  // the leader removes one member.
  // @Delete(':id/members/:userId') answers to DELETE /api/v1/groups/12/members/7.
  // the row is not deleted from the database. its status becomes "removed", but DELETE still reads naturally here.
  // a DELETE gives 200 by default in nestjs, so no @HttpCode() is needed.
  @Delete(':id/members/:userId')
  // the limit is 20 per minute, higher than the others, because a leader may clean up several members at once.
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  removeMember(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
    @Param('userId', new ParseIdPipe(MEMBER_NOT_FOUND_MESSAGE)) targetUserId: number,
  ) {
    return this.members.removeMember(groupId, user.userId, targetUserId);
  }

  // the leader hands leadership to another active member. it is instant, with no accept step.
  // @Post(':id/handover') answers to POST /api/v1/groups/12/handover with the body { "new_leader_id": 7 }.
  @Post(':id/handover')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  handOver(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
    @Body() dto: HandoverLeadershipDto,
  ) {
    return this.members.handOver(groupId, user.userId, dto);
  }
}
