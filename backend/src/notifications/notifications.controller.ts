// imports: the decorators for the controller, the routes, the status code, and the request parts.
import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
// import: "Throttle" sets a rate limit for one route, in place of the default 100 per minute.
import { Throttle } from '@nestjs/throttler';
// import: the decorator that gives the logged-in person, and its type.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// import: the safe id pipe. it turns an id from the address into a number, or gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// import: the query shape of the bell list.
import { ListNotificationsDto } from './dto/list-notifications.dto';
// import: the 404 message the id pipe uses for a bad notification id.
import { NOTIFICATION_NOT_FOUND_MESSAGE } from './notifications.constants';
// import: the notification service does the real work.
import { NotificationsService } from './notifications.service';

// one minute in milliseconds, the time window of every rate limit below.
const ONE_MINUTE_MS = 60_000;

// @Controller() with no name means every route below writes its full path itself.
// the routes about "my whole bell list" use "me" in the address: /users/me/notifications/...
// the route about one notification uses its id: /notifications/:id/read, the same pattern as the other actions.
// the global prefix adds "/api/v1" in front of each path.
@Controller()
// the notifications controller (the bell icon). it stays thin on purpose: read the input, call the service, give back the result.
// safety: no route here has @Public(), so the global login guard protects every one of them.
// safety: every route uses the id from the login cookie, never a user id from the address,
// so a person can only ever see and change their own notifications.
// note: every rate limit counts requests from one address, the same as every other route in the project.
export class NotificationsController {
  // the constructor receives the notification service from nestjs.
  constructor(private readonly notifications: NotificationsService) {}

  // gives one page of the person's notifications, the newest first. "?unread=true" shows only unread ones.
  // @Get('users/me/notifications') answers to GET /api/v1/users/me/notifications. it uses the default limit of 100 per minute.
  @Get('users/me/notifications')
  // @CurrentUser() gives the person that the login guard found. @Query() hands over the whole checked query as one dto.
  listMine(@CurrentUser() user: AuthUser, @Query() dto: ListNotificationsDto) {
    return this.notifications.listMine(user.userId, dto);
  }

  // gives the number of unread notifications for the badge.
  // @Get('users/me/notifications/unread-count') answers to GET /api/v1/users/me/notifications/unread-count.
  // the default limit of 100 per minute is plenty for one check every 60 seconds.
  @Get('users/me/notifications/unread-count')
  countUnread(@CurrentUser() user: AuthUser) {
    return this.notifications.countUnread(user.userId);
  }

  // marks one notification as read.
  // @Post('notifications/:id/read') answers to POST /api/v1/notifications/31/read. it takes no body.
  @Post('notifications/:id/read')
  // @HttpCode(HttpStatus.OK) gives 200, because this is an action on a notification that exists, not a new item.
  @HttpCode(HttpStatus.OK)
  // 60 per minute, because a person may click through many notifications in a row.
  @Throttle({ default: { limit: 60, ttl: ONE_MINUTE_MS } })
  // the id pipe gives 404 with the notification message for a bad id.
  markRead(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(NOTIFICATION_NOT_FOUND_MESSAGE)) notificationId: number,
  ) {
    return this.notifications.markRead(notificationId, user.userId);
  }

  // marks every unread notification as read.
  // @Post('users/me/notifications/read-all') answers to POST /api/v1/users/me/notifications/read-all. it takes no body.
  // makes one notification unread again. @Post() answers to POST /api/v1/notifications/31/unread.
  @Post('notifications/:id/unread')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 60, ttl: ONE_MINUTE_MS } })
  markUnread(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(NOTIFICATION_NOT_FOUND_MESSAGE)) notificationId: number,
  ) {
    return this.notifications.markUnread(notificationId, user.userId);
  }

  // removes one own notification for good. @Delete() answers to DELETE /api/v1/notifications/12.
  @Delete('notifications/:id')
  @Throttle({ default: { limit: 60, ttl: ONE_MINUTE_MS } })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(NOTIFICATION_NOT_FOUND_MESSAGE)) notificationId: number,
  ) {
    return this.notifications.remove(notificationId, user.userId);
  }

  @Post('users/me/notifications/read-all')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE_MS } })
  markAllRead(@CurrentUser() user: AuthUser) {
    return this.notifications.markAllRead(user.userId);
  }
}
