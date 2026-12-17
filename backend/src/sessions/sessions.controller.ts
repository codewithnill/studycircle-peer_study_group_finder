// imports: the decorators for the controller, the routes, the status code, and the request parts.
// "Put" answers to the http PUT method, which means "set this to exactly what is sent".
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
// import: "Throttle" sets a rate limit for one route, in place of the default 100 per minute.
import { Throttle } from '@nestjs/throttler';
// import: the decorator that gives the logged-in person, and its type.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// import: the shared page query shape, used by the dashboard list.
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// import: the safe id pipe. it turns an id from the address into a number, or gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// import: the 404 message the id pipe uses for a bad group id.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// imports: the input shapes. they are classes, so the validation pipe can check the input against their rules.
import { CancelSessionDto } from './dto/cancel-session.dto';
import { CreateSessionDto } from './dto/create-session.dto';
import { ListGroupSessionsDto } from './dto/list-group-sessions.dto';
import { MarkAttendanceDto } from './dto/mark-attendance.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
// import: the 404 message the id pipe uses for a bad session id.
import { SESSION_NOT_FOUND_MESSAGE } from './sessions.constants';
// import: the sessions service does the real work.
import { SessionsService } from './sessions.service';

// one minute in milliseconds, the time window of every rate limit below.
const ONE_MINUTE_MS = 60_000;

// @Controller() with no name means every route below writes its full path itself.
// the routes sit in three places (api shape rules, section 5):
// 1. create and list sit under the group: /groups/:id/sessions.
// 2. actions on one session use the session id: /sessions/:id/..., the same pattern as /join-requests/:id/approve.
// 3. the dashboard list uses "me": /users/me/sessions/upcoming, so the user id always comes from the login cookie.
// the global prefix adds "/api/v1" in front of each path.
@Controller()
// the sessions controller. it stays thin on purpose: read the input, call the service, give back the result.
// every rule about sessions lives in the sessions service.
// safety: no route here has @Public(), so the global login guard protects every one of them.
// note: every rate limit counts requests from one address, the same as every other route in the project.
export class SessionsController {
  // the constructor receives the sessions service from nestjs.
  constructor(private readonly sessions: SessionsService) {}

  // the leader plans a new session. a POST gives 201 by default.
  // @Post('groups/:id/sessions') answers to POST /api/v1/groups/12/sessions.
  @Post('groups/:id/sessions')
  // @Throttle() lowers the limit to 10 calls per minute (decision 20). "ttl" is the window in milliseconds.
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE_MS } })
  // @CurrentUser() gives the person that the login guard found. @Param() reads the group id from the address.
  // @Body() hands over the whole checked body as one dto (api shape rules, section 5, rule 5).
  // safety: the creator id comes from the guard and never from the body.
  createSession(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
    @Body() dto: CreateSessionDto,
  ) {
    return this.sessions.createSession(groupId, user.userId, dto);
  }

  // an active member sees one page of the group's sessions: ?when=upcoming (the default) or ?when=past.
  // @Get('groups/:id/sessions') answers to GET /api/v1/groups/12/sessions. it uses the default limit of 100 per minute.
  @Get('groups/:id/sessions')
  // @Query() hands over the whole checked query as one dto, never one key by name.
  listGroupSessions(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
    @Query() dto: ListGroupSessionsDto,
  ) {
    return this.sessions.listGroupSessions(groupId, user.userId, dto);
  }

  // the dashboard list: the person's own upcoming sessions from all their groups, the soonest first.
  // @Get('users/me/sessions/upcoming') answers to GET /api/v1/users/me/sessions/upcoming.
  @Get('users/me/sessions/upcoming')
  listMyUpcomingSessions(@CurrentUser() user: AuthUser, @Query() dto: PaginationQueryDto) {
    return this.sessions.listMyUpcomingSessions(user.userId, dto);
  }

  // an active member sees one session, with the "who is attending" list.
  // @Get('sessions/:id') answers to GET /api/v1/sessions/40. the id pipe gives 404 with the session message for a bad id.
  @Get('sessions/:id')
  getSession(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(SESSION_NOT_FOUND_MESSAGE)) sessionId: number,
  ) {
    return this.sessions.getSession(sessionId, user.userId);
  }

  // the leader changes a scheduled session.
  // @Patch('sessions/:id') answers to PATCH /api/v1/sessions/40. PATCH means "change some fields".
  @Patch('sessions/:id')
  @Throttle({ default: { limit: 20, ttl: ONE_MINUTE_MS } })
  updateSession(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(SESSION_NOT_FOUND_MESSAGE)) sessionId: number,
    @Body() dto: UpdateSessionDto,
  ) {
    return this.sessions.updateSession(sessionId, user.userId, dto);
  }

  // the leader cancels a session. this is the "delete" of a session: the row is never removed (decision 19).
  // @Post('sessions/:id/cancel') answers to POST /api/v1/sessions/40/cancel.
  @Post('sessions/:id/cancel')
  // @HttpCode(HttpStatus.OK) gives 200, because this is an action on a session that exists, not a new item.
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE_MS } })
  cancelSession(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(SESSION_NOT_FOUND_MESSAGE)) sessionId: number,
    @Body() dto: CancelSessionDto,
  ) {
    return this.sessions.cancelSession(sessionId, user.userId, dto);
  }

  // the leader presses "Mark as completed".
  // @Post('sessions/:id/complete') answers to POST /api/v1/sessions/40/complete. it takes no body.
  @Post('sessions/:id/complete')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE_MS } })
  completeSession(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(SESSION_NOT_FOUND_MESSAGE)) sessionId: number,
  ) {
    return this.sessions.completeSession(sessionId, user.userId);
  }

  // an active member presses "I will attend".
  // @Post('sessions/:id/attend') answers to POST /api/v1/sessions/40/attend.
  @Post('sessions/:id/attend')
  @HttpCode(HttpStatus.OK)
  // 30 per minute, higher than the leader actions, because a member may tap the button on and off a few times.
  @Throttle({ default: { limit: 30, ttl: ONE_MINUTE_MS } })
  attend(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(SESSION_NOT_FOUND_MESSAGE)) sessionId: number,
  ) {
    return this.sessions.attend(sessionId, user.userId);
  }

  // an active member takes back "I will attend".
  // @Delete('sessions/:id/attend') answers to DELETE /api/v1/sessions/40/attend. a DELETE gives 200 by default.
  @Delete('sessions/:id/attend')
  @Throttle({ default: { limit: 30, ttl: ONE_MINUTE_MS } })
  unattend(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(SESSION_NOT_FOUND_MESSAGE)) sessionId: number,
  ) {
    return this.sessions.unattend(sessionId, user.userId);
  }

  // the leader marks who came, after "Mark as completed".
  // @Put('sessions/:id/attendance') answers to PUT /api/v1/sessions/40/attendance. a PUT gives 200 by default.
  @Put('sessions/:id/attendance')
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE_MS } })
  markAttendance(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(SESSION_NOT_FOUND_MESSAGE)) sessionId: number,
    @Body() dto: MarkAttendanceDto,
  ) {
    return this.sessions.markAttendance(sessionId, user.userId, dto);
  }
}
