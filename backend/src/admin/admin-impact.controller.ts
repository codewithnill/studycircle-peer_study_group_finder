// imports the route decorators.
import { Controller, Get, Param } from '@nestjs/common';
// imports "Throttle". it sets a rate limit in place of the default one.
import { Throttle } from '@nestjs/throttler';
// imports the @Roles() mark and the role words.
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
// imports the pipe that turns the id in the address into a safe number, or gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// imports the sentence for a missing group.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// imports the service and the read limit.
import { AdminImpactService } from './admin-impact.service';
import { ADMIN_READ_THROTTLE } from './admin.constants';

// @Controller('admin') puts both routes under /api/v1/admin.
@Controller('admin')
// safety: a logged-out person gets 401, and a student gets 403.
@Roles(Role.admin)
// the impact numbers and the review averages.
export class AdminImpactController {
  // the constructor receives the service from nestjs.
  constructor(private readonly impact: AdminImpactService) {}

  // GET /api/v1/admin/impact. @Get() marks a read route, and @Throttle() sets its rate limit.
  @Get('impact')
  @Throttle(ADMIN_READ_THROTTLE)
  getImpact() {
    return this.impact.getImpact();
  }

  // GET /api/v1/admin/groups/:id/reviews. @Param() reads the group id from the address.
  @Get('groups/:id/reviews')
  @Throttle(ADMIN_READ_THROTTLE)
  getGroupReviews(@Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number) {
    return this.impact.getGroupReviews(groupId);
  }
}
