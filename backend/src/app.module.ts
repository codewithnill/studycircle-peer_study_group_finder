// imports "Module" from nestjs to define the root module of the app.
import { Module } from '@nestjs/common';
// imports "ConfigModule" to load the .env file automatically.
import { ConfigModule } from '@nestjs/config';
// imports "ThrottlerModule" to limit how many requests one address can send. this is the rate limit.
import { ThrottlerModule } from '@nestjs/throttler';
// imports the starter controller and service.
import { AppController } from './app.controller';
import { AppService } from './app.service';
// imports the custom prisma module, which owns the one database connection.
import { PrismaModule } from './prisma/prisma.module';
// imports the six feature modules. each one owns one part of the project.
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { GroupsModule } from './groups/groups.module';
import { SessionsModule } from './sessions/sessions.module';
import { UsersModule } from './users/users.module';
// imports the reports module, which lets students report a problem.
import { ReportsModule } from './reports/reports.module';
// imports the reviews module, which lets members rate completed sessions.
import { ReviewsModule } from './reviews/reviews.module';
// imports the lookups module, which gives the lists of subjects and levels for dropdowns.
import { LookupsModule } from './lookups/lookups.module';
// imports the join requests module, which lets students ask to join a group and leaders answer.
import { JoinRequestsModule } from './join-requests/join-requests.module';
// imports the posts module, which holds the posts inside a group (there is no global feed).
import { PostsModule } from './posts/posts.module';
// imports the files module, which holds the files section of a group.
import { FilesModule } from './files/files.module';
// imports the contact module, which emails a message from the landing page to the team.
import { ContactModule } from './contact/contact.module';
// imports the account module (in the auth folder): forgot password, password change, and email change.
import { AccountModule } from './auth/account.module';

// @Module() is the decorator that tells nestjs this is a module.
@Module({
  imports: [
    // ConfigModule.forRoot({ isGlobal: true }) loads the .env file and makes the variables available everywhere.
    // safety: the .env file holds secrets such as the database password. never commit it.
    // only .env.example (with fake values) is allowed in git.
    ConfigModule.forRoot({ isGlobal: true }),
    // the default rate limit for every route: at most 100 requests per minute from one address.
    // "ttl" is the length of the time window in milliseconds. "limit" is how many requests are allowed inside it.
    // routes with their own @Throttle() mark (register, login, refresh, group create, join request send) use their own numbers instead.
    // this module is global, so the throttler guard can be used in other modules without importing it again.
    // safety: the counts are kept in the server's memory. they reset when the server restarts and are not shared between servers.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    // adds the prisma module to the imports so the database is available.
    PrismaModule,
    // the six feature modules. they get filled in week by week.
    AuthModule,
    UsersModule,
    GroupsModule,
    SessionsModule,
    ChatModule,
    AdminModule,
    // reports: a student tells the admin about a problem.
    ReportsModule,
    // reviews: stars and a comment after a completed session.
    ReviewsModule,
    // the shared lists of subjects and levels. groups and profiles both use them.
    LookupsModule,
    // join requests: send, cancel, list, approve, and reject. it brings in the notifications module itself.
    JoinRequestsModule,
    // group posts: write, read, edit, delete, pin, and unpin. it brings in the notifications module itself.
    PostsModule,
    // group files: upload, list, download, and delete.
    FilesModule,
    // contact: the message form of the landing page.
    ContactModule,
    // account safety: reset a forgotten password, change the password, and change the email.
    AccountModule,
  ],
  // controllers handle incoming http requests.
  controllers: [AppController],
  // providers are the services used by the controllers.
  providers: [AppService],
})
// this is the root module of the application.
export class AppModule {}