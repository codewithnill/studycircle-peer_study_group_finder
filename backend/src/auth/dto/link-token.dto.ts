// borrows the checks: a text, not empty, and not too long.
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

// the token from an emailed link. it is also the body of "confirm email change".
export class LinkTokenDto {
  // a real token is 43 characters. the limit only stops huge values.
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  token: string;
}
