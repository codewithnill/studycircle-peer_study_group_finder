// imports: "Type" tells the validator which class each list item is.
import { Type } from 'class-transformer';
// imports the checks for a list of objects.
import { ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsArray, IsObject, ValidateNested } from 'class-validator';
// imports the most questions a group can ask, and the shape of one changed answer.
import { JOIN_QUESTIONS_MAX } from '../join-requests.constants';
import { EditedAnswerDto } from './join-answer.dto';

// the body of "edit my answers". only the answers in the list change.
export class UpdateAnswersDto {
  @IsArray()
  // at least one answer, and never more than 5.
  @ArrayNotEmpty()
  @ArrayMaxSize(JOIN_QUESTIONS_MAX)
  // the same answer cannot be named twice.
  @ArrayUnique((item: EditedAnswerDto) => item?.id, { message: 'answers cannot repeat an answer' })
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => EditedAnswerDto)
  answers!: EditedAnswerDto[];
}
