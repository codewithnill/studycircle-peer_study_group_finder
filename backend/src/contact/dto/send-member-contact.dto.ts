// borrows "Transform". it changes a value before the checks run.
import { Transform } from 'class-transformer';
// borrows the check decorators. each one is a rule for one field.
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
// borrows the helper that trims spaces at both ends.
import { trimText } from '../../common/utils/text-transforms';
// borrows the limits and sentences.
import {
  CONTACT_MESSAGE_MAX_LENGTH,
  CONTACT_MESSAGE_MESSAGE,
  CONTACT_MESSAGE_MIN_LENGTH,
  CONTACT_SUBJECT_MAX_LENGTH,
  CONTACT_SUBJECT_MESSAGE,
  CONTACT_SUBJECT_MIN_LENGTH,
} from '../contact.constants';
// borrows the one-line rule.
import { oneLine } from '../contact-text';

// the body of "POST /contact/me", for a logged-in student.
// safety: there is no name and no email here. the server reads both from the login,
// and a body that sends them is refused with 400.
export class SendMemberContactDto {
  // the subject, forced into one line. @MinLength() and @MaxLength() check the size.
  @Transform(oneLine)
  @IsString({ message: CONTACT_SUBJECT_MESSAGE })
  @MinLength(CONTACT_SUBJECT_MIN_LENGTH, { message: CONTACT_SUBJECT_MESSAGE })
  @MaxLength(CONTACT_SUBJECT_MAX_LENGTH, { message: CONTACT_SUBJECT_MESSAGE })
  subject: string;

  // the message itself. new lines are welcome here.
  @Transform(trimText)
  @IsString({ message: CONTACT_MESSAGE_MESSAGE })
  @MinLength(CONTACT_MESSAGE_MIN_LENGTH, { message: CONTACT_MESSAGE_MESSAGE })
  @MaxLength(CONTACT_MESSAGE_MAX_LENGTH, { message: CONTACT_MESSAGE_MESSAGE })
  message: string;

  // the honeypot: a hidden box that a person never sees. only a bot fills it.
  // @IsOptional() lets it be left out.
  @IsOptional()
  @IsString()
  fax?: string;
}
