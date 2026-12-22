// imports: the decorators for the controller, the routes, and the request parts.
import { Controller, Delete, Get, Param, Query } from '@nestjs/common';
// import: "Throttle" sets a rate limit for one route, in place of the default 100 per minute.
import { Throttle } from '@nestjs/throttler';
// import: the decorator that gives the logged-in person, and its type.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// import: the shared cursor query shape. it allows only "before_id" and "limit".
import { CursorQueryDto } from '../common/pagination/cursor-query.dto';
// import: the safe bigint id pipe. it turns a message id from the address into a bigint, or gives 404.
import { ParseBigIdPipe } from '../common/pipes/parse-big-id.pipe';
// import: the safe id pipe. it turns a group id from the address into a number, or gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// import: the 404 message the id pipe uses for a bad group id.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// import: the 404 message the bigint pipe uses for a bad message id.
import { MESSAGE_NOT_FOUND_MESSAGE } from './chat.constants';
// import: the messages service does the real work.
import { MessagesService } from './messages.service';

// one minute in milliseconds, the time window of the rate limit below.
const ONE_MINUTE_MS = 60_000;

// @Controller() with no name means every route below writes its full path itself.
// the history sits under the group (/groups/:id/messages), and the delete uses the message id (/messages/:id),
// the same pattern as the post routes. the global prefix adds "/api/v1" in front of each path.
@Controller()
// the messages controller: the two http routes of the chat (the live part is the gateway).
// it stays thin on purpose: read the input, call the service, give back the result.
// safety: no route here has @Public(), so the global login guard protects both of them.
export class MessagesController {
  // the constructor receives the messages service from nestjs.
  constructor(private readonly messages: MessagesService) {}

  // an active member reads one page of the group's chat history.
  // @Get('groups/:id/messages') answers to GET /api/v1/groups/26/messages?before_id=9007&limit=30.
  // it uses the default limit of 100 calls per minute.
  // @Query() hands over the whole checked query as one dto, never one key by name.
  @Get('groups/:id/messages')
  listMessages(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
    @Query() dto: CursorQueryDto,
  ) {
    return this.messages.listHistory(groupId, user.userId, dto);
  }

  // the author or the leader deletes a message. the row is not removed: deleted_at is set (a soft delete).
  // @Delete('messages/:id') answers to DELETE /api/v1/messages/9007. a DELETE gives 200 by default.
  // @Throttle() lowers the limit to 20 calls per minute, the same as deleting a post.
  // the bigint pipe gives 404 with the message text for a bad id, like "abc" or a number too big for the column.
  @Delete('messages/:id')
  @Throttle({ default: { limit: 20, ttl: ONE_MINUTE_MS } })
  deleteMessage(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseBigIdPipe(MESSAGE_NOT_FOUND_MESSAGE)) messageId: bigint,
  ) {
    return this.messages.deleteMessage(messageId, user.userId);
  }
}
