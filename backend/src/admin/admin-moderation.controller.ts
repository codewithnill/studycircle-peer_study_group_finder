// imports the route decorators. "HttpCode" sets the status code of a reply.
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
// imports "Throttle". it sets a rate limit in place of the default one.
import { Throttle } from '@nestjs/throttler';
// imports the logged-in person, the @Roles() mark, and the role words.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
// imports the pipe that turns the id in the address into a safe number, or gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// imports the sentences for a missing group or person.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
import { PROFILE_NOT_FOUND_MESSAGE } from '../users/users.constants';
// imports the three services, the input shapes, and the limits.
import { AdminActivityService } from './admin-activity.service';
import { AdminReportsService } from './admin-reports.service';
import { ADMIN_READ_THROTTLE, ADMIN_WRITE_THROTTLE } from './admin.constants';
import {
  DismissReportDto,
  ListActionsDto,
  ListReportsDto,
  ModerationReasonDto,
  ResolveReportDto,
} from './dto/moderation.dto';
import { REPORT_NOT_FOUND_MESSAGE } from './moderation.constants';
import { ModerationService } from './moderation.service';

// one pipe for each kind of id, so each route gives its own 404 sentence.
const reportId = new ParseIdPipe(REPORT_NOT_FOUND_MESSAGE);
const userId = new ParseIdPipe(PROFILE_NOT_FOUND_MESSAGE);
const groupId = new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE);

// @Controller('admin') puts every route below under /api/v1/admin.
@Controller('admin')
// safety: a logged-out person gets 401, and a student gets 403, on every route here.
@Roles(Role.admin)
// the admin moderation routes. reads allow 60 calls per minute, and changes allow 20.
// the controller stays thin: it only calls a service.
export class AdminModerationController {
  // the constructor receives the three services from nestjs.
  constructor(
    private readonly reports: AdminReportsService,
    private readonly moderation: ModerationService,
    private readonly activity: AdminActivityService,
  ) {}

  // the reports queue. @Get() marks a read route, and @Query() gives the checked "?..." part.
  @Get('reports')
  @Throttle(ADMIN_READ_THROTTLE)
  listReports(@Query() query: ListReportsDto) {
    return this.reports.listReports(query);
  }

  // one report with the reported item. @Param() reads the id from the address.
  @Get('reports/:id')
  @Throttle(ADMIN_READ_THROTTLE)
  getReport(@Param('id', reportId) id: number) {
    return this.reports.getReport(id);
  }

  // acts on a report and closes it. @HttpCode(200), because nothing new is created.
  @Post('reports/:id/resolve')
  @HttpCode(200)
  @Throttle(ADMIN_WRITE_THROTTLE)
  resolve(@CurrentUser() admin: AuthUser, @Param('id', reportId) id: number, @Body() dto: ResolveReportDto) {
    return this.reports.resolve(admin.userId, id, dto);
  }

  // closes a report with no action.
  @Post('reports/:id/dismiss')
  @HttpCode(200)
  @Throttle(ADMIN_WRITE_THROTTLE)
  dismiss(@CurrentUser() admin: AuthUser, @Param('id', reportId) id: number, @Body() dto: DismissReportDto) {
    return this.reports.dismiss(admin.userId, id, dto);
  }

  // blocks an account.
  @Post('users/:id/suspend')
  @HttpCode(200)
  @Throttle(ADMIN_WRITE_THROTTLE)
  suspend(@CurrentUser() admin: AuthUser, @Param('id', userId) id: number, @Body() dto: ModerationReasonDto) {
    return this.moderation.suspendUser(admin.userId, id, dto.reason);
  }

  // lets an account log in again.
  @Post('users/:id/unsuspend')
  @HttpCode(200)
  @Throttle(ADMIN_WRITE_THROTTLE)
  unsuspend(@CurrentUser() admin: AuthUser, @Param('id', userId) id: number) {
    return this.moderation.unsuspendUser(admin.userId, id);
  }

  // soft deletes an account. @Delete() marks a DELETE route.
  @Delete('users/:id')
  @Throttle(ADMIN_WRITE_THROTTLE)
  deleteUser(@CurrentUser() admin: AuthUser, @Param('id', userId) id: number, @Body() dto: ModerationReasonDto) {
    return this.moderation.deleteUser(admin.userId, id, dto.reason);
  }

  // takes a group down.
  @Post('groups/:id/remove')
  @HttpCode(200)
  @Throttle(ADMIN_WRITE_THROTTLE)
  removeGroup(@CurrentUser() admin: AuthUser, @Param('id', groupId) id: number, @Body() dto: ModerationReasonDto) {
    return this.moderation.removeGroup(admin.userId, id, dto.reason);
  }

  // brings a removed group back.
  @Post('groups/:id/restore')
  @HttpCode(200)
  @Throttle(ADMIN_WRITE_THROTTLE)
  restoreGroup(@CurrentUser() admin: AuthUser, @Param('id', groupId) id: number) {
    return this.moderation.restoreGroup(admin.userId, id);
  }

  // marks a group for a closer look.
  @Post('groups/:id/flag')
  @HttpCode(200)
  @Throttle(ADMIN_WRITE_THROTTLE)
  flag(@CurrentUser() admin: AuthUser, @Param('id', groupId) id: number, @Body() dto: ModerationReasonDto) {
    return this.moderation.setFlag(admin.userId, id, true, dto.reason);
  }

  // takes the mark away.
  @Post('groups/:id/unflag')
  @HttpCode(200)
  @Throttle(ADMIN_WRITE_THROTTLE)
  unflag(@CurrentUser() admin: AuthUser, @Param('id', groupId) id: number) {
    return this.moderation.setFlag(admin.userId, id, false);
  }

  // the activity log.
  @Get('actions')
  @Throttle(ADMIN_READ_THROTTLE)
  listActions(@Query() query: ListActionsDto) {
    return this.activity.listActions(query);
  }
}
