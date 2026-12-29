// borrows "Transform", which cleans a value before the checks run.
import { Transform } from 'class-transformer';
// borrows the checks: a real email shape and a longest length.
import { IsEmail, MaxLength } from 'class-validator';
// borrows the shared helper that removes spaces at both ends.
import { trimText } from '../../common/utils/text-transforms';

// the body of "forgot password".
export class ForgotPasswordDto {
  // the address of the account. the column holds 255 characters.
  @Transform(trimText)
  @IsEmail()
  @MaxLength(255)
  email: string;
}
