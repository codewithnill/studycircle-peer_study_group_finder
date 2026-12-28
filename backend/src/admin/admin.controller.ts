// imports: "Controller" turns a class into a group of routes, "Get" marks a GET route, and "Query" reads the part after "?".
import { Controller, Get, Param, Query } from '@nestjs/common';
// imports "Throttle". it sets a rate limit in place of the default one.
import { Throttle } from '@nestjs/throttler';
// imports the @Roles() mark. the global roles guard reads it and blocks every other role.
import { Roles } from '../auth/decorators/roles.decorator';
// imports the fixed role words, so "admin" is never typed by hand.
import { Role } from '../generated/prisma/client';
// imports the service that reads the data.
import { AdminService } from './admin.service';
// imports the service that reads the graph numbers.
import { AdminTrendsService } from './admin-trends.service';
// imports the pipe that turns the id in the address into a safe number, or gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// imports the shape of "?page=&limit=".
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// imports the message for a person who does not exist.
import { PROFILE_NOT_FOUND_MESSAGE } from '../users/users.constants';
// imports the service that reads one person's page.
import { AdminStudentService } from './admin-student.service';
// imports the service that reads join questions, and the message for a group that does not exist.
import { JoinQuestionsService } from '../join-requests/join-questions.service';
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// imports the rate limit for admin reads.
import { ADMIN_READ_THROTTLE } from './admin.constants';
// imports the input shapes, so the validation pipe can check the query.
import { DashboardTrendsDto } from './dto/dashboard-trends.dto';
import { ListGroupsDto } from './dto/list-groups.dto';
import { ListUsersDto } from './dto/list-users.dto';

// @Controller('admin') puts every route below under /api/v1/admin.
@Controller('admin')
// @Roles(Role.admin) on the class protects every route inside it.
// safety: a logged-out person gets 401, and a student gets 403.
@Roles(Role.admin)
// @Throttle() allows 60 calls per minute for each route here.
@Throttle(ADMIN_READ_THROTTLE)
// the admin routes. the controller stays thin: it only calls the service.
export class AdminController {
  // the constructor receives the four services from nestjs.
  constructor(
    private readonly admin: AdminService,
    private readonly trends: AdminTrendsService,
    private readonly students: AdminStudentService,
    private readonly questions: JoinQuestionsService,
  ) {}

  // GET /api/v1/admin/dashboard gives the four dashboard numbers.
  // @Get('dashboard') connects this method to that address.
  @Get('dashboard')
  getDashboard() {
    return this.admin.getDashboard();
  }

  // GET /api/v1/admin/dashboard/trends?range=12m gives the numbers of the graphs.
  // @Get('dashboard/trends') connects this method to that address.
  @Get('dashboard/trends')
  getTrends(@Query() query: DashboardTrendsDto) {
    return this.trends.getTrends(query.range);
  }

  // GET /api/v1/admin/users gives one page of the users table.
  // @Get('users') connects this method to that address.
  @Get('users')
  listUsers(@Query() query: ListUsersDto) {
    return this.admin.listUsers(query);
  }

  // GET /api/v1/admin/users/12 gives the profile and the counts of one person.
  // @Get('users/:id') connects this method to that address. ":id" is the changing part.
  @Get('users/:id')
  getStudent(@Param('id', new ParseIdPipe(PROFILE_NOT_FOUND_MESSAGE)) id: number) {
    return this.students.getStudent(id);
  }

  // GET /api/v1/admin/users/12/groups?page=1 gives one page of that person's groups.
  // @Get('users/:id/groups') connects this method to that address.
  @Get('users/:id/groups')
  listStudentGroups(@Param('id', new ParseIdPipe(PROFILE_NOT_FOUND_MESSAGE)) id: number, @Query() query: PaginationQueryDto) {
    return this.students.listStudentGroups(id, query);
  }

  // GET /api/v1/admin/groups gives one page of the groups table.
  // @Get('groups') connects this method to that address.
  @Get('groups')
  listGroups(@Query() query: ListGroupsDto) {
    return this.admin.listGroups(query);
  }

  // GET /api/v1/admin/groups/26/join-questions. view only: there is no route to change them here.
  // @Get('groups/:id/join-questions') connects this method to that address.
  @Get('groups/:id/join-questions')
  listJoinQuestions(@Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) id: number) {
    return this.questions.listForAdmin(id);
  }
}
