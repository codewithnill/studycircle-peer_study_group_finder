// imports: "NotFoundException" is the 404 error. "PipeTransform" is the shape every nestjs pipe follows.
import { NotFoundException, PipeTransform } from '@nestjs/common';
// import: the largest id a bigint column can hold.
import { MAX_BIGINT_ID } from '../constants';

// a whole number written as text, with no sign, no dot, no spaces, and no leading zero, for example "9007".
const BIG_ID_PATTERN = /^[1-9][0-9]*$/;

// turns a bigint id from the address (like the 9007 in /messages/9007) into a javascript bigint.
// it is the bigint twin of ParseIdPipe: any value that can never be a row id gives 404 with the route's message.
// a normal javascript number cannot hold every bigint id exactly, so this pipe gives a real bigint instead.
// note: the global validation pipe runs first. it may hand over the text, or a bigint it made from the text,
// so this pipe accepts both, the same way ParseIdPipe accepts text and numbers.
// a route uses it like this: @Param('id', new ParseBigIdPipe(MESSAGE_NOT_FOUND_MESSAGE)) messageId: bigint.
// it is made with "new" and a message, so it does not need @Injectable() or the nestjs container.
export class ParseBigIdPipe implements PipeTransform<string | bigint, bigint> {
  // the constructor saves the message for the 404 reply.
  constructor(private readonly notFoundMessage: string) {}

  // checks the value and gives back the id as a bigint, or throws the 404 error.
  transform(value: string | bigint): bigint {
    const id = this.toId(value);
    if (id === null) {
      throw new NotFoundException(this.notFoundMessage);
    }
    return id;
  }

  // turns text or a bigint into a safe id. gives null for anything else.
  private toId(value: unknown): bigint | null {
    // text must hold only digits with no leading zero. BigInt() is safe to call after that check.
    if (typeof value === 'string') {
      return BIG_ID_PATTERN.test(value) ? this.inRange(BigInt(value)) : null;
    }
    // a bigint that the global validation pipe already made from the text.
    if (typeof value === 'bigint') {
      return this.inRange(value);
    }
    // any other kind of value can never be an id.
    return null;
  }

  // keeps an id only when it is from 1 to the bigint column limit.
  // safety: a bigger number would make prisma throw a 500 error, so it is refused here first.
  private inRange(id: bigint): bigint | null {
    return id >= 1n && id <= MAX_BIGINT_ID ? id : null;
  }
}
