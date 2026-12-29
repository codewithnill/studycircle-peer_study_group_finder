// borrows the checks of class-validator.
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
// borrows the password rules, the same ones as register.
import {
  PASSWORD_ALLOWED_CHARACTERS_MESSAGE,
  PASSWORD_ALLOWED_CHARACTERS_REGEX,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_STRENGTH_MESSAGE,
  PASSWORD_STRENGTH_REGEX,
} from '../auth.constants';
// borrows the token field, so it is written only once.
import { LinkTokenDto } from './link-token.dto';

// the body of "reset password": the token from the link and the new password.
// "extends" means this class also has the "token" field of LinkTokenDto.
export class ResetPasswordDto extends LinkTokenDto {
  // safety: the value is only hashed. it is never saved, logged, or sent back. it is not trimmed.
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  @Matches(PASSWORD_STRENGTH_REGEX, { message: PASSWORD_STRENGTH_MESSAGE })
  @Matches(PASSWORD_ALLOWED_CHARACTERS_REGEX, { message: PASSWORD_ALLOWED_CHARACTERS_MESSAGE })
  password: string;
}
