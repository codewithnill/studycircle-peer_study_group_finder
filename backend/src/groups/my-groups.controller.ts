// imports: the decorators for the controller, the route, and the query.
import { Controller, Get, Query } from '@nestjs/common';
// import: the decorator that gives the logged-in person, and its type.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// import: the shared page query shape. it allows only "page" and "limit".
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// import: the service does the real work.
import { MyGroupsService } from './my-groups.service';

// @Controller('users/me') makes the route below start with "users/me".
// "me" in the address means "the logged-in person", the same as the profile routes and GET /users/me/join-requests.
// the global prefix adds "/api/v1" in front, so the route is /api/v1/users/me/groups.
@Controller('users/me')
// the "my groups" controller. it stays thin on purpose: read the input, call the service, give back the result.
// safety: the route has no @Public(), so the global login guard protects it.
export class MyGroupsController {
  // the constructor receives the "my groups" service from nestjs.
  constructor(private readonly myGroups: MyGroupsService) {}

  // gives one page of the groups the person is inside, the newest join first, for the home page.
  // @Get('groups') answers to GET /api/v1/users/me/groups. it uses the default limit of 100 calls per minute.
  @Get('groups')
  // @CurrentUser() gives the person that the login guard found. @Query() hands over the whole checked query as one dto.
  // safety: the user id comes from the guard, so a person can only ever see their own groups.
  listMyGroups(@CurrentUser() user: AuthUser, @Query() dto: PaginationQueryDto) {
    return this.myGroups.listMyGroups(user.userId, dto);
  }
}
