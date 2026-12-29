// borrows the route decorators, the status code, and the reader of the response.
import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
// borrows the reader of backend/.env.
import { ConfigService } from '@nestjs/config';
// borrows "Throttle", which sets a rate limit for one route.
import { Throttle } from '@nestjs/throttler';
// borrows only the type of the response.
import type { Response } from 'express';
// borrows the service for password change and email change.
import { AccountSecurityService } from './account-security.service';
// borrows the service for forgot and reset password.
import { PasswordResetService } from './password-reset.service';
// borrows the cookie helpers.
import { clearAuthCookies, setAuthCookies } from './auth-cookies';
// borrows the rate limits.
import { ASK_FOR_MAIL_THROTTLE, CHECK_LINK_THROTTLE, REFRESH_TOKEN_COOKIE, USE_SECRET_THROTTLE } from './auth.constants';
// borrows the logged-in person, and the mark for a route without login.
import { AuthUser, CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
// borrows the input shapes.
import { ChangeEmailDto } from './dto/change-email.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LinkTokenDto } from './dto/link-token.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

// @Controller('auth') puts every route below /api/v1/auth.
@Controller('auth')
// the account routes. the controller stays thin: read the input, call a service, handle cookies.
export class AccountController {
  // true only on the live server, where cookies travel over https only.
  private readonly secureCookies: boolean;

  // the constructor receives the two services and reads one setting.
  constructor(
    private readonly passwordReset: PasswordResetService,
    private readonly security: AccountSecurityService,
    config: ConfigService,
  ) {
    this.secureCookies = config.get<string>('NODE_ENV') === 'production';
  }

  // POST /auth/forgot-password. always the same reply.
  // @Public() needs no login, @Throttle() limits the calls, @HttpCode() answers 200.
  @Public()
  @Throttle(ASK_FOR_MAIL_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.passwordReset.requestReset(dto.email);
  }

  // POST /auth/reset-password. the token from the email is the proof.
  @Public()
  @Throttle(USE_SECRET_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.passwordReset.resetPassword(dto.token, dto.password);
  }

  // POST /auth/reset-password/check. says whether a reset link still works. the link is not used up.
  @Public()
  @Throttle(CHECK_LINK_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('reset-password/check')
  checkResetLink(@Body() dto: LinkTokenDto) {
    return this.passwordReset.checkResetLink(dto.token);
  }

  // POST /auth/change-password. needs a login.
  @Throttle(USE_SECRET_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('change-password')
  // @CurrentUser() gives the person from the login cookie. @Res() allows new cookies to be set.
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
    // @Req() gives the request, to read the refresh cookie of this device.
    @Req() req: { cookies?: Record<string, unknown> },
    @Res({ passthrough: true }) res: Response,
  ): Promise<null> {
    const cookie = req.cookies?.[REFRESH_TOKEN_COOKIE];
    const tokens = await this.security.changePassword(
      user.userId,
      user.role,
      dto.currentPassword,
      dto.newPassword,
      typeof cookie === 'string' ? cookie : undefined,
    );
    // safety: tokens go into httponly cookies only, never into the reply body.
    setAuthCookies(res, tokens, this.secureCookies);
    return null;
  }

  // POST /auth/change-email. needs a login and the current password.
  @Throttle(ASK_FOR_MAIL_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('change-email')
  changeEmail(@CurrentUser() user: AuthUser, @Body() dto: ChangeEmailDto) {
    return this.security.requestEmailChange(user.userId, dto.newEmail, dto.currentPassword);
  }

  // POST /auth/confirm-email-change/check. says whether an email link still works. the link is not used up.
  @Public()
  @Throttle(CHECK_LINK_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('confirm-email-change/check')
  checkEmailChangeLink(@Body() dto: LinkTokenDto) {
    return this.security.checkEmailChangeLink(dto.token);
  }

  // POST /auth/confirm-email-change. public, because the link may open on another device.
  @Public()
  @Throttle(USE_SECRET_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('confirm-email-change')
  async confirmEmailChange(@Body() dto: LinkTokenDto, @Res({ passthrough: true }) res: Response): Promise<null> {
    await this.security.confirmEmailChange(dto.token);
    // every login ended, so the cookies of this browser are cleared too.
    clearAuthCookies(res, this.secureCookies);
    return null;
  }
}
