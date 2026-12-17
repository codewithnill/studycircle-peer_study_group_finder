// import: "Module" is the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// import: the notifications module. it shares the notification service, so members hear about leader posts.
import { NotificationsModule } from '../notifications/notifications.module';
// import: the controller with the seven post routes.
import { PostsController } from './posts.controller';
// import: the service with every post rule.
import { PostsService } from './posts.service';

// the posts module (week 8 of the plan).
// it holds the posts inside a group: writing, reading, editing, deleting, and pinning.
// the "members can post" switch itself lives on the group (PATCH /groups/:id), because it is a group setting.
// the prisma module is global, so it does not need to be imported here.

// "@Module()" tells nestjs that this class is a module.
@Module({
  // "imports" brings in other modules whose exported services this module needs.
  imports: [NotificationsModule],
  // controllers hold routes. nestjs reads their decorators and connects the addresses.
  controllers: [PostsController],
  // providers are the classes that nestjs creates inside this module.
  providers: [PostsService],
})
export class PostsModule {}
