// imports: "Type" tells the validator which class each list item is.
import { Type } from 'class-transformer';
// imports the checks for a list of objects.
import { ArrayMaxSize, ArrayUnique, IsArray, IsObject, ValidateIf, ValidateNested } from 'class-validator';
// imports the most questions a group can ask, and the shape of one answer.
import { JOIN_QUESTIONS_MAX } from '../join-requests.constants';
import { NewAnswerDto } from './join-answer.dto';

// the body of "ask to join". a group with no questions takes an empty body.
export class SendJoinRequestDto {
  // the check runs only when the field was sent, so "null" is refused.
  @ValidateIf((body: SendJoinRequestDto) => body.answers !== undefined)
  @IsArray()
  // safety: a short list only, so a huge body cannot keep the server busy.
  @ArrayMaxSize(JOIN_QUESTIONS_MAX)
  // one answer per question.
  @ArrayUnique((item: NewAnswerDto) => item?.questionId, { message: 'answers cannot repeat a question' })
  // every item must be an object, and every field inside it is checked.
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => NewAnswerDto)
  answers?: NewAnswerDto[];
}
