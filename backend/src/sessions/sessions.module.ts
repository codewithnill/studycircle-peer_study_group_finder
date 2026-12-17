// import: "Module" is the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// import: the notifications module. it shares the notification service, so members hear about new and cancelled sessions.
import { NotificationsModule } from '../notifications/notifications.module';
// import: the controller with the ten session routes.
import { SessionsController } from './sessions.controller';
// import: the service with every session rule.
import { SessionsService } from './sessions.service';

// the sessions module (week 6 of the plan).
// it holds planned study meetings, the "I will attend" button, the leader's "Mark as completed" button,
// the attendance marks, the group's session list, and the dashboard list of upcoming sessions.
// reviews come in week 10 and will live here too.
// the prisma module is global, so it does not need to be imported here.
// app.module.ts already imports this module, so no change is needed there.

// "@Module()" tells nestjs that this class is a module.
@Module({
  // "imports" brings in other modules whose exported services this module needs.
  imports: [NotificationsModule],
  // controllers hold routes. nestjs reads their decorators and connects the addresses.
  controllers: [SessionsController],
  // providers are the classes that nestjs creates inside this module.
  providers: [SessionsService],
})
export class SessionsModule {}
