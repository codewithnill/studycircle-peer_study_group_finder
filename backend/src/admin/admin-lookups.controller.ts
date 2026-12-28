// imports the route decorators. "Patch" changes part of an item, "Post" creates one, "Param" reads the id.
import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
// imports "Throttle". it sets a rate limit for a route.
import { Throttle } from '@nestjs/throttler';
// imports the decorator that gives the logged-in person, and its type.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// imports the @Roles() mark.
import { Roles } from '../auth/decorators/roles.decorator';
// imports the fixed role words.
import { Role } from '../generated/prisma/client';
// imports the safe id pipe. a bad id gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// imports the shared page query shape.
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// imports the existing "not found" messages.
import { SUBJECT_NOT_FOUND_MESSAGE } from '../users/users.constants';
import { LEVEL_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// imports the rate limits.
import { ADMIN_READ_THROTTLE, ADMIN_WRITE_THROTTLE } from './admin.constants';
// imports the service that does the work.
import { AdminLookupsService } from './admin-lookups.service';
// imports the input shapes.
import { CreateLevelDto } from './dto/create-level.dto';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { ListSubjectsDto } from './dto/list-subjects.dto';
import { UpdateLevelDto } from './dto/update-level.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';

// @Controller('admin') puts every route below under /api/v1/admin.
@Controller('admin')
// safety: the whole class is for the admin only. a logged-out person gets 401, and a student gets 403.
@Roles(Role.admin)
// @Throttle() allows 60 calls per minute. the change routes lower this to 20.
@Throttle(ADMIN_READ_THROTTLE)
// the admin routes for subjects and levels. there is no delete route on purpose.
export class AdminLookupsController {
  // the constructor receives the service from nestjs.
  constructor(private readonly lookups: AdminLookupsService) {}

  // @Get('subjects') answers GET /api/v1/admin/subjects, hidden subjects included.
  // "?q=" searches the name, the category, and the course code.
  @Get('subjects')
  listSubjects(@Query() query: ListSubjectsDto) {
    return this.lookups.listSubjects(query);
  }

  // @Post('subjects') adds a subject and gives 201.
  @Post('subjects')
  @Throttle(ADMIN_WRITE_THROTTLE)
  createSubject(@CurrentUser() user: AuthUser, @Body() dto: CreateSubjectDto) {
    return this.lookups.createSubject(user.userId, dto);
  }

  // @Patch('subjects/:id') changes, hides or shows one subject.
  @Patch('subjects/:id')
  @Throttle(ADMIN_WRITE_THROTTLE)
  updateSubject(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(SUBJECT_NOT_FOUND_MESSAGE)) id: number,
    @Body() dto: UpdateSubjectDto,
  ) {
    return this.lookups.updateSubject(user.userId, id, dto);
  }

  // @Get('levels') answers GET /api/v1/admin/levels, hidden levels included.
  @Get('levels')
  listLevels(@Query() query: PaginationQueryDto) {
    return this.lookups.listLevels(query);
  }

  // @Post('levels') adds a level and gives 201.
  @Post('levels')
  @Throttle(ADMIN_WRITE_THROTTLE)
  createLevel(@CurrentUser() user: AuthUser, @Body() dto: CreateLevelDto) {
    return this.lookups.createLevel(user.userId, dto);
  }

  // @Patch('levels/:id') changes, hides or shows one level.
  @Patch('levels/:id')
  @Throttle(ADMIN_WRITE_THROTTLE)
  updateLevel(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(LEVEL_NOT_FOUND_MESSAGE)) id: number,
    @Body() dto: UpdateLevelDto,
  ) {
    return this.lookups.updateLevel(user.userId, id, dto);
  }
}
