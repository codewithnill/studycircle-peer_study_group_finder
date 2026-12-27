// imports: "Controller" turns a class into a group of routes, "Get" marks a GET route, and "Query" reads the part after "?".
import { Controller, Get, Query } from '@nestjs/common';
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
  // the constructor receives the two services from nestjs.
  constructor(
    private readonly admin: AdminService,
    private readonly trends: AdminTrendsService,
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

  // GET /api/v1/admin/groups gives one page of the groups table.
  // @Get('groups') connects this method to that address.
  @Get('groups')
  listGroups(@Query() query: ListGroupsDto) {
    return this.admin.listGroups(query);
  }
}
