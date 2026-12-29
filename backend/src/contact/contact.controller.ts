// borrows "Body" (reads the request body), "Controller" (groups routes), "HttpCode" (sets the success status),
// and "Post" (marks a POST route).
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
// borrows "Throttle". it sets a rate limit in place of the default one.
import { Throttle } from '@nestjs/throttler';
// borrows the decorator that gives the logged-in person, and its type.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// borrows the mark for a route that needs no login.
import { Public } from '../auth/decorators/public.decorator';
// borrows the mark that lets only the listed roles in.
import { Roles } from '../auth/decorators/roles.decorator';
// borrows the fixed role words.
import { Role } from '../generated/prisma/client';
// borrows the limit, the service, and the two input shapes.
import { CONTACT_THROTTLE } from './contact.constants';
import { ContactService } from './contact.service';
import { SendContactDto } from './dto/send-contact.dto';
import { SendMemberContactDto } from './dto/send-member-contact.dto';

// @Controller('contact') puts the routes below at /api/v1/contact.
@Controller('contact')
// the two contact routes. the controller stays thin.
export class ContactController {
  // the constructor receives the service from nestjs.
  constructor(private readonly contact: ContactService) {}

  // POST /api/v1/contact sends a visitor's message.
  // @Post() connects the method to the address, and @HttpCode(200) answers 200, because nothing is saved.
  // @Public() opens the route to people without an account, and @Throttle() sets the rate limit.
  @Post()
  @HttpCode(200)
  @Public()
  @Throttle(CONTACT_THROTTLE)
  // @Body() gives the checked body.
  sendFromVisitor(@Body() dto: SendContactDto) {
    return this.contact.sendFromVisitor(dto);
  }

  // POST /api/v1/contact/me sends a logged-in student's message.
  // why a second route: an old login answers 401 here, so the frontend renews it and tries again.
  // on the open route, a student with an old login would silently count as a visitor.
  // @Roles(Role.student) keeps the admin out, and a logged-out person gets 401.
  @Post('me')
  @HttpCode(200)
  @Roles(Role.student)
  @Throttle(CONTACT_THROTTLE)
  // @CurrentUser() gives the person from the login cookie.
  sendFromMember(@CurrentUser() user: AuthUser, @Body() dto: SendMemberContactDto) {
    return this.contact.sendFromMember(user.userId, dto);
  }
}
