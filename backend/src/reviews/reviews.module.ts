// imports "Module", the decorator that turns a class into a nestjs module.
import { Module } from '@nestjs/common';
// imports the controller and the service of reviews.
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';

// "@Module()" lists the route holder and the class that does the work.
@Module({
  controllers: [ReviewsController],
  providers: [ReviewsService],
})
// the reviews module. the admin averages live in the admin module.
export class ReviewsModule {}
