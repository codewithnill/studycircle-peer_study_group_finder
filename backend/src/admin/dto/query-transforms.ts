// imports the type of the object that class-transformer hands to a @Transform() function.
// "import type" is used because only the type is needed.
import type { TransformFnParams } from 'class-transformer';

// turns an empty value into "missing". a dropdown left on "any" often sends "", and that means "no filter".
export function emptyToUndefined({ value }: TransformFnParams): unknown {
  return value === '' ? undefined : value;
}

// turns a whole number written as text, like "5", into the number 5.
// every value in the address arrives as text. anything else passes through, so @IsInt() can refuse it.
export function queryWholeNumber({ value }: TransformFnParams): unknown {
  // an empty value means "no filter".
  if (value === '') {
    return undefined;
  }
  // only plain digits are changed, up to 10 of them.
  if (typeof value === 'string' && /^\d{1,10}$/.test(value)) {
    return Number(value);
  }
  return value;
}
