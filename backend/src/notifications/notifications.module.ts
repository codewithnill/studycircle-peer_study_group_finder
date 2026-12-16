// import: "Module" is the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// import: the controller with the four bell routes (list, unread count, mark one, mark all).
import { NotificationsController } from './notifications.controller';
// import: the service that saves and reads notifications.
import { NotificationsService } from './notifications.service';

// the notifications module. it saves every notification and serves the bell icon (week 8).
// other modules (join requests, groups, sessions, and posts) import it to send notifications.
// the prisma module is global, so it does not need to be imported here.
// note: several modules import this module. nestjs creates a module only once, so the bell routes are added only once.

// "@Module()" tells nestjs that this class is a module.
@Module({
  // controllers hold routes. nestjs reads their decorators and connects the addresses.
  controllers: [NotificationsController],
  // providers are the classes that nestjs creates inside this module.
  providers: [NotificationsService],
  // "exports" lets other modules that import this module use the service too.
  exports: [NotificationsService],
})
export class NotificationsModule {}
