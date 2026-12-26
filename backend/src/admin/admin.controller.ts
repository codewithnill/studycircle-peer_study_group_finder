// imports: "Controller" turns a class into a group of routes, and "Get" marks a method as a GET route.
import { Controller, Get } from '@nestjs/common';
// imports the @Roles() mark. the global roles guard reads it and blocks every other role.
import { Roles } from '../auth/decorators/roles.decorator';
// imports the fixed role words from the generated client, so "admin" is never typed by hand.
import { Role } from '../generated/prisma/client';

// @Controller('admin') puts every route below under /api/v1/admin.
@Controller('admin')
// @Roles(Role.admin) on the class protects every route inside it, including routes added later.
// safety: a logged-out person gets 401 from the global login guard, and a student gets 403 from the roles guard.
@Roles(Role.admin)
// the admin routes. only the platform admin can use them.
export class AdminController {
  // GET /api/v1/admin/dashboard is the first admin-only route.
  // @Get('dashboard') connects this method to that address.
  @Get('dashboard')
  // for now it gives a small fixed reply. the dashboard numbers replace it in the next step.
  getDashboard(): { area: string } {
    // the reply only shows that the admin was let in.
    return { area: 'admin' };
  }
}
