// import: "plainToInstance" turns a plain object into a dto object, the way the validation pipe does.
import { plainToInstance } from 'class-transformer';
// import: "validate" runs the rules of a dto object.
import { validate } from 'class-validator';
// import: the dto under test.
import { CursorQueryDto } from './cursor-query.dto';

// runs the rules on one query (with camelCase keys, as the global pipe hands them over) and gives the failed fields.
async function failedFields(query: Record<string, unknown>): Promise<string[]> {
  const errors = await validate(plainToInstance(CursorQueryDto, query), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.map((error) => error.property);
}

// "describe" groups the tests for one thing. here: the cursor query dto.
describe('CursorQueryDto', () => {
  // no keys, a good cursor, and any limit are fine. a bad limit is fixed later, not refused.
  it('accepts no keys, a good cursor, and any limit', async () => {
    await expect(failedFields({})).resolves.toEqual([]);
    await expect(failedFields({ beforeId: '9007', limit: '30' })).resolves.toEqual([]);
    await expect(failedFields({ limit: 'abc' })).resolves.toEqual([]);
  });

  // a bad cursor is refused, with a message that names the field.
  it('refuses a bad cursor', async () => {
    for (const beforeId of ['abc', '-1', '0', '1.5', '99999999999999999999', ['1', '2']]) {
      await expect(failedFields({ beforeId })).resolves.toEqual(['beforeId']);
    }

    const [error] = await validate(plainToInstance(CursorQueryDto, { beforeId: 'abc' }));
    expect(Object.values(error.constraints ?? {})).toEqual(['beforeId must be an id written as digits, like 9007']);
  });

  // safety: any other key is refused, so nobody can add a filter the route does not offer.
  it('refuses an unknown key', async () => {
    await expect(failedFields({ userId: '1' })).resolves.toEqual(['userId']);
  });
});
