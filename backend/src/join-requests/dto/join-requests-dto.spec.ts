// imports "reflect-metadata". "@Type()" needs it, and no nestjs import loads it in this file.
import 'reflect-metadata';
// import: "plainToInstance" turns a plain object into a real dto object and runs the @Transform() cleaners, the same as the app does.
import { plainToInstance } from 'class-transformer';
// import: "validate" runs every check decorator on a dto object and gives back the list of failed fields.
import { validate } from 'class-validator';
// import: the two input shapes under test.
import { RejectJoinRequestDto } from './reject-join-request.dto';
import { SendJoinRequestDto } from './send-join-request.dto';
import { UpdateAnswersDto } from './update-answers.dto';

// builds a dto from a plain body and gives back the names of the fields that failed, sorted a to z.
// an empty list means the body passed every check. it is the same helper as in the groups dto tests.
async function failedFields<T extends object>(dtoClass: new () => T, body: object): Promise<string[]> {
  const dto = plainToInstance(dtoClass, body);
  const errors = await validate(dto);
  return errors.map((error) => error.property).sort();
}

// describe, it and expect are jest tools. they are available without an import.
describe('SendJoinRequestDto', () => {
  // a group with no questions takes an empty body.
  it('accepts an empty body', async () => {
    expect(await failedFields(SendJoinRequestDto, {})).toEqual([]);
  });

  // spaces at the ends of an answer are removed before saving.
  it('trims each answer', () => {
    const dto = plainToInstance(SendJoinRequestDto, { answers: [{ questionId: 1, answer: '  Trees  ' }] });
    expect(dto.answers?.[0].answer).toBe('Trees');
  });

  // an answer is required, and the column holds 500 characters.
  it('accepts 1 to 500 characters and refuses an empty or longer answer', async () => {
    const body = (answer: unknown) => ({ answers: [{ questionId: 1, answer }] });
    expect(await failedFields(SendJoinRequestDto, body('a'))).toEqual([]);
    expect(await failedFields(SendJoinRequestDto, body('a'.repeat(500)))).toEqual([]);
    for (const bad of ['', '   ', 'a'.repeat(501), 42, null]) {
      expect(await failedFields(SendJoinRequestDto, body(bad))).toEqual(['answers']);
    }
  });

  // safety: no more than 5 answers, no repeated question, and only a list of objects.
  it('refuses a bad list', async () => {
    const six = [1, 2, 3, 4, 5, 6].map((questionId) => ({ questionId, answer: 'a' }));
    const twice = [{ questionId: 1, answer: 'a' }, { questionId: 1, answer: 'b' }];
    for (const answers of [six, twice, 'text', null, ['text']]) {
      expect(await failedFields(SendJoinRequestDto, { answers })).toEqual(['answers']);
    }
  });
});

describe('UpdateAnswersDto', () => {
  // an edit must name at least one answer, and at most 5.
  it('accepts a correct list and refuses a missing, empty, long, or repeated one', async () => {
    expect(await failedFields(UpdateAnswersDto, { answers: [{ id: 1, answer: 'New' }] })).toEqual([]);
    const six = [1, 2, 3, 4, 5, 6].map((id) => ({ id, answer: 'a' }));
    const twice = [{ id: 1, answer: 'a' }, { id: 1, answer: 'b' }];
    for (const answers of [undefined, [], six, twice, [{ id: 1, answer: '  ' }]]) {
      expect(await failedFields(UpdateAnswersDto, { answers })).toEqual(['answers']);
    }
  });
});

describe('RejectJoinRequestDto', () => {
  // the reason is required, so a missing reason names the field.
  it('refuses a missing reason', async () => {
    expect(await failedFields(RejectJoinRequestDto, {})).toEqual(['reason']);
  });

  // spaces at the ends are removed before saving.
  it('trims the reason', async () => {
    const dto = plainToInstance(RejectJoinRequestDto, { reason: '  The group is for evening study  ' });
    expect(dto.reason).toBe('The group is for evening study');
  });

  // a reason of only spaces, or shorter than 3 characters after trimming, is not a real reason.
  it('refuses a reason shorter than 3 characters after trimming', async () => {
    expect(await failedFields(RejectJoinRequestDto, { reason: '   ' })).toEqual(['reason']);
    expect(await failedFields(RejectJoinRequestDto, { reason: '  no  ' })).toEqual(['reason']);
    expect(await failedFields(RejectJoinRequestDto, { reason: 'Sorry' })).toEqual([]);
  });

  // the smallest and the largest allowed lengths pass, and one more than the largest is refused.
  it('accepts 3 to 500 characters and refuses 501', async () => {
    expect(await failedFields(RejectJoinRequestDto, { reason: 'abc' })).toEqual([]);
    expect(await failedFields(RejectJoinRequestDto, { reason: 'a'.repeat(500) })).toEqual([]);
    expect(await failedFields(RejectJoinRequestDto, { reason: 'a'.repeat(501) })).toEqual(['reason']);
  });

  // the reason must be text, never a number or null.
  it('refuses a reason that is not text', async () => {
    expect(await failedFields(RejectJoinRequestDto, { reason: 12345 })).toEqual(['reason']);
    expect(await failedFields(RejectJoinRequestDto, { reason: null })).toEqual(['reason']);
  });
});