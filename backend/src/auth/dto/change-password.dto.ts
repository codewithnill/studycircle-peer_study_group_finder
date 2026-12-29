// borrows the checks of class-validator.
import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';
// borrows the password rules, the same ones as register.
import {
  NEW_PASSWORD_ALLOWED_CHARACTERS_MESSAGE,
  NEW_PASSWORD_STRENGTH_MESSAGE,
  PASSWORD_ALLOWED_CHARACTERS_REGEX,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_STRENGTH_REGEX,
} from '../auth.constants';

// the body of "change password". the client sends current_password and new_password.
export class ChangePasswordDto {
  // checked loosely on purpose, because an old password may not follow today's rules.
  @IsString()
  @IsNotEmpty()
  @MaxLength(PASSWORD_MAX_LENGTH)
  currentPassword: string;

  // safety: the value is only hashed. it is never saved, logged, or sent back.
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  @Matches(PASSWORD_STRENGTH_REGEX, { message: NEW_PASSWORD_STRENGTH_MESSAGE })
  @Matches(PASSWORD_ALLOWED_CHARACTERS_REGEX, { message: NEW_PASSWORD_ALLOWED_CHARACTERS_MESSAGE })
  newPassword: string;
}
