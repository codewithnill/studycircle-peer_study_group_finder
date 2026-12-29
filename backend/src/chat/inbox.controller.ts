// borrows the route decorators and the status codes.
import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
// borrows the logged-in person.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// borrows the "page" and "limit" input.
import { InboxQueryDto } from './dto/inbox-query.dto';
// borrows the check that turns the id in the address into a number.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// borrows the sentence for an unknown group.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// borrows the service that does the work.
import { InboxService } from './inbox.service';

// @Controller() with no prefix, because the routes start in two different places.
@Controller()
// the inbox routes. every one needs a login, and the person always comes from the login cookie.
export class InboxController {
  // the constructor receives the inbox service from nestjs.
  constructor(private readonly inbox: InboxService) {}

  // gives one page of the person's groups with the last message and the unread count.
  // @Get() answers to GET /api/v1/users/me/inbox.
  @Get('users/me/inbox')
  listInbox(@CurrentUser() user: AuthUser, @Query() dto: InboxQueryDto) {
    return this.inbox.listInbox(user.userId, dto);
  }

  // gives the total number of unread messages for the header badge.
  @Get('users/me/inbox/unread-count')
  countUnread(@CurrentUser() user: AuthUser) {
    return this.inbox.countUnread(user.userId);
  }

  // marks one group chat as read. the frontend calls it when the chat is opened.
  // @Post() takes no body, and @HttpCode() answers 200.
  @Post('groups/:id/messages/read')
  @HttpCode(HttpStatus.OK)
  markRead(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
  ) {
    return this.inbox.markRead(groupId, user.userId);
  }

  // makes one group chat look unread again.
  @Post('groups/:id/messages/unread')
  @HttpCode(HttpStatus.OK)
  markUnread(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
  ) {
    return this.inbox.markUnread(groupId, user.userId);
  }

  // pins one chat to the top of the own chat list.
  @Post('groups/:id/pin')
  @HttpCode(HttpStatus.OK)
  pin(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number) {
    return this.inbox.setPinned(groupId, user.userId, true);
  }

  // ends the pin. @Delete() answers to DELETE /api/v1/groups/12/pin.
  @Delete('groups/:id/pin')
  unpin(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number) {
    return this.inbox.setPinned(groupId, user.userId, false);
  }

  // says whether the chat is muted. @Get() answers to GET /api/v1/groups/12/mute.
  @Get('groups/:id/mute')
  getMuted(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number) {
    return this.inbox.getMuted(groupId, user.userId);
  }

  // mutes one group chat for the logged-in person.
  @Post('groups/:id/mute')
  @HttpCode(HttpStatus.OK)
  mute(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number) {
    return this.inbox.setMuted(groupId, user.userId, true);
  }

  // ends the mute. @Delete() answers to DELETE /api/v1/groups/12/mute.
  @Delete('groups/:id/mute')
  unmute(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number) {
    return this.inbox.setMuted(groupId, user.userId, false);
  }
}
