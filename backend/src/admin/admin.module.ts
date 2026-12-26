// import: "Module" is the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// import: the controller that holds the admin routes.
import { AdminController } from './admin.controller';

// the admin module.
// it holds the admin dashboard, and later the users and groups tables, subjects and levels,
// suspensions, and the activity log (weeks 9 and 10 of the plan).
// safety: every route here needs a valid login and the admin role, checked on the server.
// "@Module()" tells nestjs that this class is a module.
@Module({
  // controllers hold routes. nestjs reads their decorators and connects the addresses.
  controllers: [AdminController],
})
export class AdminModule {}
