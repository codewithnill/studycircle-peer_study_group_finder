// imports: "Body" reads the request body, "Controller" groups routes, and "Post" marks a POST route.
import { Body, Controller, Post } from '@nestjs/common';
// imports "Throttle". it sets a rate limit in place of the default one.
import { Throttle } from '@nestjs/throttler';
// imports the decorator that gives the logged-in person, and its type.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// imports the @Roles() mark, so only the listed roles get in.
import { Roles } from '../auth/decorators/roles.decorator';
// imports the fixed role words.
import { Role } from '../generated/prisma/client';
// imports the input shape and the service.
import { CreateReportDto } from './dto/create-report.dto';
import { REPORT_THROTTLE } from './reports.constants';
import { ReportsService } from './reports.service';

// @Controller('reports') puts the route below at /api/v1/reports.
@Controller('reports')
// @Roles(Role.student) lets only students report. a logged-out person gets 401.
@Roles(Role.student)
// the report route. the controller stays thin.
export class ReportsController {
  // the constructor receives the service from nestjs.
  constructor(private readonly reports: ReportsService) {}

  // POST /api/v1/reports saves one report and gives 201.
  // @Post() connects this method to that address, and @Throttle() sets its own rate limit.
  @Post()
  @Throttle(REPORT_THROTTLE)
  // @CurrentUser() gives the person from the login cookie, and @Body() gives the checked body.
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateReportDto) {
    return this.reports.create(user.userId, dto);
  }
}
