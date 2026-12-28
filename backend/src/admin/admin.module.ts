// import: "Module" is the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// import: the controller that holds the admin routes.
import { AdminController } from './admin.controller';
// import: the service that reads the admin data.
import { AdminService } from './admin.service';
// import: the service that reads the graph numbers.
import { AdminTrendsService } from './admin-trends.service';
// import: the service that reads one person's page.
import { AdminStudentService } from './admin-student.service';
// import: the controller and service for subjects and levels.
import { AdminLookupsController } from './admin-lookups.controller';
import { AdminLookupsService } from './admin-lookups.service';

// the admin module.
// it holds the dashboard, the users and groups tables, and the subjects and levels.
// suspensions and the activity log page come later.
// safety: every route here needs a valid login and the admin role, checked on the server.
// "@Module()" tells nestjs that this class is a module.
@Module({
  // controllers hold routes.
  controllers: [AdminController, AdminLookupsController],
  // providers are the classes that nestjs creates inside this module.
  providers: [AdminService, AdminTrendsService, AdminStudentService, AdminLookupsService],
})
export class AdminModule {}
