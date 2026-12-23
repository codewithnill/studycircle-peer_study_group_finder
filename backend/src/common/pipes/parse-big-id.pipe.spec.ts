// import: the 404 error, to check the kind of error the pipe throws.
import { NotFoundException } from '@nestjs/common';
// import: the pipe under test.
import { ParseBigIdPipe } from './parse-big-id.pipe';

// the message used in these tests.
const MESSAGE = 'This message does not exist';

// "describe" groups the tests for one thing. here: the bigint id pipe.
describe('ParseBigIdPipe', () => {
  // the pipe under test.
  const pipe = new ParseBigIdPipe(MESSAGE);

  // good text and a good bigint become a bigint. the biggest bigint value still works.
  it('turns a good id into a bigint', () => {
    expect(pipe.transform('9007')).toBe(9007n);
    expect(pipe.transform(9007n)).toBe(9007n);
    expect(pipe.transform('9223372036854775807')).toBe(9223372036854775807n);
  });

  // safety: anything that can never be a row id gives 404 with the route's message, never a 500.
  it('gives 404 for anything that can never be an id', () => {
    for (const value of ['abc', '0', '-5', '1.5', '007', '', '9223372036854775808', 0n, -1n]) {
      expect(() => pipe.transform(value)).toThrow(NotFoundException);
      expect(() => pipe.transform(value)).toThrow(MESSAGE);
    }
    expect(() => pipe.transform(undefined as unknown as string)).toThrow(NotFoundException);
  });
});
