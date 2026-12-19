// import: the error that carries the field problems.
import { ChatValidationError } from './chat-errors';
// import: the function under test.
import { parseChatPayload } from './chat-payload';
// import: the longest allowed message.
import { MESSAGE_BODY_MAX_LENGTH } from './chat.constants';
// imports: the two event shapes.
import { ChatGroupDto } from './dto/chat-group.dto';
import { SendMessageDto } from './dto/send-message.dto';

// runs the reader and gives back the error it throws, so each test can check the details.
async function parseError(dto: new () => object, raw: unknown): Promise<ChatValidationError> {
  try {
    await parseChatPayload(dto, raw);
  } catch (error) {
    if (error instanceof ChatValidationError) {
      return error;
    }
    throw error;
  }
  throw new Error('the payload was accepted, but it should have been refused');
}

// "describe" groups the tests for one thing. here: the chat payload reader.
describe('parseChatPayload', () => {
  // a good join payload gives a dto with the camelCase key.
  it('reads a good join payload', async () => {
    const dto = await parseChatPayload(ChatGroupDto, { group_id: 26 });

    expect(dto).toBeInstanceOf(ChatGroupDto);
    expect(dto.groupId).toBe(26);
  });

  // the body is trimmed before the checks, the same as a post body.
  it('trims the message body', async () => {
    const dto = await parseChatPayload(SendMessageDto, { group_id: 26, body: '  Hello group  ' });

    expect(dto).toEqual(expect.objectContaining({ groupId: 26, body: 'Hello group' }));
  });

  // data that is not an object cannot be read at all.
  it('refuses data that is not an object', async () => {
    for (const raw of [undefined, null, 26, 'hello', [1, 2]]) {
      const error = await parseError(ChatGroupDto, raw);
      expect(error.message).toBe('The request could not be understood');
      expect(error.errors).toEqual([]);
    }
  });

  // a number written as text, a decimal, zero, and a too-big id are refused with the snake_case field name.
  it('refuses a bad group_id and names the field in snake_case', async () => {
    for (const groupId of ['26', 2.5, 0, 2_147_483_648]) {
      const error = await parseError(ChatGroupDto, { group_id: groupId });
      expect(error.message).toBe('Validation failed');
      expect(error.errors.length).toBeGreaterThan(0);
      for (const item of error.errors) {
        expect(item.field).toBe('group_id');
        expect(item.message.startsWith('group_id ')).toBe(true);
      }
    }
  });

  // safety: a field that the event does not list is refused, so nobody can sneak in another sender.
  it('refuses an unknown field', async () => {
    const error = await parseError(SendMessageDto, { group_id: 26, body: 'Hi', user_id: 1 });

    expect(error.errors).toEqual([{ field: 'user_id', message: 'property user_id should not exist' }]);
  });

  // an empty body, a body of only spaces, a body that is not text, and a body that is too long are refused.
  it('refuses an empty, blank, non-text, or too long body', async () => {
    const tooLong = 'a'.repeat(MESSAGE_BODY_MAX_LENGTH + 1);
    for (const body of ['', '    ', 42, tooLong]) {
      const error = await parseError(SendMessageDto, { group_id: 26, body });
      expect(error.errors.every((item) => item.field === 'body')).toBe(true);
    }

    // exactly the limit is fine.
    const dto = await parseChatPayload(SendMessageDto, { group_id: 26, body: 'a'.repeat(MESSAGE_BODY_MAX_LENGTH) });
    expect(dto.body).toHaveLength(MESSAGE_BODY_MAX_LENGTH);
  });

  // a missing body is refused.
  it('refuses a missing body', async () => {
    const error = await parseError(SendMessageDto, { group_id: 26 });

    expect(error.errors.map((item) => item.field)).toContain('body');
  });

  // safety: the "__proto__" key is dropped, so it can never change how objects behave.
  it('drops the __proto__ key', async () => {
    const raw = JSON.parse('{"group_id": 26, "__proto__": {"polluted": true}}') as unknown;

    const dto = await parseChatPayload(ChatGroupDto, raw);

    expect(dto.groupId).toBe(26);
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
  });
});
