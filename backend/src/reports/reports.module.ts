// imports "Module", the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// imports the controller and the service of reports.
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

// "@Module()" lists the route holder and the class that does the work.
@Module({
  controllers: [ReportsController],
  providers: [ReportsService],
})
// the reports module. students use it. the admin queue lives in the admin module.
export class ReportsModule {}
