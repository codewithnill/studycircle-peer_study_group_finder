// import: "Module" is the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// import: the notifications module. it shares the notification service, so a new leader can be told the news.
import { NotificationsModule } from '../notifications/notifications.module';
// import: the chat module. it shares the chat rooms service, so a removed member loses the live chat at once.
import { ChatModule } from '../chat/chat.module';
// import: the controller with the group routes (create, search, view, edit).
import { GroupsController } from './groups.controller';
// import: the service that creates, reads, edits, and searches groups.
import { GroupsService } from './groups.service';
// import: the service that closes, archives, and reopens a group.
import { GroupStatusService } from './group-status.service';
// import: the controller with the member routes (member list, leave, remove, handover).
import { GroupMembersController } from './group-members.controller';
// import: the service with the rules for the member routes.
import { GroupMembersService } from './group-members.service';
// import: the shared leadership rules (row lock, leader change, auto-promote).
import { LeadershipService } from './leadership.service';
// import: the controller with the home page list of the person's own groups (GET /users/me/groups).
import { MyGroupsController } from './my-groups.controller';
// import: the service that builds that list.
import { MyGroupsService } from './my-groups.service';

// the groups module. this is the heart of the project: finding and managing study groups.
// it holds creating, viewing, editing, and searching groups (weeks 3 and 4),
// the member list, leaving, removing, handing over, and the auto-promote (week 5, part 2),
// and the "my groups" list for the home page (week 6).
// join requests live in their own module.
// the prisma module is global, so it does not need to be imported here.

// "@Module()" tells nestjs that this class is a module.
@Module({
  // "imports" brings in other modules whose exported services this module needs.
  imports: [NotificationsModule, ChatModule],
  // controllers hold routes. nestjs reads their decorators and connects the addresses.
  controllers: [GroupsController, GroupMembersController, MyGroupsController],
  // providers are the classes that nestjs creates inside this module.
  providers: [GroupsService, GroupStatusService, GroupMembersService, LeadershipService, MyGroupsService],
  // "exports" lets other modules that import this module use the leadership service too.
  // the admin module will import it in week 10, to run the auto-promote when a leader is suspended or deleted.
  exports: [LeadershipService],
})
export class GroupsModule {}
