// borrows "Transform". it changes a value before the checks run.
import { Transform } from 'class-transformer';
// borrows the check decorators. each one is a rule for one field.
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
// borrows the helper that trims spaces at both ends.
import { trimText } from '../../common/utils/text-transforms';
// borrows the limits and sentences.
import {
  CONTACT_EMAIL_MESSAGE,
  CONTACT_NAME_MAX_LENGTH,
  CONTACT_NAME_MESSAGE,
  CONTACT_NAME_MIN_LENGTH,
} from '../contact.constants';
// borrows the one-line rule.
import { oneLine } from '../contact-text';
// borrows the subject, message, and honeypot rules, so they are written only once.
import { SendMemberContactDto } from './send-member-contact.dto';

// the body of "POST /contact", for a visitor. "extends" adds name and email to the three shared fields.
export class SendContactDto extends SendMemberContactDto {
  // the visitor's name, forced into one line.
  @Transform(oneLine)
  @IsString({ message: CONTACT_NAME_MESSAGE })
  @MinLength(CONTACT_NAME_MIN_LENGTH, { message: CONTACT_NAME_MESSAGE })
  @MaxLength(CONTACT_NAME_MAX_LENGTH, { message: CONTACT_NAME_MESSAGE })
  name: string;

  // where the answer should go. @IsEmail() refuses anything that is not an email address.
  @Transform(trimText)
  @IsEmail({}, { message: CONTACT_EMAIL_MESSAGE })
  email: string;
}
