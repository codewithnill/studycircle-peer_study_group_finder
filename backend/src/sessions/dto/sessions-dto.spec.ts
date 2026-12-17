// import: "reflect-metadata" adds the metadata tools that the @Type() decorator needs.
// nestjs loads it by itself in the real app, but this test builds the dtos without nestjs, so it is loaded here.
import 'reflect-metadata';
// import: "plainToInstance" turns a plain object into an instance of a dto class, the same way the validation pipe does.
// this step also runs the @Transform() and @Type() decorators.
import { plainToInstance } from 'class-transformer';
// import: "validate" runs every check decorator of a dto and gives back a list of failed fields.
import { validate } from 'class-validator';
// imports: the five session dtos under test.
import { CancelSessionDto } from './cancel-session.dto';
import { CreateSessionDto } from './create-session.dto';
import { ListGroupSessionsDto } from './list-group-sessions.dto';
import { MarkAttendanceDto } from './mark-attendance.dto';
import { UpdateSessionDto } from './update-session.dto';

// runs the same steps as the global validation pipe and gives back the names of the fields that failed.
// "whitelist" and "forbidNonWhitelisted" make an unknown key fail too, like the real pipe.
// the keys are camelCase here, because the shared pipe has already changed them before the dto sees them.
async function failedFields(dtoClass: new () => object, body: object): Promise<string[]> {
  const dto = plainToInstance(dtoClass, body);
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return errors.map((error) => error.property);
}

// a start time one day from now, written in utc with a "Z" at the end.
const TOMORROW = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

// a correct online session. each test changes one thing.
const ONLINE = {
  title: 'Linked list practice',
  scheduledAt: TOMORROW,
  durationMinutes: 90,
  mode: 'online',
  meetingLink: 'https://meet.example.com/abc-defg',
};

// "describe" groups the tests for one thing. here: the five session dtos.
describe('session dtos', () => {
  describe('CreateSessionDto', () => {
    // the happy path: a full online session passes.
    it('accepts a correct online session', async () => {
      expect(await failedFields(CreateSessionDto, ONLINE)).toEqual([]);
    });

    // a time in bangladesh time (+06:00) is fine, and so is a time without seconds.
    it('accepts a time with a +06:00 zone and a time without seconds', async () => {
      expect(await failedFields(CreateSessionDto, { ...ONLINE, scheduledAt: '2027-01-10T18:00:00+06:00' })).toEqual([]);
      expect(await failedFields(CreateSessionDto, { ...ONLINE, scheduledAt: '2027-01-10T18:00+06:00' })).toEqual([]);
    });

    // safety: a time with no zone is refused, because the server would read it in utc and move the session.
    it('refuses a time with no zone, an impossible date, and a plain date', async () => {
      for (const scheduledAt of ['2027-01-10T18:00:00', '2027-13-10T18:00:00Z', '2027-01-10', 'tomorrow', 1767000000]) {
        expect(await failedFields(CreateSessionDto, { ...ONLINE, scheduledAt })).toEqual(['scheduledAt']);
      }
    });

    // safety: only full https links pass. "javascript:" links could run code when a member clicks them.
    it('refuses an http link, a javascript link, and a link with no protocol', async () => {
      for (const meetingLink of ['http://meet.example.com/abc', 'javascript:alert(1)', 'meet.example.com/abc']) {
        expect(await failedFields(CreateSessionDto, { ...ONLINE, meetingLink })).toEqual(['meetingLink']);
      }
    });

    // the length must be a whole number from 15 to 480 minutes.
    it('refuses a length outside 15 to 480, a decimal, text, and a missing length', async () => {
      for (const durationMinutes of [10, 481, 60.5, '60', undefined]) {
        expect(await failedFields(CreateSessionDto, { ...ONLINE, durationMinutes })).toEqual(['durationMinutes']);
      }
    });

    // the title is trimmed first, so spaces alone or two letters are too short.
    it('refuses a missing title, a title of spaces, and a title that is too short', async () => {
      for (const title of [undefined, '     ', '  ab  ']) {
        expect(await failedFields(CreateSessionDto, { ...ONLINE, title })).toEqual(['title']);
      }
    });

    // only the two mode words are allowed.
    it('refuses an unknown mode', async () => {
      expect(await failedFields(CreateSessionDto, { ...ONLINE, mode: 'hybrid' })).toEqual(['mode']);
    });

    // safety: an unknown key like "status" is refused, so a client cannot create a completed session.
    it('refuses an unknown field', async () => {
      expect(await failedFields(CreateSessionDto, { ...ONLINE, status: 'completed' })).toEqual(['status']);
    });

    // empty optional text becomes null, which counts as "no value".
    it('turns empty optional text into null', async () => {
      const dto = plainToInstance(CreateSessionDto, { ...ONLINE, topic: '   ', location: '' });
      expect(await validate(dto)).toEqual([]);
      expect(dto.topic).toBeNull();
      expect(dto.location).toBeNull();
    });
  });

  describe('UpdateSessionDto', () => {
    // an empty body passes the dto. the service then answers "nothing to update".
    it('accepts an empty body and a single changed field', async () => {
      expect(await failedFields(UpdateSessionDto, {})).toEqual([]);
      expect(await failedFields(UpdateSessionDto, { title: 'New title' })).toEqual([]);
    });

    // fields that can be cleared accept null.
    it('accepts null for topic, description, location, and meeting link', async () => {
      expect(
        await failedFields(UpdateSessionDto, { topic: null, description: null, location: null, meetingLink: null }),
      ).toEqual([]);
    });

    // fields that can never be empty refuse null.
    it('refuses null for title, start time, length, and mode', async () => {
      expect(
        (await failedFields(UpdateSessionDto, { title: null, scheduledAt: null, durationMinutes: null, mode: null })).sort(),
      ).toEqual(['durationMinutes', 'mode', 'scheduledAt', 'title']);
    });

    // the same format rules as the create form.
    it('refuses a time with no zone and an http link', async () => {
      expect(await failedFields(UpdateSessionDto, { scheduledAt: '2027-01-10T18:00:00' })).toEqual(['scheduledAt']);
      expect(await failedFields(UpdateSessionDto, { meetingLink: 'http://meet.example.com' })).toEqual(['meetingLink']);
    });

    // safety: the status can never change through the edit route.
    it('refuses the status field', async () => {
      expect(await failedFields(UpdateSessionDto, { status: 'cancelled' })).toEqual(['status']);
    });
  });

  describe('CancelSessionDto', () => {
    // the reason is optional.
    it('accepts an empty body and a short reason', async () => {
      expect(await failedFields(CancelSessionDto, {})).toEqual([]);
      expect(await failedFields(CancelSessionDto, { cancelReason: 'The exam moved' })).toEqual([]);
    });

    // the reason must fit the 255 column.
    it('refuses a reason longer than 255 characters', async () => {
      expect(await failedFields(CancelSessionDto, { cancelReason: 'a'.repeat(256) })).toEqual(['cancelReason']);
    });
  });

  describe('MarkAttendanceDto', () => {
    // the happy path: two people, one came and one did not.
    it('accepts a list of people with true or false', async () => {
      expect(
        await failedFields(MarkAttendanceDto, {
          records: [
            { userId: 5, attended: true },
            { userId: 7, attended: false },
          ],
        }),
      ).toEqual([]);
    });

    // an empty list, a missing list, and something that is not a list are refused.
    it('refuses an empty list, a missing list, and a plain object', async () => {
      for (const records of [[], undefined, { userId: 5, attended: true }]) {
        expect(await failedFields(MarkAttendanceDto, { records })).toEqual(['records']);
      }
    });

    // each line is checked too. the error is reported on "records", the list that holds the bad line.
    it('refuses a bad line: id 0, text for attended, and an unknown key', async () => {
      for (const line of [
        { userId: 0, attended: true },
        { userId: 5, attended: 'yes' },
        { userId: 5, attended: true, role: 'leader' },
      ]) {
        expect(await failedFields(MarkAttendanceDto, { records: [line] })).toEqual(['records']);
      }
    });

    // the list can never be longer than the biggest group (30).
    it('refuses a list of 31 people', async () => {
      const records = Array.from({ length: 31 }, (_, index) => ({ userId: index + 1, attended: true }));
      expect(await failedFields(MarkAttendanceDto, { records })).toEqual(['records']);
    });
  });

  describe('ListGroupSessionsDto', () => {
    // the two words, an empty value, and no value all pass. page and limit are allowed keys too.
    it('accepts upcoming, past, an empty value, and page and limit', async () => {
      expect(await failedFields(ListGroupSessionsDto, { when: 'upcoming' })).toEqual([]);
      expect(await failedFields(ListGroupSessionsDto, { when: 'past', page: '2', limit: '5' })).toEqual([]);
      expect(await failedFields(ListGroupSessionsDto, { when: '' })).toEqual([]);
      expect(await failedFields(ListGroupSessionsDto, {})).toEqual([]);
    });

    // any other word, and a repeated key, are refused.
    it('refuses an unknown word and a repeated key', async () => {
      expect(await failedFields(ListGroupSessionsDto, { when: 'later' })).toEqual(['when']);
      expect(await failedFields(ListGroupSessionsDto, { when: ['upcoming', 'past'] })).toEqual(['when']);
    });
  });
});
