// imports: "Transform" runs a small cleaning function on a value before the checks run.
import { Transform } from 'class-transformer';
// imports: the check decorators from class-validator. each one adds one rule to a field.
// "Matches" is new here: it checks a text against a regular expression (a text pattern).
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
// import: the shared text cleaning helpers, so the register form and the profile form clean text the same way.
import { trimText, trimToNull } from '../../common/utils/text-transforms';
// import: the shared profile field rules. the profile edit form uses the same numbers.
import {
  ACADEMIC_YEAR_MAX,
  ACADEMIC_YEAR_MIN,
  USER_DEPARTMENT_MAX_LENGTH,
  USER_NAME_MAX_LENGTH,
} from '../../users/users.constants';
// import: the password rules (length, "must contain", and "allowed characters") and their messages,
// so the rules live in one place and a later "change password" route can reuse them.
import {
  PASSWORD_ALLOWED_CHARACTERS_MESSAGE,
  PASSWORD_ALLOWED_CHARACTERS_REGEX,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_STRENGTH_MESSAGE,
  PASSWORD_STRENGTH_REGEX,
} from '../auth.constants';

// the rules for the register request body.
// the shared pipes already change incoming keys to camelCase, so "academic_year" arrives here as "academicYear".
// safety: there is no "role" field on purpose. the validation pipe refuses unknown fields,
// so a request that sends role: "admin" gets a 400 error.
export class RegisterDto {
  // the display name. spaces at the ends are removed first, so a name of only spaces counts as empty.
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(USER_NAME_MAX_LENGTH)
  name: string;

  // the login email. it must be a real email shape and fit the 255 character column.
  @Transform(trimText)
  @IsEmail()
  @MaxLength(255)
  email: string;

  // the password. it is not trimmed, because spaces can be a real part of a password.
  // the rules: 8 to 72 characters, an uppercase letter, a lowercase letter, a number, and a keyboard symbol,
  // and every character must be an english letter, a number, a space, or a keyboard symbol.
  // the server checks these rules too, so nobody can skip the frontend rules by calling the api directly.
  // each broken rule adds its own item to the "errors" list, so a short and weak password can give more than one item.
  // safety: this value is only hashed with bcrypt. it is never saved, logged, or sent back.
  // the login form does not use these rules on purpose: login must not hint at what a good password looks like,
  // and older accounts must still be able to log in.
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  // @Matches(): the password must pass the four "must contain" checks. one message covers all four.
  @Matches(PASSWORD_STRENGTH_REGEX, { message: PASSWORD_STRENGTH_MESSAGE })
  // @Matches(): every character must be an allowed one. a bangla letter, an emoji, or a line break fails here.
  @Matches(PASSWORD_ALLOWED_CHARACTERS_REGEX, {
    message: PASSWORD_ALLOWED_CHARACTERS_MESSAGE,
  })
  password: string;

  // optional: the department, for example "CSE".
  // an empty box ("") or only spaces becomes null, so the database never holds an empty text.
  // @IsOptional() then skips the other checks for null, because null means "no department".
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(USER_DEPARTMENT_MAX_LENGTH)
  department?: string | null;

  // optional: the year of study, a whole number inside the shared range (1 to 6).
  @IsOptional()
  @IsInt()
  @Min(ACADEMIC_YEAR_MIN)
  @Max(ACADEMIC_YEAR_MAX)
  academicYear?: number | null;
}
