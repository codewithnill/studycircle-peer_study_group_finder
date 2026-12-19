// import: "Transform" from class-transformer runs a small function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports: the checks from class-validator.
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
// import: the shared helper that removes spaces at both ends of a text, the same one the post and profile forms use.
import { trimText } from '../../common/utils/text-transforms';
// import: the longest allowed message.
import { MESSAGE_BODY_MAX_LENGTH } from '../chat.constants';
// import: the group id rules, shared with the join and leave events.
import { ChatGroupDto } from './chat-group.dto';

// the data of the "send_message" event: { "group_id": 26, "body": "Hello" }.
// "extends" reuses the group_id rules from ChatGroupDto, so they are written only once.
export class SendMessageDto extends ChatGroupDto {
  // the message text.
  // @Transform(trimText) removes spaces at both ends first, so "   " becomes "" and @IsNotEmpty() refuses it.
  // @IsString() refuses a number, a list, or an object.
  // @MaxLength() counts the characters after trimming.
  // safety: the text is saved and sent as it is. the frontend must show it as plain text, never as html (xss).
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MESSAGE_BODY_MAX_LENGTH)
  body: string;
}
