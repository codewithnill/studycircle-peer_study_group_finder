// import: "plainToInstance" turns a plain object into a dto class, the same way the validation pipe does.
import { plainToInstance } from 'class-transformer';
// import: "validate" runs the checks written on the dto and gives back a list of problems.
import { validate } from 'class-validator';
// import: the largest allowed id, so the test uses the same limit as the dto.
import { MAX_INT_ID } from '../../common/constants';
// import: the dto under test.
import { HandoverLeadershipDto } from './handover-leadership.dto';

// runs the dto checks on a plain object and gives back the names of the fields that failed.
async function failedFields(body: object): Promise<string[]> {
  const dto = plainToInstance(HandoverLeadershipDto, body);
  const errors = await validate(dto);
  return errors.map((error) => error.property);
}

// "describe" groups the tests for one thing. here: the handover body.
describe('HandoverLeadershipDto', () => {
  // the normal case: a whole number in the allowed range passes.
  it('accepts a whole number id', async () => {
    expect(await failedFields({ newLeaderId: 7 })).toEqual([]);
    expect(await failedFields({ newLeaderId: MAX_INT_ID })).toEqual([]);
  });

  // the field is required. an empty body is refused.
  it('refuses a missing id', async () => {
    expect(await failedFields({})).toEqual(['newLeaderId']);
  });

  // text, decimals, zero, negative numbers, and numbers that are too big are all refused.
  it('refuses text, decimals, zero, negative numbers, and numbers above the column limit', async () => {
    for (const value of ['7', 7.5, 0, -3, MAX_INT_ID + 1, null]) {
      expect(await failedFields({ newLeaderId: value })).toEqual(['newLeaderId']);
    }
  });
});
