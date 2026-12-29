// borrows "Transform", which cleans a value before the checks run.
import { Transform } from 'class-transformer';
// borrows the checks of class-validator.
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
// borrows the shared helper that removes spaces at both ends.
import { trimText } from '../../common/utils/text-transforms';
// borrows the longest password length.
import { PASSWORD_MAX_LENGTH } from '../auth.constants';

// the body of "change email". the client sends new_email and current_password.
export class ChangeEmailDto {
  @Transform(trimText)
  @IsEmail()
  @MaxLength(255)
  newEmail: string;

  // safety: asked again, so a person at an open computer cannot take over the account.
  @IsString()
  @IsNotEmpty()
  @MaxLength(PASSWORD_MAX_LENGTH)
  currentPassword: string;
}
