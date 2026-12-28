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
// import: the controller and services for reports, suspensions, group actions, and the activity log.
import { AdminModerationController } from './admin-moderation.controller';
import { AdminReportsService } from './admin-reports.service';
import { AdminActivityService } from './admin-activity.service';
import { ModerationService } from './moderation.service';
// import: the controller and service for the impact numbers and review averages.
import { AdminImpactController } from './admin-impact.controller';
import { AdminImpactService } from './admin-impact.service';
// import: the modules that share the leader rules, the chat rooms, and the notifications.
import { GroupsModule } from '../groups/groups.module';
// import: the module that can read a group's join questions.
import { JoinRequestsModule } from '../join-requests/join-requests.module';
import { ChatModule } from '../chat/chat.module';
import { NotificationsModule } from '../notifications/notifications.module';

// the admin module.
// it holds the dashboard, the users and groups tables, and the subjects and levels.
// it also holds the reports queue, suspensions, group actions, and the activity log.
// safety: every route here needs a valid login and the admin role, checked on the server.
// "@Module()" tells nestjs that this class is a module.
@Module({
  // imports makes the services of other modules available here.
  imports: [GroupsModule, ChatModule, NotificationsModule, JoinRequestsModule],
  // controllers hold routes.
  controllers: [AdminController, AdminLookupsController, AdminModerationController, AdminImpactController],
  // providers are the classes that nestjs creates inside this module.
  providers: [
    AdminService,
    AdminTrendsService,
    AdminStudentService,
    AdminLookupsService,
    AdminReportsService,
    AdminActivityService,
    ModerationService,
    AdminImpactService,
  ],
})
export class AdminModule {}
