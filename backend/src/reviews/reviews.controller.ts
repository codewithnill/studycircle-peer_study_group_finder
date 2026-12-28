// imports the route decorators.
import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
// imports "Throttle". it sets a rate limit in place of the default one.
import { Throttle } from '@nestjs/throttler';
// imports the logged-in person, the @Roles() mark, and the role words.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
// imports the pipe that turns the id in the address into a safe number, or gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// imports the sentence for a missing session.
import { SESSION_NOT_FOUND_MESSAGE } from '../sessions/sessions.constants';
// imports the input shapes, the limits, and the service.
import { CreateReviewDto, UpdateReviewDto } from './dto/review.dto';
import { CREATE_REVIEW_THROTTLE, EDIT_REVIEW_THROTTLE, REVIEW_NOT_FOUND_MESSAGE } from './reviews.constants';
import { ReviewsService } from './reviews.service';

// @Controller() with no name means each route writes its full path below.
@Controller()
// @Roles(Role.student) lets only students in. the admin has other routes for averages.
@Roles(Role.student)
// the review routes. the controller stays thin.
export class ReviewsController {
  // the constructor receives the service from nestjs.
  constructor(private readonly reviews: ReviewsService) {}

  // writes a review. @Post() marks the route, and @Throttle() sets its rate limit.
  @Post('sessions/:id/reviews')
  @Throttle(CREATE_REVIEW_THROTTLE)
  create(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(SESSION_NOT_FOUND_MESSAGE)) sessionId: number,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviews.create(sessionId, user.userId, dto);
  }

  // reads the reviews of one session. @Get() marks a read route.
  @Get('sessions/:id/reviews')
  list(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(SESSION_NOT_FOUND_MESSAGE)) sessionId: number) {
    return this.reviews.list(sessionId, user.userId);
  }

  // edits the person's own review. @Patch() means "change some fields".
  @Patch('reviews/:id')
  @Throttle(EDIT_REVIEW_THROTTLE)
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(REVIEW_NOT_FOUND_MESSAGE)) reviewId: number,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviews.update(reviewId, user.userId, dto);
  }
}
