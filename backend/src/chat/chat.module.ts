// import: "Module" is the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// import: the auth module exports the token service, which checks the login token of a connection.
import { AuthModule } from '../auth/auth.module';
// import: the users module exports the users service, which reads the account state.
import { UsersModule } from '../users/users.module';
// import: the login check for connections and events.
import { ChatAuthService } from './chat-auth.service';
// import: the service that other modules use to cut off a removed member.
import { ChatRoomsService } from './chat-rooms.service';
// import: the message rate limit of the chat.
import { ChatRateLimiter } from './chat-rate-limiter';
// import: the gateway, the live part of the chat.
import { ChatGateway } from './chat.gateway';
// import: the two http routes of the chat: the history and the delete.
import { MessagesController } from './messages.controller';
// import: the database rules of the chat.
import { MessagesService } from './messages.service';
// imports the messages inbox: its routes and its logic.
import { InboxController } from './inbox.controller';
import { InboxService } from './inbox.service';

// the chat module: the real-time group chat (weeks 6 and 7 of the plan).
// it holds the websocket gateway (the live connection), the login check for it, the saved messages,
// the history route with cursor pages, the delete route, and the message rate limit.
// safety: every connection and every message checks the login and the active membership.
// the problem it solves: a study group can talk in real time inside studycircle, and only its active members can read along.
// the prisma module is global, so it does not need to be imported here.
// "@Module()" tells nestjs that this class is a module.
@Module({
  // "imports" brings in other modules whose exported services this module needs.
  imports: [AuthModule, UsersModule],
  // providers are the classes that nestjs creates inside this module. a gateway is a provider too.
  // controllers hold routes. nestjs reads their decorators and connects the addresses.
  controllers: [MessagesController, InboxController],
  providers: [ChatGateway, ChatAuthService, MessagesService, ChatRoomsService, ChatRateLimiter, InboxService],
  // "exports" lets the groups module use the rooms service, so a removal can cut an open connection at once.
  exports: [ChatRoomsService],
})
export class ChatModule {}
