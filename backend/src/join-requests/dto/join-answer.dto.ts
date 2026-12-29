// imports: "Transform" cleans a value before the checks run.
import { Transform } from 'class-transformer';
// imports the check decorators.
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';
// imports the largest id the database can hold.
import { MAX_INT_ID } from '../../common/constants';
// imports the cleaner that removes spaces at the ends.
import { trimText } from '../../common/utils/text-transforms';
// imports the longest allowed answer.
import { JOIN_ANSWER_MAX_LENGTH } from '../join-requests.constants';

// one answer sent with a new join request: which question, and the text.
export class NewAnswerDto {
  // the id of the question, a whole number of 1 or more.
  @IsInt()
  @Min(1)
  @Max(MAX_INT_ID)
  questionId!: number;

  // the answer. spaces at the ends are removed, and an empty answer is refused.
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(JOIN_ANSWER_MAX_LENGTH)
  answer!: string;
}

// one changed answer: which saved answer, and the new text.
export class EditedAnswerDto {
  // the id of the saved answer, from the student's own request.
  @IsInt()
  @Min(1)
  @Max(MAX_INT_ID)
  id!: number;

  // the new text, with the same rules as above.
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(JOIN_ANSWER_MAX_LENGTH)
  answer!: string;
}
