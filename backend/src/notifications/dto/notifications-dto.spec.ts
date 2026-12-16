// import: "reflect-metadata" adds the metadata tools that the class-transformer decorators may need.
// nestjs loads it by itself in the real app, but this test builds the dto without nestjs, so it is loaded here.
import 'reflect-metadata';
// import: "plainToInstance" turns a plain object into an instance of a dto class, the same way the validation pipe does.
import { plainToInstance } from 'class-transformer';
// import: "validate" runs every check decorator of a dto and gives back a list of failed fields.
import { validate } from 'class-validator';
// import: the dto under test.
import { ListNotificationsDto } from './list-notifications.dto';

// runs the same steps as the global validation pipe and gives back the names of the fields that failed.
async function failedFields(body: object): Promise<string[]> {
  const dto = plainToInstance(ListNotificationsDto, body);
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return errors.map((error) => error.property);
}

// "describe" groups the tests for one thing. here: the bell list query.
describe('ListNotificationsDto', () => {
  // the two words, an empty value, no value, and the page keys all pass.
  it('accepts true, false, an empty value, no value, and page and limit', async () => {
    for (const query of [{ unread: 'true' }, { unread: 'false' }, { unread: '' }, {}, { page: '2', limit: '5' }]) {
      expect(await failedFields(query)).toEqual([]);
    }
  });

  // any other word, a repeated key, and an unknown key are refused.
  it('refuses another word, a repeated key, and an unknown key', async () => {
    expect(await failedFields({ unread: 'yes' })).toEqual(['unread']);
    expect(await failedFields({ unread: ['true', 'false'] })).toEqual(['unread']);
    expect(await failedFields({ userId: '3' })).toEqual(['userId']);
  });
});
